import { auditDiscovery } from '../scripts/audit-discovery.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { buildProject, validateJournal, validateArticle, validateOrcid, escapeHtml, safeJsonLd } from '../scripts/build.mjs';

const journal = { title: 'The Human Question', subtitle: 'A Journal of Humanistic Inquiry', description: 'Human-centred inquiry.', founder: 'Albert Tan', officialWebsite: 'https://www.alberttansinhon.com', sourceCode: 'https://github.com/Albertito-AI/open-humanities-journal', siteUrl: 'https://preview.example.org', intendedDomain: 'https://thehumanquestionjournal.com', submissionEmail: null, issn: null, language: 'en-GB', stage: 'pilot', robotsIndex: false };
const issue = { slug: 'volume-1-issue-1', title: 'First issue', volume: '1', number: '1', year: 2026, publishedDate: '2026-11-08' };
const article = { slug: 'human-institutions', title: 'Human institutions', authors: ['A. Scholar'], abstract: 'A study of people and institutions.', keywords: ['law'], pdf: '/articles/human-institutions.pdf', publishedDate: '2026-11-08', licence: 'CC-BY-4.0', issueSlug: issue.slug, pages: '1–10' };

test('ORCID validation accepts checked identifiers and rejects invalid identifiers and markup', () => {
  assert.equal(validateOrcid('0009-0001-8996-7933'), '0009-0001-8996-7933');
  assert.equal(validateOrcid(null), null);
  for (const id of ['0009-0001-8996-7934', 'https://orcid.org/0009-0001-8996-7933', '<img src=x>']) assert.throws(() => validateOrcid(id), /ORCID/);
});

test('issue publication preserves absent volume and verified ORCID in readable citation records', async t => {
  const f = await fixture(t, true);
  await writeFile(join(f.rootDir, 'content/issues.json'), JSON.stringify([{ ...issue, volume: null, title: '2026, Number 1' }]));
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([{ ...article, orcids: ['0009-0001-8996-7933'] }]));
  const result = await buildProject(f);
  const html = await readFile(join(result.outputDirectory, 'articles/human-institutions/index.html'), 'utf8');
  assert.equal(html.match(/<a class="author-orcid" href="([^"]+)"/)[1], 'https://orcid.org/0009-0001-8996-7933');
  assert.equal(html.includes('citation_volume'), false);
  assert.equal(html.includes('citation_doi'), false);
  assert.equal(html.includes('citation_issn'), false);
  const metadata = JSON.parse(await readFile(join(result.outputDirectory, 'articles/human-institutions.json'), 'utf8'));
  assert.equal(metadata.author[0].sameAs, 'https://orcid.org/0009-0001-8996-7933');
  assert.equal(metadata.isPartOf.isPartOf['@type'], 'Periodical');
  assert.equal((await readFile(join(result.outputDirectory, 'articles/human-institutions.bib'), 'utf8')).includes('volume'), false);
  const ris = await readFile(join(result.outputDirectory, 'articles/human-institutions.ris'), 'utf8');
  assert.ok(ris.includes('SP  - 1\r\nEP  - 10'));
  assert.equal(ris.includes('VL  -'), false);
  const issueHtml = await readFile(join(result.outputDirectory, 'issues/volume-1-issue-1/index.html'), 'utf8');
  assert.ok(issueHtml.includes('/articles/human-institutions/'));
  assert.ok(issueHtml.includes('noindex, nofollow'));
});

async function fixture(t, withArticle = false) {
  const rootDir = await mkdtemp(join(tmpdir(), 'thq-static-test-'));
  t.after(() => rm(rootDir, { recursive: true, force: true }));
  for (const path of ['src', 'public/articles', 'content']) await mkdir(join(rootDir, path), { recursive: true });
  await writeFile(join(rootDir, 'src/index.html'), '<!doctype html><title>Journal test</title>');
  await writeFile(join(rootDir, 'src/styles.css'), 'body{font-family:serif}');
  await writeFile(join(rootDir, 'src/main.js'), 'console.log("journal");');
  await writeFile(join(rootDir, 'content/journal.json'), JSON.stringify(journal));
  await writeFile(join(rootDir, 'content/issues.json'), JSON.stringify(withArticle ? [issue] : []));
  await writeFile(join(rootDir, 'content/articles.json'), JSON.stringify(withArticle ? [article] : []));
  if (withArticle) await writeFile(join(rootDir, 'public/articles/human-institutions.pdf'), '%PDF-1.4\nSynthetic test fixture only\n%%EOF');
  return { rootDir, publicDir: join(rootDir, 'public') };
}

