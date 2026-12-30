import { readFile, writeFile, mkdir, readdir, lstat, realpath, stat, rm, rename, mkdtemp } from 'node:fs/promises';
import { resolve, join, relative, dirname, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sourceChecks } from './source-checks.mjs';
import { createHash } from 'node:crypto';
import { articlePdfAlias, rssDiscoveryTag, renderRss } from './discovery.mjs';

const LICENCES = {
  'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC-BY-NC-ND-4.0': 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
  'CC-BY-SA-4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ASSET_EXTENSIONS = new Set(['.pdf', '.txt', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.woff', '.woff2']);
const FOOTNOTE_ORGANISER = 'https://albertito-ai.github.io/atlas-footnote-organiser/';
const ALBERT_CONTACT = '<p class="professional-contact">Albert Tan: <a href="https://alberttansinhon.com">alberttansinhon.com</a> · Professional enquiries: <!--email_off--><a href="mailto:info@alberttansinhon.com">info@alberttansinhon.com</a><!--/email_off--></p>';

function object(value, label) { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object`); return value; }
function text(value, label, max = 10000) { if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`${label} must be a non-empty string of at most ${max} characters`); return value.trim(); }
function slug(value, label) { const s = text(value, label, 100); if (!SLUG.test(s)) throw new Error(`${label} must contain lowercase words separated by hyphens`); return s; }
function date(value, label) { const s = text(value, label, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new Error(`${label} must be a real YYYY-MM-DD date`); return s; }
function url(value, label, originOnly = false) { const s = text(value, label, 2048); let u; try { u = new URL(s); } catch { throw new Error(`${label} must be a valid HTTPS URL`); } if (u.protocol !== 'https:' || u.username || u.password || (originOnly && (u.pathname !== '/' || u.search || u.hash))) throw new Error(`${label} must be an HTTPS ${originOnly ? 'origin' : 'URL'} without credentials`); return originOnly ? u.origin : s; }
function strings(value, label, min = 0, max = 30) { if (!Array.isArray(value) || value.length < min || value.length > max) throw new Error(`${label} must be an array of ${min} to ${max} strings`); return value.map(v => text(v, label, 300)); }
function optionalText(value, label, max = 1000) { return value == null || value === '' ? null : text(value, label, max); }
function within(parent, child) { return child === parent || child.startsWith(parent + sep); }
function absolute(journal, path) { return journal.siteUrl ? new URL(path, journal.siteUrl).href : path; }

export function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
export function safeJsonLd(value) { return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); }

export function validateJournal(input) {
  const j = object(input, 'Journal');
  let issn = null;
  if (j.issn != null && j.issn !== '') {
    issn = text(j.issn, 'ISSN', 9);
    if (!/^\d{4}-\d{3}[\dX]$/.test(issn)) throw new Error('ISSN format is invalid');
    const chars = issn.replace('-', '').split('');
    if (chars.reduce((sum, char, i) => sum + (char === 'X' ? 10 : Number(char)) * (8 - i), 0) % 11 !== 0) throw new Error('ISSN check digit is invalid');
  }
  const submissionEmail = optionalText(j.submissionEmail, 'Submission email', 254);
  if (submissionEmail && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(submissionEmail)) throw new Error('Submission email is invalid');
  const journal = {
    title: text(j.title, 'Journal title', 200), subtitle: text(j.subtitle, 'Journal subtitle', 300),
    description: text(j.description, 'Journal description', 5000), founder: text(j.founder, 'Founder', 200),
    editorInChief: optionalText(j.editorInChief, 'Editor-in-Chief', 200), president: optionalText(j.president, 'President', 200), publisher: optionalText(j.publisher, 'Publisher', 200),
    publisherType: j.publisherType === 'Person' ? 'Person' : 'Organization',
    imprint: optionalText(j.imprint, 'Imprint', 200),
    officialWebsite: url(j.officialWebsite, 'Official website'), sourceCode: url(j.sourceCode, 'Source repository'),
    ...(j.zenodoCommunity ? { zenodoCommunity: url(j.zenodoCommunity, 'Zenodo community') } : {}),
    siteUrl: j.siteUrl == null || j.siteUrl === '' ? null : url(j.siteUrl, 'Site URL', true),
    intendedDomain: url(j.intendedDomain, 'Intended domain', true), submissionEmail, issn,
    language: text(j.language, 'Language', 30), stage: text(j.stage, 'Stage', 30), robotsIndex: j.robotsIndex === true,
    submissionMethod: 'email',
  };
  if (journal.robotsIndex && journal.siteUrl !== journal.intendedDomain) throw new Error('Enable indexing only after siteUrl matches the connected intended domain');
  if (j.currentCall) {
    const call = object(j.currentCall, 'Current call for papers');
    journal.currentCall = {
      issue: text(call.issue, 'Issue label', 100),
      editorialQuestion: text(call.editorialQuestion, 'Editorial question', 300),
      submissionBasis: text(call.submissionBasis, 'Submission basis', 100),
      url: absolute(journal, '/call-for-papers/'),
      fieldTrialGuide: url(call.fieldTrialGuide, 'Field trial guide'),
    };
  }
  return journal;
}

export function validateIssue(input) {
  const i = object(input, 'Issue');
  const year = Number(i.year);
  if (!Number.isInteger(year) || year < 1900 || year > 9999) throw new Error('Issue year is invalid');
  const issueSlug = slug(i.slug, 'Issue slug');
  const asset = (value, extension, label) => {
    if (value == null) return null;
    const path = text(value, label, 500);
    if (!new RegExp(`^/issues/${issueSlug}/[a-zA-Z0-9][a-zA-Z0-9_-]*\\.${extension}$`).test(path)) throw new Error(`${label} must be a safe issue-local path`);
    return path;
  };
  return { slug: issueSlug, title: text(i.title, 'Issue title', 300), volume: i.volume == null ? null : optionalText(String(i.volume), 'Volume', 30), number: text(String(i.number ?? ''), 'Issue number', 30), year, publishedDate: date(i.publishedDate, 'Issue publication date'), pdf: asset(i.pdf, 'pdf', 'Issue PDF'), cover: asset(i.cover, '(?:jpg|jpeg|png|webp)', 'Issue cover'), description: optionalText(i.description, 'Issue description', 2000), pages: optionalText(i.pages, 'Issue pages', 100) };
}

export function validateOrcid(value) {
  if (value == null) return null;
  const id = text(value, 'ORCID', 19);
  if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(id)) throw new Error('ORCID format is invalid');
  const digits = id.replaceAll('-', '');
  let total = 0;
  for (const char of digits.slice(0, 15)) total = (total + Number(char)) * 2;
  const check = (12 - total % 11) % 11;
  if (digits[15] !== (check === 10 ? 'X' : String(check))) throw new Error('ORCID check digit is invalid');
  return id;
}

export async function validateArticle(input, { issues, publicDir }) {
  const a = object(input, 'Article');
  const issueSlug = slug(a.issueSlug, 'Article issue slug');
  if (!issues.has(issueSlug)) throw new Error(`Article references unknown issue: ${issueSlug}`);
  const pdf = text(a.pdf, 'Article PDF path', 500);
  if (!/^\/articles\/[a-zA-Z0-9][a-zA-Z0-9._/-]*\.pdf$/i.test(pdf) || pdf.split('/').some(segment => segment === '.' || segment === '..' || segment.startsWith('.'))) throw new Error('PDF path must be a safe /articles/name.pdf path');
  const publicRoot = resolve(publicDir), localPdf = resolve(publicRoot, '.' + pdf);
  if (!within(publicRoot, localPdf)) throw new Error('PDF path leaves public directory');
  let pdfStat;
  try { pdfStat = await lstat(localPdf); } catch { throw new Error(`Referenced PDF does not exist: ${pdf}`); }
  if (pdfStat.isSymbolicLink() || !pdfStat.isFile()) throw new Error('PDF must be a regular file, not a symbolic link');
  const realRoot = await realpath(publicRoot), realPdf = await realpath(localPdf);
  if (!within(realRoot, realPdf)) throw new Error('PDF path resolves outside public directory');
  let parent = dirname(localPdf);
  while (within(publicRoot, parent)) { if ((await lstat(parent)).isSymbolicLink()) throw new Error('PDF path includes a symbolic-link directory'); if (parent === publicRoot) break; parent = dirname(parent); }
  if (pdfStat.size < 5 || pdfStat.size > 100 * 1024 * 1024) throw new Error('PDF must be non-empty and at most 100 MB');
  const bytes = await readFile(localPdf);
  if (!bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Referenced file lacks a PDF signature');
  const licence = text(a.licence, 'Article licence', 30);
  if (!Object.hasOwn(LICENCES, licence)) throw new Error('Article licence must be CC-BY-4.0, CC-BY-SA-4.0 or CC-BY-NC-ND-4.0');
  const doi = optionalText(a.doi, 'DOI', 300);
  if (doi && !/^10\.\d{4,9}\/[^\s]+$/.test(doi)) throw new Error('DOI must be the assigned identifier beginning 10., not a URL');
  const authors = strings(a.authors, 'Authors', 1, 50);
  const orcids = a.orcids == null ? authors.map(() => null) : a.orcids;
  if (!Array.isArray(orcids) || orcids.length !== authors.length) throw new Error('ORCID list must match the author list');
  const authorText = (values, label) => {
    if (values == null) return authors.map(() => null);
    if (!Array.isArray(values) || values.length !== authors.length) throw new Error(`${label} list must match the author list`);
    return values.map(value => optionalText(value, label, 500));
  };
  const authorNameParts = a.authorNameParts?.map?.(part => ({
    givenName: text(part?.givenName, 'Given name', 250),
    familyName: text(part?.familyName, 'Family name', 250)
  }));
  if (a.authorNameParts != null && authorNameParts?.length !== authors.length) throw new Error('Name parts must match the author list');
  const affiliations = authorText(a.affiliations, 'Affiliation');
  const authorRoles = authorText(a.authorRoles, 'Author role');
  const correction = a.correction == null ? null : { date: date(object(a.correction, 'Correction').date, 'Correction date'), note: text(a.correction.note, 'Correction note', 2000) };
  return {
    slug: slug(a.slug, 'Article slug'), title: text(a.title, 'Article title', 1000), authors, ...(authorNameParts ? { authorNameParts } : {}), affiliations, authorRoles, correction, orcids: orcids.map(validateOrcid),
    orcidAuthentication: orcids.map(id => id ? 'unauthenticated' : null),
    abstract: text(a.abstract, 'Abstract', 30000), keywords: strings(a.keywords, 'Keywords', 0, 30),
    pdf, publishedDate: date(a.publishedDate, 'Article publication date'), licence, licenceUrl: LICENCES[licence],
    issueSlug, pages: text(String(a.pages ?? ''), 'Pages or article number', 100), doi,
  };
}

function oneLine(value) { return String(value).replace(/[\r\n\u0000-\u001f\u007f]+/g, ' ').trim(); }
function bibEscape(value) { const replacements = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '%': '\\%', '&': '\\&', '#': '\\#', '_': '\\_', '$': '\\$', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' }; return oneLine(value).replace(/[\\{}%&#_$~^]/g, c => replacements[c]); }
// Keep the published byline for readers. Reference managers need an explicit family name.
function citationNames(article) {
  return article.authors.map((name, index) => {
    const parts = article.authorNameParts?.[index];
    return parts ? `${parts.familyName}, ${parts.givenName}` : name;
  });
}
function doiLink(article) {
  if (!article.doi) return '';
  const url = escapeHtml(`https://doi.org/${article.doi}`);
  return `<a class="article-doi" href="${url}">${url}</a>`;
}
// These questions introduce the reading list. Published titles, authors and
// identifiers always come from the validated catalogue, including without JS.
const foundingQuestions = new Map([
  ['when-an-estimate-becomes-a-warranty', 'Who pays when a supplier revises its emissions figures?'],
  ['equal-standing-and-social-power', 'Who provides care while a decision is under challenge?'],
  ['authority-to-settle', 'Who can promise a settlement on behalf of a state?'],
  ['insurance-underwriting-and-social-protection', 'Which losses still fall on the people insurance is meant to protect?'],
  ['teaching-legal-reasoning-generative-ai-thailand', 'A legal memo is right. Can the student defend the reasoning?'],
]);
// Bind the reading links to HTML only. Keep author text, citations, feeds and
// downloadable records separate from the editor's independent resources.
const openAlex = new Map([
  ['10.84197/yrncmbjhfs', 'W7253779593'],
  ['10.84197/aax9hp3uw5', 'W7253625818'],
  ['10.84197/5zvy8qdemb', 'W7253435506'],
  ['10.84197/g323hda2bh', 'W7253585475'],
  ['10.84197/a5hveagkkj', 'W7253419803']
]);
const readingPaths = new Map([
  ['when-an-estimate-becomes-a-warranty', [['/asean-esg-law/digest/', 'Disclosure duties'], ['/asean-esg-law/practice/', 'Board exercise']]],
  ['equal-standing-and-social-power', [['/writings/migrant-care-labour-singapore-austria/', 'Care and autonomy'], ['/legal-reasoning/', 'Test an argument']]],
  ['authority-to-settle', [['/asean-esg-law/cases/', 'ASEAN case law'], ['/legal-reasoning/practice/', 'Argue both sides']]],
  ['insurance-underwriting-and-social-protection', [['/writings/insurance-backed-offshore-liquidity/', 'Insurance and financial law'], ['/ibol/', 'Teaching companion']]],
  ['teaching-legal-reasoning-generative-ai-thailand', [['/writings/', 'Scholarly writing'], ['/legal-reasoning/', 'Legal reasoning exercises']]],
  ['call', [['/asean-esg-law/enforcement/', 'Enforcement timelines'], ['/explore/facilitator-guide/', 'Facilitator’s guide']]],
  ['issue', [['/asean-esg-law/', 'ESG law in ASEAN'], ['/legal-reasoning/practice/', 'Classroom cases']]],
]);
function withReadingLinks(html, journal, issue, context, next, partnerships = false) {
  if (journal.officialWebsite !== 'https://alberttansinhon.com' || !issue) return html;
  const e = escapeHtml;
  const paths = readingPaths.get(context) ?? [['/writings/', 'Research papers'], ['/legal-reasoning/', 'Legal reasoning exercises']];
  const external = paths.map(([path, label]) =>
    `<a rel="external noreferrer" href="${e(journal.officialWebsite + path)}">${e(label)}</a>`).join(' ');
  const contents = `/issues/${e(issue.slug)}/#contents`;
  const follow = next ? `<a href="${e(next.href)}">${context === 'issue' ? 'First' : 'Next'} article · ${e(next.authors.join(' · '))}</a>` : '';
  const links = `<nav class="reading-links" aria-label="Further reading" data-nosnippet>
    <div><strong>In this journal</strong><a href="${contents}">${e(issue.title)} contents</a>${follow}${partnerships ? '<a href="/partnerships/">Publishing partnerships</a>' : ''}</div>
    <div><strong>On Albert Tan’s personal site</strong>${external}
      <details class="ats-index"><summary>More from Albert</summary><div><a href="https://alberttansinhon.com/listen-and-learn/#music">Bert Chan’s music</a><a href="https://alberttansinhon.com/math-arcade/">Math Arcade</a><a href="https://alberttansinhon.com/writings/#book">Books</a><a href="${context === 'issue' ? 'https://thehumanquestionjournal.com/' : 'https://thehumanquestionjournal.com/issues/2026-number-1/'}">THQ Journal</a><a href="https://github.com/Albertito-AI">GitHub projects</a><a href="https://papers.ssrn.com/sol3/cf_dev/AbsByAuth.cfm?per_id=3025132">SSRN papers</a><a href="https://alberttansinhon.com/explore/">Explore all work</a></div></details>
    </div>
  </nav>`;
  return html.replace('</body>', () => links + '</body>');
}

