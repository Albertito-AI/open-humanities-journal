import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const fields = ['doi', 'pdfSha256', 'checked', 'question', 'page', 'pdfPage', 'note', 'claim', 'source', 'pinpoint', 'url', 'finding', 'limit'];
const positive = value => Number.isSafeInteger(value) && value > 0;
const marker = '<span class="sc-name"><span aria-hidden="true">[✓]</span> THQ Source Checked</span>';
const humanDate = date => new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export async function sourceChecks(records, articles, publicDir, escapeHtml) {
  if (!Array.isArray(records) || !records.length) throw new Error('Missing source checks');
  const e = escapeHtml, links = new Map(), ids = new Set(), index = [], cases = [], entries = [];
  for (const c of records) {
    const a = articles.find(item => item.doi && item.doi === c?.doi);
    if (!a || Object.keys(c).length !== fields.length || !fields.every(k => Object.hasOwn(c, k))) throw new Error('Unknown article or invalid source check fields');
    const id = a.slug + '-n' + c.note;
    const [start, end] = a.pages.split(/[–-]/).map(Number);
    if (ids.has(id) || ![start, end, c.page, c.pdfPage, c.note].every(positive) ||
      c.page > end || c.page !== start + c.pdfPage - 1) throw new Error('Duplicate check or invalid page or note');
    ids.add(id);
    for (const k of fields.filter(k => !['page','pdfPage','note'].includes(k))) {
      if (typeof c[k] !== 'string' || !c[k].trim() || c[k].length > 1400) throw new Error('Missing or invalid source check ' + k);
    }
    const url = new URL(c.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.href !== c.url) throw new Error('Invalid public source URL');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.checked) || !Number.isFinite(Date.parse(c.checked)) ||
        new Date(c.checked).toISOString().slice(0,10) !== c.checked || c.checked < (a.correction?.date ?? a.publishedDate) ||
        c.checked > new Date(Date.now() + 8 * 3600000).toISOString().slice(0,10)) throw new Error('Invalid source check date');
    const sha = createHash('sha256').update(await readFile(join(publicDir, a.pdf.slice(1)))).digest('hex');
    if (sha !== c.pdfSha256) throw new Error('PDF changed. Recheck the source before publishing ' + id);
    const href = '/source-checked/#' + id;
    const pdf = a.pdf + '#page=' + c.pdfPage;
    const locator = 'p. ' + c.page + ', footnote ' + c.note;
    const link = `<a class="sc-strip" href="${e(href)}">${marker}<span>${locator} only · AI-assisted</span><strong>Compare the texts →</strong></a>`;
    links.set(a.doi, (links.get(a.doi) ?? '') + link);
    index.push(`<li><a href="#${e(id)}">${e(c.question)}</a></li>`);
    entries.push({ ...c, articleUrl: a.url, pdfUrl: a.pdfUrl + '#page=' + c.pdfPage, fragment: id });
    cases.push(`<section id="${e(id)}" class="sc-case">
      <p class="eyebrow">Check ${String(cases.length + 1).padStart(2, '0')} · AI-assisted · <time datetime="${e(c.checked)}">${humanDate(c.checked)}</time></p>
      <h2>${e(c.question)}</h2>
      <p class="sc-paper"><a href="${e(a.href)}">${e(a.title)}</a> · <a href="${e(pdf)}">Open PDF at ${locator}</a></p>
      <div class="sc-pair">
        <div><h3>The claim in brief</h3><p>${e(c.claim)}</p></div>
        <div><h3>Where to look</h3><p><a href="${e(c.url)}">${e(c.source)}</a><br>${e(c.pinpoint)}</p></div>
      </div>
      <div class="sc-answer"><h3>What the source supports</h3><p>${e(c.finding)}</p>
        <h3>Where the evidence stops</h3><p>${e(c.limit)}</p></div>
      <p class="sc-scope">This check covers one proposition only. No independent human sign-off is recorded.</p>
      <nav class="record-jumps" aria-label="Check ${cases.length + 1}"><a href="#${e(id)}">Link to this check</a><a href="/updates/#report">Challenge the finding</a><a href="#questions">All questions ↑</a></nav>
    </section>`);
  }
  return { links, marker, index: index.join('\n'), cases: cases.join('\n'),
    data: { programme: 'THQ Source Checked', version: 1, scope: 'One proposition per entry. AI-assisted comparison. No independent human sign-off.', entries } };
}