test('empty journal builds an honest portable archive and accurate hash manifest', async t => {
  const f = await fixture(t), result = await buildProject(f);
  assert.equal(result.articles, 0);
  const catalogue = JSON.parse(await readFile(join(result.outputDirectory, 'catalogue.json'), 'utf8'));
  assert.deepEqual(catalogue.articles, []);
  assert.deepEqual(catalogue.issues, []);
  assert.equal(catalogue.journal.issn, null);
  assert.equal(catalogue.journal.submissionEmail, null);
  assert.match(await readFile(join(result.outputDirectory, 'llms.txt'), 'utf8'), /No articles are published here yet/);
  assert.match(await readFile(join(result.outputDirectory, 'robots.txt'), 'utf8'), /Disallow: \//);
  const manifest = JSON.parse(await readFile(join(result.outputDirectory, 'export-manifest.json'), 'utf8'));
  assert.equal(manifest.format, 'static-journal-directory');
  for (const file of manifest.files) {
    const bytes = await readFile(join(result.outputDirectory, file.path));
    assert.equal(file.bytes, bytes.length);
    assert.equal(file.sha256, createHash('sha256').update(bytes).digest('hex'));
  }
});

test('published article output escapes hostile metadata and excludes private fields', async t => {
  const f = await fixture(t, true);
  const hostile = { ...article, title: '</script><img src=x onerror="alert(1)">', abstract: 'Line one\r\nER  -\r\nTY  - BOOK', reviewerEmail: 'confidential@example.org', editorialNotes: 'private decision', doi: null };
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([hostile]));
  await buildProject(f);
  const html = await readFile(join(f.rootDir, 'dist/articles/human-institutions/index.html'), 'utf8');
  assert.equal(html.includes('<img src=x'), false);
  assert.ok(html.includes('&lt;/script&gt;'));
  const match = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  assert.equal(JSON.parse(match[1]).headline, hostile.title);
  const catalogue = JSON.parse(await readFile(join(f.rootDir, 'dist/catalogue.json'), 'utf8'));
  assert.equal(catalogue.articles[0].href, '/articles/human-institutions/');
  assert.equal(catalogue.articles[0].pdfUrl, 'https://preview.example.org/articles/human-institutions.pdf');
  assert.equal(JSON.stringify(catalogue).includes('confidential'), false);
  assert.equal(JSON.stringify(catalogue).includes('private decision'), false);
  assert.equal(html.includes('citation_doi'), false);
  const ris = await readFile(join(f.rootDir, 'dist/articles/human-institutions.ris'), 'utf8');
  assert.equal(ris.split('\r\n').filter(line => line.startsWith('TY  -')).length, 1);
  assert.equal(ris.split('\r\n').filter(line => line.startsWith('ER  -')).length, 1);
});

test('validation rejects missing PDF, traversal, encoded path and incorrect issue', async t => {
  const f = await fixture(t, true), context = { publicDir: f.publicDir, issues: new Set([issue.slug]) };
  for (const pdf of ['/articles/../secret.pdf', '/articles/%2e%2e/secret.pdf', '/articles/missing.pdf', '/private/paper.pdf', '/articles/paper.html']) await assert.rejects(validateArticle({ ...article, pdf }, context));
  for (const change of [{ issueSlug: 'unknown' }, { authors: [] }, { publishedDate: '2026-02-31' }, { licence: 'made-up' }]) await assert.rejects(validateArticle({ ...article, ...change }, context));
});

test('public asset copying refuses hidden files, symlinks and unreferenced manuscripts', async t => {
  const f = await fixture(t);
  await writeFile(join(f.publicDir, '.env'), 'SECRET=value');
  await assert.rejects(buildProject(f), /Hidden public asset/);
  await rm(join(f.publicDir, '.env'));
  await writeFile(join(f.rootDir, 'private.txt'), 'private');
  await symlink(join(f.rootDir, 'private.txt'), join(f.publicDir, 'leak.txt'));
  await assert.rejects(buildProject(f), /Symbolic links/);
  await rm(join(f.publicDir, 'leak.txt'));
  await writeFile(join(f.publicDir, 'articles/unpublished.pdf'), '%PDF-1.4\nprivate draft');
  await assert.rejects(buildProject(f), /Unreferenced file/);
});

test('journal metadata omits unknown fields and prevents premature indexing', () => {
  const j = validateJournal({ ...journal, smtpPassword: 'secret', privateNotes: 'hidden' });
  assert.equal('smtpPassword' in j, false);
  assert.equal('privateNotes' in j, false);
  assert.throws(() => validateJournal({ ...journal, robotsIndex: true }), /connected intended domain/);
  assert.throws(() => validateJournal({ ...journal, issn: '1234-5678' }), /check digit/);
  assert.throws(() => validateJournal({ ...journal, sourceCode: 'javascript:alert(1)' }), /HTTPS/);
  assert.equal(escapeHtml('<a href="x">&'), '&lt;a href=&quot;x&quot;&gt;&amp;');
  assert.equal(safeJsonLd({ title: '</script>' }).includes('<'), false);
});

test('failed validation preserves the preceding working distribution', async t => {
  const f = await fixture(t);
  await buildProject(f);
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([article]));
  await assert.rejects(buildProject(f));
  assert.deepEqual(JSON.parse(await readFile(join(f.rootDir, 'dist/catalogue.json'), 'utf8')).articles, []);
});


test('approved NC-ND rights and confirmed editorial roles survive publication exports', async t => {
  const f = await fixture(t, true);
  const name = 'Albert Tan Sin Hon';
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify({ ...journal, president: name, editorInChief: name }));
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([{ ...article, licence: 'CC-BY-NC-ND-4.0' }]));
  const result = await buildProject(f);
  const licence = 'https://creativecommons.org/licenses/by-nc-nd/4.0/';
  const catalogue = JSON.parse(await readFile(join(result.outputDirectory, 'catalogue.json'), 'utf8'));
  assert.equal(catalogue.journal.president, name);
  assert.equal(catalogue.journal.editorInChief, name);
  assert.equal(catalogue.articles[0].licenceUrl, licence);
  const html = await readFile(join(result.outputDirectory, 'articles/human-institutions/index.html'), 'utf8');
  assert.ok(html.includes(`rel="license" href="${licence}"`));
  assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]).license, licence);
  const guide = await readFile(join(result.outputDirectory, 'llms.txt'), 'utf8');
  assert.ok(guide.includes(`President: ${name}`));
  assert.ok(guide.includes(`Editor-in-Chief: ${name}`));
});