function foundingReadings(articles) {
  const e = escapeHtml;
  const rows = articles.map((article, index) => {
    const question = foundingQuestions.get(article.slug);
    return `<li>
      <span class="reading-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
      <div><h3><a href="${e(article.href)}">${e(question ?? article.title)}</a></h3>
      ${question ? `<p class="reading-title">${e(article.title)}</p>` : ''}</div>
      <div class="reading-credit"><strong>${article.authors.map(e).join(' · ')}</strong>
      <span>Pages ${e(article.pages)}</span>${doiLink(article)}</div>
    </li>`;
  });
  return rows.length ? `<ol class="reading-list" role="list">${rows.join('\n')}</ol>` : '';
}
function citationDownload(article) {
  return `citations/${article.slug}.jsonld`;
}
export function bibtex(article, issue, journal) {
  const fields = { title: article.title, author: citationNames(article).join(' and '), journal: `${journal.title} - ${journal.subtitle}`, ...(journal.issn ? { issn: journal.issn } : {}), ...(issue.volume ? { volume: issue.volume } : {}), number: issue.number, year: article.publishedDate.slice(0, 4), pages: article.pages.replace('–', '--'), url: article.url, ...(article.doi ? { doi: article.doi } : {}) };
  return `@article{thq_${article.slug},\n${Object.entries(fields).map(([key, value]) => `  ${key} = {${bibEscape(value)}}`).join(',\n')}\n}\n`;
}
export function ris(article, issue, journal) {
  const range = oneLine(article.pages).split(/[–-]/);
  return ['TY  - JOUR', `TI  - ${oneLine(article.title)}`, ...citationNames(article).map(name => `AU  - ${oneLine(name)}`), `JO  - ${oneLine(`${journal.title} - ${journal.subtitle}`)}`, ...(journal.issn ? [`SN  - ${oneLine(journal.issn)}`] : []), ...(issue.volume ? [`VL  - ${oneLine(issue.volume)}`] : []), `IS  - ${oneLine(issue.number)}`, `PY  - ${article.publishedDate.slice(0, 4)}`, `SP  - ${range[0]}`, ...(range[1] ? [`EP  - ${range[1]}`] : []), `AB  - ${oneLine(article.abstract)}`, ...article.keywords.map(k => `KW  - ${oneLine(k)}`), `UR  - ${oneLine(article.url)}`, ...(article.doi ? [`DO  - ${oneLine(article.doi)}`] : []), 'ER  -', ''].join('\r\n');
}

