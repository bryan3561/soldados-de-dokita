// Comprueba que los JSON de src/data se pueden leer y tienen la forma que esperan las páginas.
// Uso: node scripts/check-data.mjs   (termina con error si algo está mal)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
const errors = [];
const read = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { errors.push(`${path.relative(DATA, file)}: no es JSON válido (${e.message})`); return null; }
};
const dir = (name) => (fs.existsSync(path.join(DATA, name)) ? fs.readdirSync(path.join(DATA, name)).filter((f) => f.endsWith('.json')).map((f) => path.join(DATA, name, f)) : []);

for (const f of dir('classes')) {
  const c = read(f); if (!c) continue;
  const n = path.basename(f);
  if (c.slug !== n.replace('.json', '')) errors.push(`${n}: el slug no coincide con el nombre del archivo`);
  if (!Array.isArray(c.specs) || c.specs.length === 0) errors.push(`${n}: faltan las specs`);
  for (const ch of c.changes ?? []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ch.date ?? '')) errors.push(`${n}: cambio con fecha inválida "${ch.date}" (usa AAAA-MM-DD)`);
    if (!ch.title) errors.push(`${n}: cambio sin título (${ch.date})`);
    if (!Array.isArray(ch.items) || ch.items.length === 0) errors.push(`${n}: cambio sin puntos (${ch.date})`);
    if (!ch.sourceUrl) errors.push(`${n}: cambio sin fuente (${ch.date})`);
  }
}

const bosses = new Set();
for (const f of dir('raids')) {
  const r = read(f); if (!r) continue;
  for (const b of r.bosses ?? []) bosses.add(`${r.slug}/${b.slug}`);
}
for (const f of dir('bis')) read(f);

const v = read(path.join(DATA, 'videos.json'));
const seen = new Set();
for (const x of v?.videos ?? []) {
  if (!/^[\w-]{11}$/.test(x.id ?? '')) errors.push(`videos.json: id inválido "${x.id}"`);
  if (seen.has(x.id)) errors.push(`videos.json: video repetido ${x.id}`);
  seen.add(x.id);
  if (x.boss && !bosses.has(`${x.raid}/${x.boss}`)) errors.push(`videos.json: ${x.id} apunta a un jefe que no existe (${x.raid}/${x.boss})`);
}
for (const name of ['roster.json', 'addons.json', 'game.json', 'talents.json', 'professions.json']) {
  if (fs.existsSync(path.join(DATA, name))) read(path.join(DATA, name));
}

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Datos correctos.');