test('published home binds its navigation assets to their current bytes', async t => {
  const f = await fixture(t);
  await writeFile(join(f.rootDir, 'src/index.html'), '<link rel="stylesheet" href="/styles.css"><script src="/main.js" defer></script>');
  const first = await buildProject(f);
  const html = await readFile(join(first.outputDirectory, 'index.html'), 'utf8');
  const script = html.match(/src="\/(main\.[a-f0-9]{12}\.js)"/)[1];
  assert.equal(await readFile(join(first.outputDirectory, script), 'utf8'), 'console.log("journal");');
  await writeFile(join(f.rootDir, 'src/main.js'), 'console.log("policies");');
  await buildProject(f);
  const changed = await readFile(join(first.outputDirectory, 'index.html'), 'utf8');
  assert.ok(!changed.includes(script));
  const next = changed.match(/src="\/(main\.[a-f0-9]{12}\.js)"/)[1];
  assert.equal(await readFile(join(first.outputDirectory, next), 'utf8'), 'console.log("policies");');
});

test('screen contrast ships with the new stylesheet and preserves the previous fingerprint', async t => {
  const f = await fixture(t);
  const base = 'body{font-family:serif}';
  const contrast = '@media screen{input::placeholder{color:#333}}';
  await writeFile(join(f.rootDir, 'src/index.html'), '<link rel="stylesheet" href="/styles.css">');
  await writeFile(join(f.rootDir, 'src/screen-contrast.css'), contrast);
  const { outputDirectory } = await buildProject(f);
  const cssName = value => 'styles.' + createHash('sha256').update(value).digest('hex').slice(0, 12) + '.css';
  const contents = name => readFile(join(outputDirectory, name), 'utf8');
  assert.equal(await contents(cssName(base)), base);
  assert.equal(await contents(cssName(base + contrast)), base + contrast);
  assert.equal(await contents('styles.css'), base + contrast);
  assert.ok((await contents('index.html')).includes('href="/' + cssName(base + contrast) + '"'));
});