export function articleJsonLd(article, issue, journal) {
  const periodical = { '@type': 'Periodical', name: `${journal.title} - ${journal.subtitle}`, ...(journal.issn ? { issn: journal.issn } : {}) };
  return { '@context': 'https://schema.org', '@type': 'ScholarlyArticle', '@id': article.url, url: article.url, headline: article.title, abstract: article.abstract, author: article.authors.map((name, index) => ({ '@type': 'Person', name, ...article.authorNameParts?.[index], ...(article.affiliations?.[index] ? { affiliation: { '@type': 'Organization', name: article.affiliations[index] } } : {}), ...(article.authorRoles?.[index] ? { jobTitle: article.authorRoles[index] } : {}), ...(article.orcids?.[index] ? { sameAs: `https://orcid.org/${article.orcids[index]}` } : {}) })), datePublished: article.publishedDate, ...(article.correction ? { dateModified: article.correction.date, correction: { '@type': 'CorrectionComment', dateCreated: article.correction.date, text: article.correction.note } } : {}), keywords: article.keywords, inLanguage: journal.language, isAccessibleForFree: true, license: article.licenceUrl, pagination: article.pages, ...(journal.publisher ? { publisher: { '@type': journal.publisherType ?? 'Organization', name: journal.publisher } } : {}), ...(article.doi ? { identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: article.doi }, sameAs: `https://doi.org/${article.doi}` } : {}), isPartOf: { '@type': 'PublicationIssue', issueNumber: issue.number, datePublished: issue.publishedDate, url: absolute(journal, `/issues/${issue.slug}/`), isPartOf: issue.volume ? { '@type': 'PublicationVolume', volumeNumber: issue.volume, isPartOf: periodical } : periodical }, encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: article.pdfUrl } };
}

function issnLine(journal) {
  return journal.issn ? `<br>ISSN ${escapeHtml(journal.issn)} (Online)` : '';
}

