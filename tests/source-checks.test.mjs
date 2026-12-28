import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { sourceChecks } from '../scripts/source-checks.mjs';
import { escapeHtml } from '../scripts/build.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const checks = JSON.parse(await read('content/source-checks.json'));
const articles = JSON.parse(await read('content/articles.json'));
const render = data => sourceChecks(data, articles, 'public', escapeHtml);

test('each founding article has a reproducible, explicitly scoped comparison', async () => {
  const result = await render(checks);
  for (const article of articles.filter(a => a.issueSlug === '2026-number-1')) {
    const note = result.links.get(article.doi);
    assert.match(note, /footnote \d+ only · AI-assisted/);
    assert.ok(result.cases.includes('id="' + note.split('#')[1].split('"')[0] + '"'));
  }
  assert.equal(result.data.entries.length, checks.length);
  assert.match(result.cases, /No independent human sign-off/);
});

test('checks fail closed on changed papers, private fields, unsafe links and unreliable locators', async () => {
  const sample = checks[0];
  for (const patch of [{pdfSha256:'123'}, {privateMemo:'hidden'}, {doi:'unknown'}, {checked:'2026-02-30'},
    {note:-1}, {page:10000}, {pdfPage:0}, {url:'javascript:void(0)'}, {url:'https://user:pass@example.com/'}, {limit:' '}]){
    await assert.rejects(render([{...sample,...patch}]));
  }
  await assert.rejects(render([sample,sample]), /Duplicate/);
  const escaped = await render([{...sample, finding:'<img src=x>'}]);
  assert.ok(escaped.cases.includes('&lt;img src=x&gt;'));
});

test('citation count is opt-in and treats a missing, failed or mismatched response differently from zero', async () => {
  const js = await read('src/citations.js'), doi = checks[0].doi;
  let click, requests = 0, message, online = true;
  const status = {};
  const button = {dataset:{crossrefCount:doi}, nextElementSibling:status, hidden:true,
    addEventListener: (type, fn) => { if (type === 'click') click = fn; }};
  const fetch = async (url, init) => {
    requests++;
    assert.equal(url,'https://api.crossref.org/works/' + doi);
    assert.equal(init.credentials,'omit');
    assert.equal(init.referrerPolicy,'no-referrer');
    return {ok:online, json: async () => ({message})};
  };
  runInNewContext(js, {document:{querySelectorAll:()=>[button]}, window:{fetch,AbortController},
    fetch, setTimeout, clearTimeout, AbortController});
  assert.equal(requests,0);
  assert.equal(button.hidden,false);
  for (const [count, pattern] of [[0,/0 citations/],[1,/1 citation as/],[8,/8 citations/],[null,/unavailable/],[-1,/unavailable/]]){
    message = {DOI:doi,'is-referenced-by-count':count};
    await click();
    assert.match(status.textContent,pattern);
    assert.equal(button.disabled,false);
  }
  message = {DOI:'other','is-referenced-by-count':0};
  await click();
  assert.match(status.textContent,/unavailable/);
  message.DOI = doi;
  online = false;
  await click();
  assert.match(status.textContent,/unavailable/);
});
