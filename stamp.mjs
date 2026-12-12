// Writes a fingerprint of the app's files into sw.js. Run before every deploy: npm run stamp
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('./app/', import.meta.url));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
export function stamp() {
  const h = crypto.createHash('sha256');
  for (const f of walk(root).sort()) h.update(path.relative(root, f)).update(f.endsWith('sw.js') ? fs.readFileSync(f, 'utf8').replace(/VERSION = '.*?'/, '') : fs.readFileSync(f));
  return 't24-' + h.digest('hex').slice(0, 10);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = path.join(root, 'sw.js');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/VERSION = '.*?'/, `VERSION = '${stamp()}'`));
  console.log('Stamped', stamp());
}