// Dated editorial guidance on moved links belongs on the landing page only.
// Never replace a historical citation with a later edition in the publication.
function sourceNote(article) {
  if (article.doi === '10.84197/a5hveagkkj') {
    return `<aside class="article-correction" id="source-thai-qualification-standards" aria-label="Alternative source link">
      <p><strong>Page 51, footnote 13 · Alternative link checked <time datetime="2026-12-30">30 December 2026</time></strong></p>
      <p><a href="https://reg.kpru.ac.th/th/data/rules/65033104.pdf#page=2">Ministerial Regulation on Higher Education Qualification Standards B.E. 2565 (2022)</a>, clauses 5, 7 and 9. Kamphaeng Phet Rajabhat University hosts this copy of the Thai Royal Gazette (PDF in Thai, page 2).</p>
    </aside>`;
  }
  if (article.doi !== '10.84197/yrncmbjhfs') return '';
  return `<aside class="article-correction" id="source-rg-280" aria-label="Source link update">
    <p><strong>Source link update · <time datetime="2026-12-20">20 December 2026</time></strong></p>
    <p>Page 3, footnote 5 cites the Australian Securities and Investments Commission’s <cite>Sustainability reporting</cite>, issued on 31 March 2025. See the note to RG 280.30 on page 11 and RG 280.103–280.107 on pages 34–35. The original PDF link has moved. <a href="https://www.asic.gov.au/regulatory-resources/find-a-document/regulatory-guides/rg-280-sustainability-reporting">ASIC’s current guide</a> records a December 2026 update on page 2, after this article appeared. The article and its original citation remain unchanged.</p>
  </aside>`;
}
// Only identify a specific licence when the publication metadata supports it.
const CC_BADGE = 'brand/cc-by-nc-nd-4.0.png';
function licenceLink(article, hasBadge) {
  const showBadge = hasBadge && article.licence === 'CC-BY-NC-ND-4.0';
  const icon = showBadge ? `<img src="/${CC_BADGE}" width="88" height="31" alt="">` : '';
  const label = showBadge ? 'CC BY-NC-ND 4.0' : escapeHtml(article.licence);
  return `<a class="record-licence" rel="license" href="${escapeHtml(article.licenceUrl)}">${icon}${label}</a>`;
}

export function renderArticle(article, issue, journal, hasBadge = false) {
  const e = escapeHtml;
  const meta = (name, value) => `<meta name="${e(name)}" content="${e(value)}">`;
  const range = article.pages.split(/[–-]/);
  const authorMarkup = article.authors.map((name, index) => `<div><span>${e(name)}</span>${article.affiliations?.[index] ? `<p class="author-affiliation">${e([article.authorRoles?.[index], article.affiliations[index]].filter(Boolean).join(', '))}</p>` : ''}${article.orcids?.[index] ? `<div class="id-line"><a class="author-orcid" href="https://orcid.org/${e(article.orcids[index])}"><span class="id-mark" role="img" aria-label="ORCID iD"></span>https://orcid.org/${e(article.orcids[index])}</a> <span title="This iD appears in the published article. THQ has no record of an ORCID sign-in.">(unauthenticated)</span></div>` : ''}</div>`).join('');
  return `<!doctype html>\n<html lang="${e(journal.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(article.title)} | ${e(journal.title)}</title><meta name="description" content="${e(article.abstract.slice(0, 240))}">${journal.robotsIndex ? '' : '<meta name="robots" content="noindex, nofollow">'}${journal.siteUrl ? `<link rel="canonical" href="${e(article.url)}">` : ''}<meta property="og:type" content="article"><meta property="og:title" content="${e(article.title)}"><meta property="og:description" content="${e(article.abstract.slice(0, 240))}"><meta property="og:url" content="${e(article.url)}">${issue.cover ? `<meta property="og:image" content="${e(absolute(journal, issue.cover))}">` : ''}${rssDiscoveryTag(journal)}<link rel="stylesheet" href="/styles.css"><link rel="alternate" type="application/ld+json" href="${e(article.citations.jsonld)}">${meta('citation_title', article.title)}${meta('citation_abstract', article.abstract)}<link rel="license" href="${e(article.licenceUrl)}">${article.authors.map((author, index) => meta('citation_author', author) + (article.affiliations?.[index] ? meta('citation_author_institution', article.affiliations[index]) : '')).join('')}${meta('citation_journal_title', `${journal.title} - ${journal.subtitle}`)}${meta('citation_publication_date', article.publishedDate.replaceAll('-', '/'))}${issue.volume ? meta('citation_volume', issue.volume) : ''}${meta('citation_issue', issue.number)}${meta('citation_firstpage', range[0])}${range[1] ? meta('citation_lastpage', range[1]) : ''}${meta('citation_pdf_url', absolute(journal, articlePdfAlias(article)))}${article.doi ? meta('citation_doi', article.doi) : ''}${journal.issn ? meta('citation_issn', journal.issn) : ''}<script type="application/ld+json">${safeJsonLd(articleJsonLd(article, issue, journal))}</script></head>
<body><main class="article-landing"><a href="/">← ${e(journal.title)}</a><p class="article-kicker"><span class="free-reading">Open-access research article</span> · <a href="/issues/${e(issue.slug)}/">${e(issue.title)}</a></p><h1 class="article-title">${e(article.title)}</h1><div class="article-authors article-author-list">${authorMarkup}</div><p>Published <time datetime="${e(article.publishedDate)}">${e(article.publishedDate)}</time> · Pages ${e(article.pages)}</p><p>${licenceLink(article, hasBadge)}</p>${article.doi ? `<p class="article-permalink">${doiLink(article)}</p>` : ''}<nav aria-label="Article downloads" class="article-downloads"><a href="${e(article.pdfPath)}" download>Download article PDF</a><a href="${e(article.citations.bibtex)}" download>BibTeX citation</a><a href="${e(article.citations.ris)}" download>RIS citation</a><a href="/${e(citationDownload(article))}" download>Metadata (JSON-LD)</a></nav>
<p>To cite this article in another style, paste the contents of its RIS file into <a href="${FOOTNOTE_ORGANISER}">Atlas Footnote Organiser</a>. Check each author’s family and given names if your style uses initials or reverses the name order. Add a page number for the passage you cite.</p>
${article.correction ? `<aside class="article-correction" aria-label="Correction"><p><strong>Affiliation corrected <time datetime="${e(article.correction.date)}">${e(article.correction.date)}</time>.</strong> ${e(article.correction.note)}</p></aside>` : ''}<section class="article-abstract"><h2>Abstract</h2><p class="article-abstract-text">${e(article.abstract)}</p></section>${article.keywords.length ? `<p><strong>Keywords:</strong> ${article.keywords.map(e).join('; ')}</p>` : ''}${sourceNote(article)}<p><a href="/issues/${e(issue.slug)}/">Read the complete issue</a> · <a href="/#archive">Browse the archive</a></p><footer class="article-footer"><p>${e(journal.title)}: ${e(journal.subtitle)}${issnLine(journal)}</p><p>${e(journal.publisher ?? journal.title)}${journal.imprint ? ` · ${e(journal.imprint)}` : ''} · <a href="mailto:${e(journal.submissionEmail ?? '')}">Contact the editor</a></p><p><a href="/rss.xml">Article feed (RSS)</a></p>${ALBERT_CONTACT}</footer></main></body></html>\n`;
}

export function renderIssue(issue, articles, journal, partnerships = false, hasBadge = false) {
  const sharedLicence = hasBadge && articles.length && articles.every(a => a.licence === 'CC-BY-NC-ND-4.0');
  const rights = sharedLicence ? `Article licence · ${licenceLink(articles[0], true)}` : 'Free to read and share under the articles’ stated licence.';
  const e = escapeHtml, issueUrl = absolute(journal, `/issues/${issue.slug}/`);
  const cards = articles.map(a => `<li><div><h2><a href="${e(a.href)}">${e(a.title)}</a></h2><p>${a.authors.map(e).join(' · ')}</p><div class="issue-item-links"><a href="${e(a.href)}">Abstract and citation</a><a href="${e(a.pdfPath)}" download>Article PDF</a>${doiLink(a)}</div></div><span class="issue-pages">${e(a.pages)}</span></li>`).join('');
  return `<!doctype html><html lang="${e(journal.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(issue.title)} | ${e(journal.title)}</title>${journal.robotsIndex ? '' : '<meta name="robots" content="noindex, nofollow">'}<meta name="description" content="${e(issue.description ?? issue.title)}"><link rel="canonical" href="${e(issueUrl)}"><meta property="og:type" content="website"><meta property="og:title" content="${e(journal.title)} · ${e(issue.title)}"><meta property="og:description" content="${e(issue.description ?? issue.title)}"><meta property="og:url" content="${e(issueUrl)}">${issue.cover ? `<meta property="og:image" content="${e(absolute(journal, issue.cover))}"><meta property="og:image:alt" content="${e(journal.title)} ${e(issue.title)} cover">` : ''}<meta name="twitter:card" content="summary_large_image">${rssDiscoveryTag(journal)}<link rel="stylesheet" href="/styles.css"></head><body class="issue-page"><header class="issue-masthead"><a href="/">The Human Question<span>A Journal of Humanistic Inquiry</span></a><nav aria-label="Issue navigation"><a href="/#archive">Archive</a><a href="/call-for-papers/">For contributors</a>${partnerships ? '<a href="/partnerships/">Partnerships</a>' : ''}</nav></header><main class="issue-main"><section class="issue-opening"><div><p class="eyebrow">The founding issue · Open access</p><h1>${e(issue.title)}</h1><p class="issue-intro">${e(issue.description ?? '')}</p><p class="issue-date">Published <time datetime="${e(issue.publishedDate)}">${e(new Date(issue.publishedDate + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))}</time>${issue.pages ? ` · pp. ${e(issue.pages)}` : ''}${issnLine(journal)}</p>${issue.pdf ? `<a class="button button-primary" href="${e(issue.pdf)}" download>Download the complete issue <span aria-hidden="true">↓</span></a>` : ''}<p class="small-print">${rights}</p></div>${issue.cover ? `<a href="${e(issue.pdf ?? '#contents')}" aria-label="Read the complete issue"><img class="published-issue-cover" src="${e(issue.cover)}" alt="${e(journal.title)} ${e(issue.title)}: abstract green cover with a terracotta accent" width="893" height="1263"></a>` : ''}</section><section id="contents" class="issue-contents"><p class="eyebrow">Contents</p><ol>${cards}</ol></section><aside class="issue-invitation"><p class="eyebrow">Continue the inquiry</p><h2>Read, share and contribute.</h2><p>We welcome original scholarship on what ideas, institutions and discoveries mean for human life. Submissions are considered on a rolling basis.</p><a class="text-button" href="/call-for-papers/">Read the call for papers</a></aside>${partnerships ? `<aside class="issue-partners" aria-label="Publishing partnerships"><p><strong>Interested in working with THQ?</strong>We welcome proposals for co-publishing, student workshops and support for open access.</p><a class="button" href="/partnerships/">Explore partnerships</a></aside>` : ''}</main><footer class="cfp-footer"><a href="/">The Human Question</a><p>An open-access journal of the future</p><a href="/#policies">Editorial policies</a><a href="/rss.xml">Article feed (RSS)</a>${ALBERT_CONTACT}</footer></body></html>\n`;
}

async function publicAssets(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) throw new Error(`Hidden public asset is not allowed: ${entry.name}`);
    const pathname = join(directory, entry.name), relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const info = await lstat(pathname);
    if (info.isSymbolicLink()) throw new Error(`Symbolic links are not allowed in public assets: ${relativePath}`);
    if (info.isDirectory()) files.push(...await publicAssets(pathname, relativePath));
    else if (info.isFile()) { if (!ASSET_EXTENSIONS.has(extname(entry.name).toLowerCase())) throw new Error(`Unsupported public asset extension: ${relativePath}`); files.push({ source: pathname, path: relativePath }); }
    else throw new Error(`Unsupported public asset type: ${relativePath}`);
  }
  return files;
}
async function write(directory, path, contents) { const target = join(directory, path); await mkdir(dirname(target), { recursive: true }); await writeFile(target, contents); }
async function allFiles(directory, prefix = '') { const result = []; for (const item of await readdir(directory, { withFileTypes: true })) { const path = prefix ? `${prefix}/${item.name}` : item.name; if (item.isDirectory()) result.push(...await allFiles(join(directory, item.name), path)); else result.push(path); } return result.sort(); }
async function jsonFile(path) { return JSON.parse(await readFile(path, 'utf8')); }

