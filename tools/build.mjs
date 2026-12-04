// Regroupe les écrans de src/*.dc.html dans app/screens.js et vérifie leur JavaScript.
// Utilisation : node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
// Ordre historique des écrans (les nouveaux fichiers vont à la fin, par ordre alphabétique).
const ORDER = ['Main', 'Productivity', 'Objectifs', 'Habitudes', 'Developpement', 'Parametres', 'Sport', 'CheckIn', 'Planning', 'Classement'];

const names = fs.readdirSync(src).filter((f) => f.endsWith('.dc.html')).map((f) => f.slice(0, -8));
names.sort((a, b) => {
  const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
  if (ia < 0 && ib < 0) return a.localeCompare(b);
  if (ia < 0) return 1;
  if (ib < 0) return -1;
  return ia - ib;
});

let errors = 0;
const parts = [];
for (const name of names) {
  // Fins de ligne toujours en LF : même résultat sur Windows et sur GitHub (sinon la mise en ligne échoue).
  const html = fs.readFileSync(path.join(src, name + '.dc.html'), 'utf8').replace(/\r\n?/g, '\n');
  const m = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) { console.error('✗ ' + name + ' : pas de bloc <script type="text/x-dc">'); errors++; }
  else {
    try { new Function('DCLogic', m[1] + '\n;return Component;'); }
    catch (e) { console.error('✗ ' + name + ' : erreur de syntaxe → ' + e.message); errors++; }
  }
  parts.push(JSON.stringify(name) + ': ' + JSON.stringify(html));
}
if (errors) { console.error('\nBuild annulé : ' + errors + ' erreur(s). app/screens.js n\'a pas été modifié.'); process.exit(1); }

fs.writeFileSync(path.join(root, 'app', 'screens.js'), 'window.LIFEOS_SCREENS = {' + parts.join(', ') + '};\n');
console.log('✓ app/screens.js : ' + names.length + ' écrans (' + names.join(', ') + ')');