test('deployment includes strict browser headers and public document rules', async t => {
  const f = await fixture(t, true);
  await buildProject(f);
  const headers = await readFile(join(f.rootDir, 'dist/_headers'), 'utf8');
  for (const control of ["default-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "form-action 'none'", 'X-Content-Type-Options: nosniff', 'Strict-Transport-Security: max-age=31536000']) assert.ok(headers.includes(control));
  assert.ok(!headers.includes('unsafe-inline') && !headers.includes('unsafe-eval'));
  const html = await readFile(join(f.rootDir, 'dist/articles/human-institutions/index.html'), 'utf8');
  assert.doesNotMatch(html, /\sstyle=/);
  for (const name of ['guide.docx', 'payload.js', 'payload.css', 'payload.html']) {
    await writeFile(join(f.publicDir, name), 'test fixture');
    await assert.rejects(buildProject(f), /Unsupported public asset extension/);
    await rm(join(f.publicDir, name));
  }
});

test('the call for papers is a complete static page with the deployed origin and discovery links', async t => {
  const f = await fixture(t);
  const template = await readFile(new URL('../src/call-for-papers.html', import.meta.url), 'utf8');
  await writeFile(join(f.rootDir, 'src/call-for-papers.html'), template);
  const currentCall = {
    issue: 'Second issue', editorialQuestion: 'Who gets to correct the record?',
    submissionBasis: 'rolling', fieldTrialGuide: 'https://example.org/field-card',
  };
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify({ ...journal, currentCall, siteUrl: journal.intendedDomain, robotsIndex: true }));
  const result = await buildProject(f);
  const html = await readFile(join(result.outputDirectory, 'call-for-papers/index.html'), 'utf8');
  const url = `${journal.intendedDomain}/call-for-papers/`;
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
  assert.ok(html.includes(`${journal.intendedDomain}/brand/The_Human_Question_Logo.png`));
  assert.doesNotMatch(html, /\{\{|<script\b|noindex|\sstyle=/);
  assert.match(html, /<h1\b[^>]*>Call for <em>papers<\/em><\/h1>/);
  const stylesheet = html.match(/href="\/(styles\.[a-f0-9]{12}\.css)"/)[1];
  assert.equal(await readFile(join(result.outputDirectory, stylesheet), 'utf8'), 'body{font-family:serif}');
  assert.ok((await readFile(join(result.outputDirectory, 'sitemap.xml'), 'utf8')).includes(`<loc>${url}</loc>`));
  const agentGuide = await readFile(join(result.outputDirectory, 'llms.txt'), 'utf8');
  assert.ok(agentGuide.includes(`[Call for papers](${url})`));
  assert.ok(agentGuide.includes(currentCall.editorialQuestion));
  const publicJournal = JSON.parse(await readFile(join(result.outputDirectory, 'journal.json'), 'utf8'));
  assert.deepEqual(publicJournal.currentCall, { ...currentCall, url });
  const articleFeed = await readFile(join(result.outputDirectory, 'rss.xml'), 'utf8');
  assert.ok(!articleFeed.includes(currentCall.editorialQuestion));
  const manifest = JSON.parse(await readFile(join(result.outputDirectory, 'export-manifest.json'), 'utf8'));
  assert.ok(manifest.files.some(file => file.path === 'call-for-papers/index.html'));

  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify(journal));
  await buildProject(f);
  const preview = await readFile(join(result.outputDirectory, 'call-for-papers/index.html'), 'utf8');
  assert.match(preview, /<meta name="robots" content="noindex, nofollow">/);
  assert.ok(preview.includes(`${journal.siteUrl}/call-for-papers/`));
  assert.ok(!preview.includes(`${journal.intendedDomain}/call-for-papers/`));
});

test('the call for papers links to existing author resources and retains homepage hash views', async t => {
  const generated = await buildProject(await fixture(t));
  const home = await readFile(new URL('../src/index.html', import.meta.url), 'utf8');
  const cfp = await readFile(new URL('../src/call-for-papers.html', import.meta.url), 'utf8');
  assert.ok((home.match(/href="\/call-for-papers\/"/g) ?? []).length >= 3);
  for (const match of cfp.matchAll(/(?:href|src)="(\/[^\"]*)"/g)) {
    const path = match[1];
    if (path === '/' || path === '/call-for-papers/' || path === '/styles.css') continue;
    if (path === '/open-research/') {
      await access(new URL('../src/open-research.html', import.meta.url));
    } else if (path === '/rss.xml') {
      await access(join(generated.outputDirectory, 'rss.xml'));
    } else if (path.startsWith('/#')) {
      assert.ok(home.includes(`id="${path.slice(2)}" data-view="${path.slice(2)}"`), `Existing hash view: ${path}`);
    } else {
      await access(new URL(`../public${path}`, import.meta.url));
    }
  }
  assert.ok(cfp.includes('mailto:editor@thehumanquestionjournal.com'));
});

test('affiliation corrections survive public exports and reject author misalignment', async t => {
  const f = await fixture(t, true);
  const corrected = { ...article, affiliations: ['Pro-Link Insurance Agency, Singapore'], authorRoles: ['Director'], correction: { date: '2026-11-13', note: 'Affiliation corrected; scholarly content unchanged.' } };
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([corrected]));
  const result = await buildProject(f);
  const html = await readFile(join(result.outputDirectory, 'articles/human-institutions/index.html'), 'utf8');
  assert.ok(html.includes('Director, Pro-Link Insurance Agency, Singapore'));
  assert.ok(html.includes('name="citation_author_institution" content="Pro-Link Insurance Agency, Singapore"'));
  assert.ok(html.includes('Affiliation corrected; scholarly content unchanged.'));
  const metadata = JSON.parse(await readFile(join(result.outputDirectory, 'articles/human-institutions.json'), 'utf8'));
  assert.equal(metadata.author[0].affiliation.name, corrected.affiliations[0]);
  assert.equal(metadata.author[0].jobTitle, 'Director');
  assert.equal(metadata.datePublished, article.publishedDate);
  assert.equal(metadata.dateModified, '2026-11-13');
  const context = { publicDir: f.publicDir, issues: new Set([issue.slug]) };
  await assert.rejects(validateArticle({ ...corrected, affiliations: [] }, context), /match the author list/);
  await assert.rejects(validateArticle({ ...corrected, correction: { date: '2026-02-31', note: 'Invalid' } }, context), /real YYYY-MM-DD/);
});

test('corrected PDFs use fresh links throughout publication and keep old URLs as temporary redirects', async t => {
  const f = await fixture(t, true);
  const pdf = '/articles/human-institutions_corrected_20261113.pdf';
  const issuePdf = `/issues/${issue.slug}/complete_corrected_20261113.pdf`;
  const routes = [{ from: article.pdf, to: pdf }, { from: `/issues/${issue.slug}/complete.pdf`, to: issuePdf }];
  await writeFile(join(f.publicDir, pdf), await readFile(join(f.publicDir, article.pdf)));
  await rm(join(f.publicDir, article.pdf));
  await mkdir(join(f.publicDir, 'issues', issue.slug), { recursive: true });
  await writeFile(join(f.publicDir, issuePdf), '%PDF-1.4\nCorrected issue fixture\n%%EOF');
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([{ ...article, pdf }]));
  await writeFile(join(f.rootDir, 'content/issues.json'), JSON.stringify([{ ...issue, pdf: issuePdf }]));
  await writeFile(join(f.rootDir, 'content/pdf-redirects.json'), JSON.stringify(routes));
  const result = await buildProject(f);
  assert.equal(await readFile(join(result.outputDirectory, '_redirects'), 'utf8'), routes.map(route => `${route.from} ${route.to} 302`).join('\n') + '\n');
  const html = await readFile(join(result.outputDirectory, 'articles/human-institutions/index.html'), 'utf8');
  const issueHtml = await readFile(join(result.outputDirectory, `issues/${issue.slug}/index.html`), 'utf8');
  const metadata = JSON.parse(await readFile(join(result.outputDirectory, 'articles/human-institutions.json'), 'utf8'));
  const catalogue = JSON.parse(await readFile(join(result.outputDirectory, 'catalogue.json'), 'utf8'));
  assert.ok(html.includes(`href="${pdf}"`));
  const alias = `/articles/${article.slug}/${pdf.split('/').at(-1)}`;
  assert.ok(html.includes(`name="citation_pdf_url" content="${journal.siteUrl}${alias}"`));
  assert.deepEqual(await readFile(join(result.outputDirectory, alias)), await readFile(join(result.outputDirectory, pdf)));
  assert.ok(issueHtml.includes(`href="${pdf}"`) && issueHtml.includes(`href="${issuePdf}"`));
  assert.equal(metadata.encoding.contentUrl, `${journal.siteUrl}${pdf}`);
  assert.equal(catalogue.articles[0].pdfPath, pdf);
  assert.equal(catalogue.issues[0].pdf, issuePdf);
  for (const route of routes) {
    await assert.rejects(access(join(result.outputDirectory, route.from)), { code: 'ENOENT' });
    for (const output of [html, issueHtml, JSON.stringify(metadata), JSON.stringify(catalogue)]) assert.ok(!output.includes(route.from));
  }
  const headers = await readFile(join(result.outputDirectory, '_headers'), 'utf8');
  assert.ok(headers.includes('Cache-Control: public, no-cache, max-age=0, must-revalidate'));
  for (const path of routes.flatMap(route => [route.from, route.to])) assert.ok(headers.includes(`\n${path}\n  ! Cache-Control\n  Cache-Control: no-store\n`));
  const manifest = JSON.parse(await readFile(join(result.outputDirectory, 'export-manifest.json'), 'utf8'));
  assert.ok(manifest.files.some(file => file.path === '_redirects'));
});

