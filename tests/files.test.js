import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
const root=new URL('../app/',import.meta.url).pathname.replaceAll('%20',' ');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.relative(root,path.join(d,e.name))]);
const files=walk(root).filter(f=>!f.startsWith('.'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('R6 service worker caches every file except itself', () => {
  const list=[...read('sw.js').match(/FILES\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  assert.ok(list.includes('./'));
  assert.deepEqual(list.filter(f=>f!=='./').sort(), files.filter(f=>f!=='sw.js').sort());
});
test('manifest and Home Screen tags', () => {
  const m=JSON.parse(read('manifest.webmanifest')); assert.equal(m.display,'standalone');
  for(const i of m.icons) assert.ok(files.includes(i.src),i.src);
  const h=read('index.html'); assert.match(h,/apple-touch-icon/); assert.match(h,/viewport-fit=cover/); assert.match(h,/noindex/);
});
test('nothing personal and nothing external in the public files', () => {
  for(const f of files.filter(f=>/\.(js|html|css|webmanifest)$/.test(f))){
    assert.doesNotMatch(read(f),/[\w.+-]+@[\w-]+\.\w+|\/Users\//,f);
    if(f!=='js/app.js') assert.doesNotMatch(read(f),/(src|href)="https?:/,f);
  }
});
test('R6 service worker version matches the files, so phones pick up every update', async () => {
  const { stamp } = await import('../stamp.mjs');
  assert.equal(read('sw.js').match(/VERSION = '(.+?)'/)[1], stamp(), 'run: npm run stamp');
});
