import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = name => readFile(new URL('../src/' + name, import.meta.url), 'utf8');

test('journal and Academy home controls start with the words shown on screen', async () => {
  const page = await source('index.html');
  const academy = await source('academy.html');
  assert.match(page, /class="wordmark" href="#journal"><span class="monogram" aria-hidden="true">/);
  assert.ok(page.includes('The Human<br>Question<span class="visually-hidden"> home</span>'));
  assert.ok(academy.includes('aria-label="The Human Question Editorial Academy home"'));
  assert.ok(academy.includes('<span class="logo" aria-hidden="true">?</span>'));
});

test('the announcement is a landmark and archive titles follow a level-two result count', async () => {
  const home = await source('index.html');
  assert.match(home, /<aside [^>]*aria-label="Issue announcement"[^>]*>.*?href="\/call-for-papers\/".*?<\/aside>/);
  assert.match(home, /<h1 id="archive-title"[\s\S]*?id="archive-count"[^>]*role="heading" aria-level="2"[\s\S]*?id="archive-results"/);
  assert.match(await source('main.js'), /const heading = make\('h3'\)/);
});
