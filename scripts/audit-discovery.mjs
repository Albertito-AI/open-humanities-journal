// Validate the actual public build before Cloudflare or CI can publish it.
// Google indexing guidance: https://developers.google.com/search/docs/crawling-indexing
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const decode = value => value.replace(/&#(x[\da-f]+|\d+);|&(amp|quot|apos|lt|gt);/gi, (all, code, name) => code ? String.fromCodePoint(code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)) : ({amp: '&', quot: '"', apos: "'", lt: '<', gt: '>'})[name.toLowerCase()]);
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([^\s=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(match => [match[1].toLowerCase(), decode(match[2] ?? match[3] ?? match[4])]));
}
function tags(html, name) { return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(match => attributes(match[0])); }
async function htmlFiles(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await htmlFiles(join(directory, entry.name), path + '/'));
    else if (path.endsWith('.html')) files.push(path);
  }
  return files;
}

export async function auditDiscovery(directory = resolve('dist')) {
  const catalogue = JSON.parse(await readFile(join(directory, 'catalogue.json'), 'utf8'));
  const { journal, articles } = catalogue;
  const fail = message => { throw new Error(`Discovery check: ${message}`); };
  if (!journal.robotsIndex) {
    if (journal.stage === 'published') fail('indexing is disabled for the published journal');
    return { status: 'preview', message: 'Preview indexing remains intentionally disabled.' };
  }
  if (!journal.siteUrl || journal.siteUrl !== journal.intendedDomain) fail('production origin differs from intended domain');
  const origin = new URL(journal.siteUrl).origin;
  const robots = await readFile(join(directory, 'robots.txt'), 'utf8');
  if (/^\s*Disallow:\s*\/\s*$/mi.test(robots)) fail('production robots.txt blocks the site');
  if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) fail('robots.txt does not advertise the canonical sitemap');
  const headers = await readFile(join(directory, '_headers'), 'utf8');
  if (/X-Robots-Tag:\s*[^\n]*(?:noindex|\bnone\b)/i.test(headers)) fail('public response headers prohibit indexing');
  const sitemap = await readFile(join(directory, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map(match => decode(match[1].trim()));
  const listed = new Set(locations);
  if (locations.length !== listed.size) fail('sitemap has duplicate URLs');
  const pages = new Map();
  for (const file of await htmlFiles(directory)) {
    const html = await readFile(join(directory, file), 'utf8');
    const expected = new URL('/' + file.replace(/index\.html$/, ''), origin).href;
    const canonical = tags(html, 'link').filter(tag => tag.rel?.toLowerCase().split(/\s+/).includes('canonical'));
    if (canonical.length !== 1 || canonical[0].href !== expected) fail(`${file} must have exactly one self-canonical (${expected})`);
    const metadata = tags(html, 'meta');
    if (metadata.some(tag => /^(robots|googlebot(?:-.*)?|bingbot)$/i.test(tag.name ?? '') && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(tag.content ?? ''))) fail(`${file} prohibits indexing`);
    if (!listed.has(expected)) fail(`${file} is missing from the sitemap`);
    pages.set(expected, { html, metadata });
  }
  for (const location of listed) if (!pages.has(location)) fail(`sitemap URL has no canonical public HTML page: ${location}`);
  for (const article of articles) {
    const page = pages.get(article.url);
    if (!page) fail(`article has no discoverable landing page: ${article.slug}`);
    const values = name => page.metadata.filter(tag => tag.name === name).map(tag => tag.content);
    if (values('citation_title')[0] !== article.title) fail(`article title metadata differs: ${article.slug}`);
    if (JSON.stringify(values('citation_author')) !== JSON.stringify(article.authors)) fail(`article author metadata differs: ${article.slug}`);
    if (values('citation_publication_date')[0] !== article.publishedDate.replaceAll('-', '/')) fail(`article publication date differs: ${article.slug}`);
    if (values('citation_abstract')[0] !== article.abstract) fail(`article abstract metadata differs: ${article.slug}`);
    if (!tags(page.html, 'link').some(tag => tag.rel === 'license' && tag.href === article.licenceUrl)) fail(`article licence differs: ${article.slug}`);
    const pdf = values('citation_pdf_url');
    if (pdf.length !== 1 || new URL('.', pdf[0]).href !== article.url) fail(`article PDF is outside its landing-page directory: ${article.slug}`);
    const pdfUrl = new URL(pdf[0]);
    if (pdfUrl.origin !== origin || pdfUrl.search || pdfUrl.hash) fail(`article PDF URL is not canonical: ${article.slug}`);
    const path = join(directory, decodeURIComponent(pdfUrl.pathname));
    if (!(await stat(path)).isFile() || !(await readFile(path)).subarray(0, 5).equals(Buffer.from('%PDF-'))) fail(`article PDF is missing or invalid: ${article.slug}`);
  }
  const rss = await readFile(join(directory, 'rss.xml'), 'utf8');
  if ((rss.match(/<item>/g) ?? []).length !== articles.length) fail('RSS does not cover every published article');
  return { status: 'passed', canonicalPages: pages.size, publishedArticles: articles.length, sitemapUrls: locations.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  auditDiscovery(process.argv[2] ? resolve(process.argv[2]) : undefined).then(result => console.log(JSON.stringify(result))).catch(error => { console.error(error.message); process.exitCode = 1; });
}