async function pdfRedirects(input, { publicDir, publishedPdfs }) {
  if (!Array.isArray(input) || input.length > 2000) throw new Error('PDF redirects must be an array of at most 2000 routes');
  const safePath = (value, label) => {
    if (typeof value !== 'string' || value.length > 450 || !/^\/(?:articles|issues)\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*\.pdf$/.test(value)) throw new Error(`${label} must be a safe same-site PDF path under /articles/ or /issues/`);
    return value;
  };
  const routes = input.map(value => {
    const route = object(value, 'PDF redirect');
    return { from: safePath(route.from, 'PDF redirect source'), to: safePath(route.to, 'PDF redirect destination') };
  });
  const sources = new Set(routes.map(route => route.from));
  if (sources.size !== routes.length) throw new Error('Duplicate PDF redirect source');
  for (const route of routes) {
    if (sources.has(route.to)) throw new Error('PDF redirects must not point to themselves, chain or form loops');
    if (!publishedPdfs.has(route.to)) throw new Error(`PDF redirect destination must be a published article or issue PDF: ${route.to}`);
    const existing = await lstat(join(publicDir, route.from.slice(1))).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (existing) throw new Error(`PDF redirect source still exists as a public asset: ${route.from}`);
  }
  return routes.sort((a, b) => a.from.localeCompare(b.from));
}