test('PDF redirect configuration is optional and malformed configurations fail without replacing a working build', async t => {
  const f = await fixture(t, true);
  await buildProject(f);
  await assert.rejects(access(join(f.rootDir, 'dist/_redirects')), { code: 'ENOENT' });
  const original = await readFile(join(f.rootDir, 'dist/catalogue.json'), 'utf8');
  for (const config of [null, {}, [{ from: '/articles/old.pdf' }], [{ from: '/articles/old.pdf', to: article.pdf }, { from: '/articles/old.pdf', to: article.pdf }]]) {
    await writeFile(join(f.rootDir, 'content/pdf-redirects.json'), JSON.stringify(config));
    await assert.rejects(buildProject(f), /PDF redirect|Duplicate/);
    assert.equal(await readFile(join(f.rootDir, 'dist/catalogue.json'), 'utf8'), original);
  }
});

test('PDF redirects reject external URLs, path tricks and configuration injection', async t => {
  const f = await fixture(t, true);
  for (const path of ['https://attacker.example/old.pdf', '//attacker.example/old.pdf', '/resources/old.pdf', '/articles/../private.pdf', '/articles/%2e%2e/private.pdf', '/articles/.hidden/old.pdf', '/articles//old.pdf', '/articles/old.pdf?version=1', '/articles/old.pdf#page=1', '/articles/old.pdf\n/evil /elsewhere 302', '/articles/*/old.pdf', '/articles/\\old.pdf']) {
    for (const config of [[{ from: path, to: article.pdf }], [{ from: '/articles/old.pdf', to: path }]]) {
      await writeFile(join(f.rootDir, 'content/pdf-redirects.json'), JSON.stringify(config));
      await assert.rejects(buildProject(f), /safe same-site PDF path/);
    }
  }
});

test('PDF redirects reject loops, chains, unpublished destinations and remaining obsolete assets', async t => {
  const f = await fixture(t, true);
  const old = '/articles/old.pdf', intermediate = '/articles/intermediate.pdf';
  for (const routes of [
    [{ from: old, to: old }],
    [{ from: old, to: intermediate }, { from: intermediate, to: old }],
    [{ from: old, to: intermediate }, { from: intermediate, to: article.pdf }],
    [{ from: old, to: '/issues/volume-1-issue-1/unpublished.pdf' }],
  ]) {
    await writeFile(join(f.rootDir, 'content/pdf-redirects.json'), JSON.stringify(routes));
    await assert.rejects(buildProject(f), /themselves, chain or form loops|published article or issue PDF/);
  }
  const obsolete = `/issues/${issue.slug}/obsolete.pdf`;
  await mkdir(join(f.publicDir, 'issues', issue.slug), { recursive: true });
  await writeFile(join(f.publicDir, obsolete), '%PDF-1.4\nObsolete fixture\n%%EOF');
  await writeFile(join(f.rootDir, 'content/pdf-redirects.json'), JSON.stringify([{ from: obsolete, to: article.pdf }]));
  await assert.rejects(buildProject(f), /source still exists as a public asset/);
});


test('Scholar PDF aliases share the article directory and preserve original bytes and metadata', async t => {
  const f = await fixture(t, true);
  const result = await buildProject(f);
  const html = await readFile(join(result.outputDirectory, 'articles/human-institutions/index.html'), 'utf8');
  const pdfUrl = html.match(/name="citation_pdf_url" content="([^"]+)"/)[1];
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert.equal(new URL('.', pdfUrl).href, canonical);
  const alias = new URL(pdfUrl).pathname;
  const sourceBytes = await readFile(join(f.publicDir, article.pdf));
  assert.deepEqual(await readFile(join(result.outputDirectory, alias)), sourceBytes);
  assert.deepEqual(await readFile(join(result.outputDirectory, article.pdf)), sourceBytes);
  const metadata = JSON.parse(await readFile(join(result.outputDirectory, 'articles/human-institutions.json'), 'utf8'));
  assert.equal(metadata['@id'], canonical);
  assert.equal(metadata.encoding.contentUrl, journal.siteUrl + article.pdf);
});

test('RSS preserves publication dates, individual authors, rights and stable links without inventing identifiers', async t => {
  const f = await fixture(t, true);
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([{ ...article,
    title: 'Law & <institutions>', authors: ['A. Scholar', 'B. Scholar'],
    abstract: 'An abstract with <script> and an ampersand &.', reviewerEmail: 'private@example.org', doi: null,
  }]));
  const result = await buildProject(f);
  const feed = await readFile(join(result.outputDirectory, 'rss.xml'), 'utf8');
  assert.equal((feed.match(/<item>/g) ?? []).length, 1);
  assert.ok(feed.includes('<title>Law &amp; &lt;institutions&gt;</title>'));
  assert.ok(feed.includes('<dc:creator>A. Scholar</dc:creator>'));
  assert.ok(feed.includes('<dc:creator>B. Scholar</dc:creator>'));
  assert.ok(feed.includes('<pubDate>Sun, 08 Nov 2026 00:00:00 GMT</pubDate>'));
  assert.ok(feed.includes(`<guid isPermaLink="true">${journal.siteUrl}/articles/human-institutions/</guid>`));
  assert.ok(feed.includes('<dc:rights>https://creativecommons.org/licenses/by/4.0/</dc:rights>'));
  assert.ok(feed.includes('An abstract with &lt;script&gt; and an ampersand &amp;.'));
  assert.ok(!feed.includes('<script>'));
  assert.ok(!feed.includes('private@example.org'));
  assert.ok(!feed.includes('dc:identifier'));
  assert.ok(!feed.includes('issn'));
});

