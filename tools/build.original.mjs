// Régénère app/screens.js à partir des écrans de src/ et vérifie la syntaxe de chaque écran.
// Usage : node tools/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCREENS = ['Main', 'Productivity', 'Objectifs', 'Habitudes', 'Developpement', 'Parametres', 'Sport', 'CheckIn', 'Planning', 'Classement'];
const out = {};
let ok = true;
for (const n of SCREENS) {
  const html = readFileSync(join(root, 'src', n + '.dc.html'), 'utf8');
  out[n] = html;
  const m = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) { console.error('Pas de script x-dc dans', n); ok = false; continue; }
  try { new vm.Script('class DCLogic{}\n' + m[1], { filename: n + '.dc.html' }); }
  catch (e) { console.error('ERREUR DE SYNTAXE dans', n, ':', e.message); ok = false; }
}
try { new vm.Script(readFileSync(join(root, 'app', 'runtime.js'), 'utf8'), { filename: 'runtime.js' }); }
catch (e) { console.error('ERREUR DE SYNTAXE dans runtime.js :', e.message); ok = false; }
writeFileSync(join(root, 'app', 'screens.js'), 'window.LIFEOS_SCREENS = ' + JSON.stringify(out) + ';\n');
console.log(ok ? 'build-ok' : 'build avec erreurs');
process.exit(ok ? 0 : 1);