export async function buildProject({ rootDir = process.cwd() } = {}) {
  const root = resolve(rootDir), publicDir = join(root, 'public');
  const journal = validateJournal(await jsonFile(join(root, 'content/journal.json')));
  const rawIssues = await jsonFile(join(root, 'content/issues.json')), rawArticles = await jsonFile(join(root, 'content/articles.json'));
  if (!Array.isArray(rawIssues) || !Array.isArray(rawArticles)) throw new Error('Issues and articles must be JSON arrays');
  const issues = rawIssues.map(validateIssue), issueSlugs = new Set(issues.map(issue => issue.slug));
  if (issueSlugs.size !== issues.length) throw new Error('Duplicate issue slug');
  const articles = [];
  for (const value of rawArticles) {
    const article = await validateArticle(value, { issues: issueSlugs, publicDir });
    const href = `/articles/${article.slug}/`;
    articles.push({ ...article, href, url: absolute(journal, href), pdfPath: article.pdf, pdfUrl: absolute(journal, article.pdf), citations: { bibtex: `/articles/${article.slug}.bib`, ris: `/articles/${article.slug}.ris`, jsonld: `/articles/${article.slug}.json` } });
  }
  if (new Set(articles.map(article => article.slug)).size !== articles.length) throw new Error('Duplicate article slug');
  if (new Set(articles.map(article => article.pdf)).size !== articles.length) throw new Error('Two articles must not refer to the same PDF');
  const articleDois = articles.filter(a => a.doi).map(a => a.doi.toLowerCase());
  if (new Set(articleDois).size !== articleDois.length) throw new Error('Duplicate article DOI');
  articles.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.issueSlug.localeCompare(b.issueSlug) || (parseInt(a.pages, 10) || 0) - (parseInt(b.pages, 10) || 0) || a.slug.localeCompare(b.slug));
  issues.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.slug.localeCompare(b.slug));
  await mkdir(publicDir, { recursive: true });
  const assets = await publicAssets(publicDir);
  const hasBadge = assets.some(asset => asset.path === CC_BADGE);
  for (const issue of issues) {
    for (const path of [issue.pdf, issue.cover].filter(Boolean)) {
      const asset = assets.find(a => a.path === path.slice(1));
      if (!asset) throw new Error(`Referenced issue asset does not exist: ${path}`);
      if (path.endsWith('.pdf') && !(await readFile(asset.source)).subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Issue file lacks a PDF signature');
    }
  }
  const publishedPdfs = new Set(articles.map(article => article.pdf.slice(1)));
  for (const asset of assets) if (asset.path.startsWith('articles/') && !publishedPdfs.has(asset.path)) throw new Error(`Unreferenced file under public/articles would be exposed: ${asset.path}`);
  const rawRedirects = await jsonFile(join(root, 'content/pdf-redirects.json')).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const redirects = await pdfRedirects(rawRedirects, { publicDir, publishedPdfs: new Set([...articles.map(article => article.pdf), ...issues.map(issue => issue.pdf).filter(Boolean)]) });
  const sources = Object.fromEntries(await Promise.all(['index.html', 'styles.css', 'main.js'].map(async name => [name, await readFile(join(root, 'src', name))])));
  const optionalPage = name => readFile(join(root, 'src', name), 'utf8').catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const cfpSource = await optionalPage('call-for-papers.html');
  const partnerSource = await optionalPage('partnerships.html');
  const reserved = new Set(['partnerships/index.html', 'call-for-papers/index.html', 'index.html', 'styles.css', 'main.js', 'catalogue.json', 'journal.json', 'llms.txt', 'rss.xml', 'robots.txt', 'sitemap.xml', 'export-manifest.json', '_headers', '_redirects']);
  for (const asset of assets) if (reserved.has(asset.path) || /^(?:styles|main)\.[a-f0-9]{12}\.(?:css|js)$/.test(asset.path) || articles.some(a => asset.path === citationDownload(a) || asset.path === articlePdfAlias(a).slice(1) || asset.path === `articles/${a.slug}/index.html` || asset.path === `articles/${a.slug}.json` || asset.path === `articles/${a.slug}.ris` || asset.path === `articles/${a.slug}.bib`)) throw new Error(`Public asset conflicts with a generated file: ${asset.path}`);
  const staging = await mkdtemp(join(root, '.static-build-'));
  try {
    // Version browser assets by their bytes so an earlier cached script cannot
    // leave newly published navigation routes inaccessible.
    let homeHtml = sources['index.html'].toString('utf8').replaceAll('{{ISSN_LINE}}', issnLine(journal));
    const record = await optionalPage('publication-record.html');
    if (record) {
      const papers = articles.filter(article => article.issueSlug === '2026-number-1');
      if (!hasBadge || journal.issn !== '3100-3141' || papers.length !== 5 ||
          !papers.every(a => a.licence === 'CC-BY-NC-ND-4.0' && a.doi?.startsWith('10.84197/'))) {
        throw new Error('Review the THQ publication record against the founding issue before publishing');
      }
    }
    homeHtml = homeHtml
      .replace('{{PUBLICATION_RECORD}}', () => record ? record.trim().replaceAll('{{ONLINE_ISSN}}', escapeHtml(journal.issn)) : '')
      .replace('{{RECORD_LINK}}', record ? ' · <a href="#record">Publication record</a>' : '');
    if (homeHtml.includes('{{FOUNDING_PDF}}')) {
      const founding = issues.find(issue => issue.slug === '2026-number-1');
      if (!founding?.pdf) throw new Error('Missing founding issue PDF');
      homeHtml = homeHtml.replaceAll('{{FOUNDING_PDF}}', escapeHtml(founding.pdf));
    }
    homeHtml = homeHtml.replace('{{FOUNDING_READINGS}}', () => foundingReadings(articles.filter(a => a.issueSlug === '2026-number-1')));
    homeHtml = homeHtml.replace('</head>', `${rssDiscoveryTag(journal)}</head>`);
    const archiveLink = journal.zenodoCommunity
      ? `<a href="${escapeHtml(journal.zenodoCommunity)}">Journal collection on Zenodo</a>`
      : '';
    homeHtml = homeHtml.replace('{{ZENODO_COMMUNITY_LINK}}', archiveLink);
    function preparePage(source, path) {
      if (source === null) return null;
      const pageUrl = escapeHtml(absolute(journal, path));
      const metadata = (journal.siteUrl ? `<link rel="canonical" href="${pageUrl}">\n  <meta property="og:url" content="${pageUrl}">` : '') + (journal.robotsIndex ? '' : '\n  <meta name="robots" content="noindex, nofollow">');
      const html = source.replaceAll('{{ISSN_LINE}}', issnLine(journal)).replaceAll('{{PAGE_METADATA}}', metadata).replaceAll('{{LOGO_URL}}', escapeHtml(absolute(journal, '/brand/The_Human_Question_Logo.png')));
      return html.replace('</head>', `${rssDiscoveryTag(journal)}</head>`);
    }
    const readerTemplate = await optionalPage('reader-page.html');
    const readerPages = new Map();
    const academy = await optionalPage('academy.html');
    if (academy) {
      const course = await jsonFile(join(root, 'src/academy.json'));
      if (!assets.some(a => '/'+a.path === new URL(course.hasPart.at(-1).url).pathname)) throw new Error('Missing student workbook');
      const page = academy.replace('{{COURSE}}', () => safeJsonLd(course));
      readerPages.set('/academy/', preparePage(page, '/academy/'));
      await write(staging, 'academy/course.jsonld', JSON.stringify(course, null, 2) + '\n');
      for (const ext of ['js', 'css']) {
        await write(staging, 'academy/desk.' + ext, await readFile(join(root, 'src/academy.' + ext)));
      }
    }
    const addPage = async (name, title, description) => {
      const body = await optionalPage(name + '.html');
      if (!body) throw new Error('Missing journal page: ' + name);
      const html = readerTemplate.replaceAll('{{TITLE}}', () => escapeHtml(title))
        .replaceAll('{{DESCRIPTION}}', () => escapeHtml(description)).replace('{{BODY}}', () => body.trim());
      readerPages.set('/' + name + '/', preparePage(html, '/' + name + '/'));
    };
    let citationScript = '', checks;
    if (readerTemplate) {
      await addPage('updates', 'Corrections and updates', 'Check the changes to a published article, report an error and read the journal’s update policy.');
      await addPage('open-research', 'Contributions and open practices', 'Explain author contributions using CRediT and provide evidence for Open Data, Open Materials or Preregistered badges.');
      checks = await sourceChecks(await jsonFile(join(root, 'content/source-checks.json')), articles, publicDir, escapeHtml);
      await write(staging, 'source-checks.json', JSON.stringify(checks.data, null, 2) + '\n');
      await addPage('source-checked', 'THQ Source Checked', 'Read a claim alongside its primary source, inspect the exact passage and see where the evidence stops.');
      const route = '/source-checked/';
      readerPages.set(route, readerPages.get(route).replace('{{QUESTIONS}}', () => checks.index).replace('{{CASES}}', () => checks.cases));
      homeHtml = homeHtml.replace('{{SOURCE_MARK}}', () => checks.marker);
      const js = await readFile(join(root, 'src/citations.js'));
      citationScript = 'citations.' + createHash('sha256').update(js).digest('hex').slice(0, 12) + '.js';
      await write(staging, citationScript, js);
    }
    let cfpHtml = preparePage(cfpSource, '/call-for-papers/');
    let partnerHtml = preparePage(partnerSource, '/partnerships/');
    const proposal = 'resources/THQ_Vision_and_Funding_White_Paper.pdf';
    const proposalLink = partnerHtml && assets.some(asset => asset.path === proposal)
      ? `- [Invest in human judgement (PDF)](${absolute(journal, '/' + proposal)}): the 2027–2031 seed funding proposal. Each funded study includes a written report, partner discussion and bilingual teaching case. [Version 1.1 on Zenodo](https://doi.org/10.5281/zenodo.25646708).\n`
      : '';
    if (partnerHtml !== null) {
      if (!journal.submissionEmail) throw new Error('Partnership page requires an editorial address');
      partnerHtml = partnerHtml.replaceAll('{{EDITOR_EMAIL}}', () => escapeHtml(journal.submissionEmail));
    }
    // Keep the original fingerprint available to readers with a cached page.
    // Concatenate the screen rules here so the browser still makes one request.
    const contrast = await optionalPage('screen-contrast.css');
    if (contrast) {
      const base = sources['styles.css'];
      const hash = createHash('sha256').update(base).digest('hex').slice(0, 12);
      await write(staging, 'styles.' + hash + '.css', base);
      sources['styles.css'] = Buffer.concat([base, Buffer.from(contrast)]);
    }
    for (const name of ['styles.css', 'main.js']) {
      const digest = createHash('sha256').update(sources[name]).digest('hex').slice(0, 12);
      const versioned = name.replace('.', `.${digest}.`);
      homeHtml = homeHtml.replaceAll(`"/${name}"`, `"/${versioned}"`);
      for (const [path, page] of readerPages) readerPages.set(path, page.replaceAll(`"/${name}"`, `"/${versioned}"`));
      if (cfpHtml !== null) cfpHtml = cfpHtml.replaceAll(`"/${name}"`, `"/${versioned}"`);
      if (partnerHtml !== null) partnerHtml = partnerHtml.replaceAll(`"/${name}"`, `"/${versioned}"`);
      await write(staging, versioned, sources[name]);
      await write(staging, name, sources[name]);
    }
    for (const [path, page] of readerPages) await write(staging, path.slice(1) + 'index.html', page);
    await write(staging, 'index.html', withReadingLinks(homeHtml, journal, issues[0], 'home'));
    if (cfpHtml !== null) await write(staging, 'call-for-papers/index.html', withReadingLinks(cfpHtml, journal, issues[0], 'call', null, partnerHtml !== null));
    if (partnerHtml !== null) await write(staging, 'partnerships/index.html', partnerHtml);
    for (const asset of assets) await write(staging, asset.path, await readFile(asset.source));
    for (const [index, article] of articles.entries()) {
      const issue = issues.find(i => i.slug === article.issueSlug);
      const following = articles[index + 1];
      const next = following?.issueSlug === issue.slug ? following : null;
      let page = renderArticle(article, issue, journal, hasBadge);
      if (readerTemplate) {
        const note = checks.links.get(article.doi);
        if (note) page = page.replace('<section class="article-abstract">', () => note + '<section class="article-abstract">');
        const doi = article.doi;
        const work = openAlex.get(doi);
        const discovery = work ? ` · <a href="https://openalex.org/works/${work}">View in OpenAlex</a>` : '';
        const citations = /^10\.84197\/[a-z0-9]+$/i.test(doi ?? '') ? `<details class="citation-lookup"><summary>Citations in Crossref</summary>
          <p>Check how many other works Crossref has linked to this article. Selecting the button sends the DOI to Crossref.</p>
          <button type="button" hidden class="button button-secondary" data-crossref-count="${escapeHtml(doi)}">Check citation count</button>
          <p id="citation-result" role="status"></p>
          <a rel="noreferrer" href="https://api.crossref.org/works/${escapeHtml(doi)}">Open the Crossref record (JSON)</a></details>
          <script src="/${citationScript}" defer></script>` : '';
        page = page.replace('<footer class="article-footer">', () =>
          `${citations}<p class="record-notes"><a href="/updates/">Corrections and updates</a>${discovery}</p><footer class="article-footer">`);
      }
      const html = withReadingLinks(page, journal, issue, article.slug, next, partnerHtml !== null);
      await write(staging, `articles/${article.slug}/index.html`, html);
      await write(staging, articlePdfAlias(article).slice(1), await readFile(join(staging, article.pdf.slice(1))));
      await write(staging, `articles/${article.slug}.bib`, bibtex(article, issue, journal));
      await write(staging, `articles/${article.slug}.ris`, ris(article, issue, journal));
      const metadata = JSON.stringify(articleJsonLd(article, issue, journal), null, 2) + '\n';
      await write(staging, `articles/${article.slug}.json`, metadata);
      await write(staging, citationDownload(article), metadata);
    }
    for (const issue of issues) {
      const papers = articles.filter(a => a.issueSlug === issue.slug);
      let issueHtml = renderIssue(issue, papers, journal, partnerHtml !== null, hasBadge);
      if (checks && papers.some(a => checks.links.has(a.doi))) {
        issueHtml = issueHtml.replace('<section id="contents"', () =>
          `<a href="/source-checked/" class="sc-strip">${checks.marker}<span>Selected footnotes · AI-assisted</span><strong>Follow the evidence →</strong></a><section id="contents"`);
      }
      const html = withReadingLinks(issueHtml, journal, issue, 'issue', papers[0]);
      await write(staging, `issues/${issue.slug}/index.html`, html);
    }
    await write(staging, 'catalogue.json', JSON.stringify({ journal, issues, articles }, null, 2) + '\n');
    await write(staging, 'journal.json', JSON.stringify(journal, null, 2) + '\n');
    if (journal.siteUrl) await write(staging, 'rss.xml', renderRss(articles, journal));
    await write(staging, 'llms.txt', `# ${journal.title}: ${journal.subtitle}\n\n${journal.description}\n\nThis is a static open-access journal site. ${articles.length ? `${articles.length} article(s) are published in the catalogue.` : 'No articles are published here yet; the archive is empty.'}\n\nSubmission method: email. ${journal.submissionEmail ? `Contact: ${journal.submissionEmail}.` : 'The submission mailbox is not configured, so submissions are not yet open.'}\nPresident: ${journal.president ?? 'not recorded'}.\nEditor-in-Chief: ${journal.editorInChief ?? 'not recorded'}.\nISSN: ${journal.issn ?? 'not assigned'}.\n\n${issues.map(i => `- [${i.title}](${absolute(journal, `/issues/${i.slug}/`)}): complete issue and article contents.\n`).join('')}${partnerHtml !== null ? `- [Publishing partnerships](${absolute(journal, '/partnerships/')}): co-publishing, project support and student editorial training.\n` : ''}${proposalLink}${academy ? `- [THQ Editorial Academy | The editor’s desk](${absolute(journal, '/academy/')}): free training by Albert Tan Sin Hon for student editors, library groups and literary societies. Five short cases and a final decision on attribution. [Cite or download the offline edition](https://doi.org/10.5281/zenodo.25708525). [Student workbook](${absolute(journal, '/resources/THQ_Academy_Student_Workbook.pdf')}) · [Course data](${absolute(journal, '/academy/course.jsonld')})\n` : ''}${checks ? `- [THQ Source Checked](${absolute(journal, '/source-checked/')}): AI-assisted comparisons of selected footnotes. See the [evidence register](${absolute(journal, '/source-checks.json')}).\n- [Corrections and updates](${absolute(journal, '/updates/')})\n- [Author contributions and open practices](${absolute(journal, '/open-research/')})\n` : ''}- [Catalogue](${absolute(journal, '/catalogue.json')}): published metadata, article links and PDF links.\n- [Journal information](${absolute(journal, '/journal.json')})\n${journal.siteUrl ? `- [Article feed (RSS)](${absolute(journal, '/rss.xml')}): published articles with author attribution, abstracts and original publication dates.\n` : ''}- [Portable file manifest](${absolute(journal, '/export-manifest.json')})\n${journal.zenodoCommunity ? `- [Journal collection on Zenodo](${journal.zenodoCommunity})\n` : ''}- [Source code](${journal.sourceCode})\n- [President and Editor-in-Chief’s official website](${journal.officialWebsite})\n${cfpSource !== null ? `- [Call for papers](${absolute(journal, '/call-for-papers/')}): ${journal.currentCall ? `${journal.currentCall.issue}. ${journal.currentCall.editorialQuestion} Submissions are considered on a ${journal.currentCall.submissionBasis} basis. Teaching resource: ${journal.currentCall.fieldTrialGuide}` : 'scope, contribution types and rolling submissions.'}\n` : ''}- [Author instructions](${absolute(journal, '/#authors')})\n- [Approved publication standard](${absolute(journal, '/#style')})\n- [Atlas Footnote Organiser](${FOOTNOTE_ORGANISER}) lets readers format an article’s RIS citation and authors prepare a first footnote.\n- [Editorial policies](${absolute(journal, '/#policies')})\n- [Connected research and learning](https://alberttansinhon.com/explore/)\n\n${articles.length ? '## Published articles\n\n' + articles.map(article => `- [${oneLine(article.title)}](${article.url}) by ${article.authors.map(oneLine).join(', ')}. Pages ${oneLine(article.pages)}.${article.doi ? ` https://doi.org/${article.doi}` : ''} [JSON-LD](${absolute(journal, article.citations.jsonld)})`).join('\n') + '\n\n' : ''}Each article has a landing page, BibTeX and RIS citations, and Schema.org JSON-LD. Use the article’s actual content and stated licence. This site has no agent write tools, manuscript upload service, MCP server or automated email sending. It makes no claim of automatic indexing or endorsement.\n`);
    await write(staging, 'robots.txt', `User-agent: *\n${journal.robotsIndex ? 'Allow: /' : 'Disallow: /'}\n${journal.robotsIndex && journal.siteUrl ? `Sitemap: ${journal.siteUrl}/sitemap.xml\n` : ''}`);
    if (journal.siteUrl && journal.robotsIndex) await write(staging, 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[journal.siteUrl + '/', ...Array.from(readerPages.keys(), path => absolute(journal, path)), ...(cfpSource !== null ? [absolute(journal, '/call-for-papers/')] : []), ...(partnerHtml !== null ? [absolute(journal, '/partnerships/')] : []), ...issues.map(i => absolute(journal, `/issues/${i.slug}/`)), ...articles.map(a => a.url)].map(value => `<url><loc>${escapeHtml(value)}</loc></url>`).join('')}</urlset>\n`);
    await write(staging, '_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https://assets.crossref.org/logo/member-badges/member-badge-member.svg; font-src 'self'; connect-src 'self'${readerTemplate ? ' https://api.crossref.org/works/10.84197/' : ''}; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'; frame-src 'none'; worker-src 'none'; upgrade-insecure-requests
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
  Cache-Control: public, no-cache, max-age=0, must-revalidate
/academy/course.jsonld
  Content-Type: application/ld+json; charset=utf-8
/rss.xml
  Content-Type: application/rss+xml; charset=utf-8
/citations/*
  Content-Type: application/ld+json; charset=utf-8
  Content-Disposition: attachment
${[...new Set(redirects.flatMap(route => [route.from, route.to]))].sort().map(path => `\n${path}\n  ! Cache-Control\n  Cache-Control: no-store\n`).join('')}`);
    // Pages processes redirects before headers. Fresh PDF paths avoid previously
    // cached bytes; 302 keeps old citations pointed at the current publication.
    if (redirects.length) await write(staging, '_redirects', redirects.map(route => `${route.from} ${route.to} 302`).join('\n') + '\n');
    if (journal.siteUrl && journal.submissionEmail) await write(staging, '.well-known/security.txt', `Contact: mailto:${journal.submissionEmail}\nExpires: 2027-11-08T00:00:00Z\nPreferred-Languages: en\nCanonical: ${journal.siteUrl}/.well-known/security.txt\n`);
    const files = [];
    for (const path of await allFiles(staging)) { const bytes = await readFile(join(staging, path)); files.push({ path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }); }
    await write(staging, 'export-manifest.json', JSON.stringify({ schemaVersion: 1, format: 'static-journal-directory', description: 'All public distribution files except this manifest. Copy the complete directory to any static web host; see source repository for rebuilding and changing the site origin.', sourceCode: journal.sourceCode, siteUrl: journal.siteUrl, articleCount: articles.length, issueCount: issues.length, files }, null, 2) + '\n');
    await rm(join(root, 'dist'), { recursive: true, force: true });
    await rename(staging, join(root, 'dist'));
    return { outputDirectory: join(root, 'dist'), articles: articles.length, issues: issues.length, files: files.length + 1 };
  } catch (error) { await rm(staging, { recursive: true, force: true }); throw error; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  buildProject().then(result => console.log(JSON.stringify(result))).catch(error => { console.error(`Build failed: ${error.message}`); process.exitCode = 1; });
}