test('RSS is advertised on every page template and published with its MIME type and manifest entry', async t => {
  const f = await fixture(t, true);
  const founding = { ...issue, slug: '2026-number-1', pdf: '/issues/2026-number-1/final.pdf' };
  await mkdir(join(f.publicDir, 'issues', founding.slug), { recursive: true });
  await writeFile(join(f.publicDir, founding.pdf), '%PDF-1.4\nSynthetic issue fixture\n%%EOF');
  await writeFile(join(f.rootDir, 'content/issues.json'), JSON.stringify([issue, founding]));
  for (const name of ['index.html', 'call-for-papers.html']) {
    await writeFile(join(f.rootDir, 'src', name), await readFile(new URL('../src/' + name, import.meta.url)));
  }
  const result = await buildProject(f);
  for (const path of ['index.html', 'call-for-papers/index.html', 'articles/human-institutions/index.html', `issues/${issue.slug}/index.html`]) {
    const html = await readFile(join(result.outputDirectory, path), 'utf8');
    assert.ok(html.includes(`rel="alternate" type="application/rss+xml" title="The Human Question articles" href="${journal.siteUrl}/rss.xml"`), path);
    assert.ok(html.includes('href="/rss.xml">Article feed (RSS)</a>'), path);
  }
  assert.ok((await readFile(join(result.outputDirectory, '_headers'), 'utf8')).includes('/rss.xml\n  Content-Type: application/rss+xml; charset=utf-8'));
  const manifest = JSON.parse(await readFile(join(result.outputDirectory, 'export-manifest.json'), 'utf8'));
  assert.ok(manifest.files.some(file => file.path === 'rss.xml'));
  assert.ok(manifest.files.some(file => file.path === 'articles/human-institutions/human-institutions.pdf'));
});


test('online ISSN appears in the issue, article and citation downloads', async t => {
  const f = await fixture(t, true);
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify({
    ...journal, issn: '3100-3141', publisherType: 'Person', publisher: 'Test Publisher'
  }));
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const articlePath = 'articles/human-institutions';
  const html = await read(articlePath + '/index.html');
  assert.ok(html.includes('ISSN 3100-3141 (Online)'));
  assert.ok(html.includes('name="citation_issn" content="3100-3141"'));
  assert.ok((await read(`issues/${issue.slug}/index.html`)).includes('ISSN 3100-3141 (Online)'));
  assert.ok((await read(articlePath + '.ris')).includes('SN  - 3100-3141\r\n'));
  assert.ok((await read(articlePath + '.bib')).includes('issn = {3100-3141}'));
  assert.equal(JSON.parse(await read(articlePath + '.json')).publisher['@type'], 'Person');
});

test('article DOI and registered names agree across the pages, feed and citation files', async t => {
  const f = await fixture(t, true);
  const doi = '10.1234/a1b2c3', resolver = 'https://doi.org/' + doi;
  const parts = { givenName: 'Bo', familyName: 'Li' };
  const source = { ...article, authors: ['Li Bo'], authorNameParts: [parts], doi };
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([source]));
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const base = 'articles/' + source.slug;
  const html = await read(base + '/index.html');
  assert.ok(html.includes(`name="citation_doi" content="${doi}"`));
  for (const page of [html, await read('issues/' + issue.slug + '/index.html')]) {
    assert.ok(page.includes(`href="${resolver}">${resolver}</a>`));
  }
  const metadata = JSON.parse(await read(base + '.json'));
  assert.equal(metadata.sameAs, resolver);
  assert.equal(metadata.identifier.value, doi);
  assert.equal(metadata.author[0].name, 'Li Bo');
  assert.equal(metadata.author[0].familyName, parts.familyName);
  assert.deepEqual(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]), metadata);
  const bib = await read(base + '.bib'), ris = await read(base + '.ris');
  assert.ok(bib.includes(`doi = {${doi}}`));
  assert.ok(bib.includes('author = {Li, Bo}'));
  assert.ok(ris.includes(`DO  - ${doi}\r\n`));
  assert.ok(ris.includes('AU  - Li, Bo\r\n'));
  assert.ok((await read('rss.xml')).includes(`<dc:identifier>${resolver}</dc:identifier>`));
  assert.equal(JSON.parse(await read('catalogue.json')).articles[0].doi, doi);
});

test('a DOI cannot silently be reused across two papers', async t => {
  const f = await fixture(t, true);
  const first = { ...article, doi: '10.1234/a1b2c3' };
  const second = { ...article, slug: 'different', pdf: '/articles/different.pdf', doi: first.doi.toUpperCase() };
  await writeFile(join(f.publicDir, 'articles/different.pdf'), '%PDF-1.4\nTest only\n%%EOF');
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([first, second]));
  await assert.rejects(buildProject(f), /Duplicate article DOI/);
});

