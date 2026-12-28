import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
test('Course outline, public case files and offline workbook agree', async () => {
  const meta = JSON.parse(await read('src/academy.json'));
  const script = await read('src/academy.js');
  const page = await read('src/academy.html');
  const cases = JSON.parse(script.split('const cases=')[1].split(',refs=')[0]);
  assert.equal(cases.length,6);
  assert.equal(meta.hasPart.length,7);
  assert.equal(cases.reduce((n,c)=>n+c.duration,10),90);
  cases.forEach((c,i)=>{
    assert.equal(c.title,meta.hasPart[i].name);
    assert.ok(page.includes(c.title));
    assert.equal(meta.hasPart[i].timeRequired,'PT'+c.duration+'M');
    assert.equal(c.model.length,c.tasks.length);
    assert.ok(c.options[c.best]);
    c.model.forEach((m,j)=>assert.ok(m.trim().split(/\s+/u).length<=c.tasks[j][2]));
  });
  const path=new URL(meta.hasPart.at(-1).url).pathname;
  assert.ok(page.includes(path));
  assert.ok(script.includes(path));
  assert.equal(createHash('sha256').update(await readFile(new URL('../public'+path,import.meta.url))).digest('hex'),'3beb92483b027d23149e384e57a0a68c0255b14d6f407dbe397d321fe36786af');
  assert.doesNotMatch(page+script,/noindex|private pilot|tutor_guide|\bfetch\(|sendBeacon|XMLHttpRequest/i);
});