test('reading list and agent guide credit each paper, with identical inline and downloadable metadata', async t => {
  const f = await fixture(t, true);
  const founding = { ...issue, slug: '2026-number-1' };
  const source = { ...article, issueSlug: founding.slug, title: 'Care & power', doi: '10.1234/example' };
  await writeFile(join(f.rootDir, 'content/issues.json'), JSON.stringify([founding]));
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([source]));
  await writeFile(join(f.rootDir, 'src/index.html'), '<main>{{FOUNDING_READINGS}}</main>');
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const home = await read('index.html');
  assert.ok(home.includes('<a href="/articles/human-institutions/">Care &amp; power</a>'));
  assert.ok(home.includes('<strong>A. Scholar</strong>'));
  assert.ok(home.includes('href="https://doi.org/10.1234/example"'));
  const guide = await read('llms.txt');
  assert.ok(guide.includes('by A. Scholar. Pages 1–10. https://doi.org/10.1234/example'));
  const html = await read('articles/human-institutions/index.html');
  assert.ok(html.includes('href="/citations/human-institutions.jsonld" download'));
  assert.ok(html.includes('href="/articles/human-institutions.json"'));
  assert.equal(await read('articles/human-institutions.json'), await read('citations/human-institutions.jsonld'));
  assert.ok((await read('_headers')).includes('/citations/*\n  Content-Type: application/ld+json; charset=utf-8\n  Content-Disposition: attachment'));
});

test('the Thai regulation link appears only on the relevant article page', async t => {
  const f = await fixture(t, true);
  const source = { ...article, doi: '10.84197/a5hveagkkj' };
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([source]));
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const html = await read('articles/human-institutions/index.html');
  const link = 'https://reg.kpru.ac.th/th/data/rules/65033104.pdf#page=2';
  assert.equal(html.split(link).length, 2);
  assert.ok(html.includes('Page 51, footnote 13'));
  assert.ok(html.includes('datetime="2026-12-30"'));
  assert.ok(html.includes('clauses 5, 7 and 9'));
  assert.ok(!html.includes('source-rg-280'));
  for (const path of ['index.html', 'catalogue.json', 'articles/human-institutions.json', 'articles/human-institutions.ris', 'articles/human-institutions.bib']) {
    assert.ok(!(await read(path)).includes(link), path);
  }
});

test('a moved regulatory guide has a dated note only on the relevant landing page', async t => {
  const f = await fixture(t, true);
  const source = { ...article, doi: '10.84197/yrncmbjhfs' };
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([source]));
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const html = await read('articles/human-institutions/index.html');
  assert.ok(html.includes('id="source-rg-280"'));
  assert.ok(html.includes('31 March 2025'));
  assert.ok(html.includes('December 2026 update'));
  const note = html.match(/<aside [^>]*id="source-rg-280"[^>]*>([\s\S]*?)<\/aside>/);
  const href = note[1].match(/<a href="([^"]+)">/)[1];
  assert.equal(href, 'https://www.asic.gov.au/regulatory-resources/find-a-document/regulatory-guides/rg-280-sustainability-reporting');
  for (const file of ['catalogue.json', 'articles/human-institutions.json', 'articles/human-institutions.ris', 'articles/human-institutions.bib']) {
    assert.ok(!(await read(file)).includes('source-rg-280'));
  }
});

test('the partnership invitation is discoverable from the issue and uses the configured editorial mailbox', async t => {
  const f = await fixture(t, true);
  const template = await readFile(new URL('../src/partnerships.html', import.meta.url), 'utf8');
  await writeFile(join(f.rootDir, 'src/partnerships.html'), template);
  const config = { ...journal, siteUrl: journal.intendedDomain, robotsIndex: true, submissionEmail: 'office@example.org' };
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify(config));
  const result = await buildProject(f);
  const read = path => readFile(join(result.outputDirectory, path), 'utf8');
  const url = config.siteUrl + '/partnerships/';
  const page = await read('partnerships/index.html');
  assert.ok(page.includes(`rel="canonical" href="${url}"`));
  assert.ok(page.includes('mailto:office@example.org?subject=THQ%20publishing%20partnership'));
  assert.ok(!page.includes('{{'));
  assert.match(page, /href="\/styles\.[a-f0-9]{12}\.css"/);
  assert.ok((await read('sitemap.xml')).includes(`<loc>${url}</loc>`));
  assert.ok((await read('llms.txt')).includes(url));
  assert.ok((await read(`issues/${issue.slug}/index.html`)).includes('href="/partnerships/"'));
  assert.ok(!(await read('rss.xml')).includes(url));
  for (const lang of ['zh-Hans', 'ru', 'es', 'pt-BR']) assert.ok(page.includes(`lang="${lang}"`));
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify(journal));
  await assert.rejects(buildProject(f), /requires an editorial address/);
});

test('the student workshop is linked on the homepage and exports the public worksheet', async t => {
  const f = await fixture(t);
  const path = 'resources/THQ_Student_Editor_Workshop.pdf';
  const worksheet = await readFile(new URL('../public/' + path, import.meta.url));
  const homepage = await readFile(new URL('../src/index.html', import.meta.url), 'utf8');
  const partners = await readFile(new URL('../src/partnerships.html', import.meta.url), 'utf8');
  const nav = homepage.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(nav?.[1].includes('href="#training"'));
  assert.ok(partners.includes('href="/#training"'));
  const section = homepage.match(/<section id="training"[^>]*>([\s\S]*?)<\/section>/);
  assert.ok(section?.[1].includes('href="/' + path + '" download'));
  assert.equal(worksheet.subarray(0, 5).toString(), '%PDF-');
  await mkdir(join(f.publicDir, 'resources'));
  await writeFile(join(f.publicDir, path), worksheet);
  const { outputDirectory } = await buildProject(f);
  assert.deepEqual(await readFile(join(outputDirectory, path)), worksheet);
});

test('the THQ publication record agrees with the journal, the founding articles and both image policies', async t => {
  const f = await fixture(t);
  const badge = 'brand/cc-by-nc-nd-4.0.png';
  const image = 'https://assets.crossref.org/logo/member-badges/member-badge-member.svg';
  const copy = async name => writeFile(join(f.rootDir, name), await readFile(new URL('../' + name, import.meta.url)));
  await mkdir(join(f.publicDir, 'brand'));
  for (const name of ['src/index.html', 'src/publication-record.html', 'content/journal.json', 'content/articles.json', 'content/issues.json', 'public/' + badge]) await copy(name);
  const first = JSON.parse(await readFile(join(f.rootDir, 'content/issues.json'))).find(i => i.slug === '2026-number-1');
  await writeFile(join(f.rootDir, 'content/issues.json'), JSON.stringify([first]));
  await mkdir(join(f.publicDir, 'issues', first.slug), { recursive: true });
  await writeFile(join(f.publicDir, first.pdf), '%PDF-1.4\nFixture only\n%%EOF');
  await writeFile(join(f.publicDir, first.cover), 'Fixture cover');
  const articles = JSON.parse(await readFile(join(f.rootDir, 'content/articles.json'))).filter(a => a.issueSlug === first.slug);
  const saveArticles = () => writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify(articles));
  await saveArticles();
  for (const a of articles) await writeFile(join(f.publicDir, a.pdf), '%PDF-1.4\nFixture only\n%%EOF');
  const { outputDirectory } = await buildProject(f);
  const read = path => readFile(join(outputDirectory, path), 'utf8');
  const home = await read('index.html');
  assert.ok(home.includes('href="#record"') && home.includes('id="record"'));
  assert.ok(home.includes('https://search.crossref.org/search/works?q=3100-3141&amp;from_ui=yes'));
  assert.ok(home.includes(`<img src="${image}" width="200" height="200" alt="Crossref Member Badge">`));
  for (const source of [home, await read('_headers')]) assert.ok(source.includes(`img-src 'self' data: ${image};`));
  assert.ok(home.includes('National Library Board') && !/Similarity Check|Diamond Discovery Hub|nlb\.gov\.sg/i.test(home));
  for (const path of ['index.html', 'issues/' + first.slug + '/index.html', ...articles.map(a => 'articles/' + a.slug + '/index.html')]) {
    const html = await read(path);
    assert.ok(html.includes(`href="https://creativecommons.org/licenses/by-nc-nd/4.0/"><img src="/${badge}"`), path);
  }
  articles[0].licence = 'CC-BY-4.0';
  await saveArticles();
  await assert.rejects(buildProject(f), /Review the THQ publication record/);
  await rm(join(f.rootDir, 'src/publication-record.html'));
  await buildProject(f);
  for (const path of ['index.html', 'issues/' + first.slug + '/index.html', 'articles/' + articles[0].slug + '/index.html']) {
    assert.ok(!(await read(path)).includes('src="/' + badge + '"'), path);
  }
});

test('discovery checks each linked local PDF including the white paper, without fetching external links', async t => {
  const f = await fixture(t);
  const config = { ...journal, siteUrl: journal.intendedDomain, robotsIndex: true };
  const resource = 'resources/THQ_Vision_and_Funding_White_Paper.pdf';
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify(config));
  await writeFile(join(f.rootDir, 'src/index.html'),
    `<head><link rel="canonical" href="${config.siteUrl}/"></head>
     <a href="/${resource}#page=2">Proposal</a>
     <a href="https://example.org/other.pdf">External reference</a>`);
  const { outputDirectory } = await buildProject(f);
  const pdf = join(outputDirectory, resource);
  await assert.rejects(auditDiscovery(outputDirectory), /missing.*THQ_Vision/);
  await mkdir(join(outputDirectory, 'resources'));
  await writeFile(pdf, '<!doctype html>Not a PDF');
  await assert.rejects(auditDiscovery(outputDirectory), /invalid.*THQ_Vision/);
  await writeFile(pdf, '%PDF-1.4\nFixture only\n%%EOF');
  assert.equal((await auditDiscovery(outputDirectory)).status, 'passed');
});

test('discovery rejects a wrong DOI, duplicate DOI or substituted article PDF despite a valid signature', async t => {
  const f = await fixture(t, true);
  const config = { ...journal, siteUrl: journal.intendedDomain, robotsIndex: true };
  const doi = '10.1234/example';
  await writeFile(join(f.rootDir, 'content/journal.json'), JSON.stringify(config));
  await writeFile(join(f.rootDir, 'content/articles.json'), JSON.stringify([{...article, doi}]));
  await writeFile(join(f.rootDir, 'src/index.html'), `<head><link rel="canonical" href="${config.siteUrl}/"></head>`);
  const { outputDirectory } = await buildProject(f);
  const dir = join(outputDirectory, 'articles', article.slug);
  const path = join(dir, 'index.html');
  const page = await readFile(path, 'utf8');
  const tag = `<meta name="citation_doi" content="${doi}">`;
  assert.ok(page.includes(tag));
  assert.equal((await auditDiscovery(outputDirectory)).status, 'passed');
  for (const change of ['', tag + tag, tag.replace(doi, '10.1234/other')]) {
    await writeFile(path, page.replace(tag, change));
    await assert.rejects(auditDiscovery(outputDirectory), /DOI metadata differs/);
  }
  await writeFile(path, page);
  await writeFile(join(dir, 'human-institutions.pdf'), '%PDF-1.4\nAnother article\n%%EOF');
  await assert.rejects(auditDiscovery(outputDirectory), /PDF copy differs/);
});
