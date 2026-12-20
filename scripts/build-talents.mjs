// Convierte los datos de talentos exportados (inglés y español) en src/data/talents.json.
// Uso: node scripts/build-talents.mjs <export-en.json> <export-es.json>
// Cada archivo es un objeto { talents: ... } tal como lo entrega la calculadora de origen.
import fs from 'node:fs';

const [enFile, esFile] = process.argv.slice(2);
const load = (f) => {
  let v = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (Array.isArray(v) && v[0]?.text) v = v[0].text;      // envoltorio de la herramienta
  while (typeof v === 'string') {                          // puede venir como cadena JSON, con texto extra detrás
    const t = v.trim();
    if (t.startsWith('"')) v = JSON.parse(t.slice(0, t.lastIndexOf('"') + 1));
    else v = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  }
  return v;
};
const en = load(enFile);
const es = load(esFile);

// clase -> árboles en el orden del juego: [id del árbol, nombre de la spec en inglés]
const CLASSES = {
  guerrero: [[161, 'Arms'], [164, 'Fury'], [163, 'Protection']],
  paladin: [[382, 'Holy'], [383, 'Protection'], [381, 'Retribution']],
  cazador: [[361, 'Beast Mastery'], [363, 'Marksmanship'], [362, 'Survival']],
  picaro: [[182, 'Assassination'], [181, 'Combat'], [183, 'Subtlety']],
  sacerdote: [[201, 'Discipline'], [202, 'Holy'], [203, 'Shadow']],
  chaman: [[261, 'Elemental'], [263, 'Enhancement'], [262, 'Restoration']],
  mago: [[81, 'Arcane'], [41, 'Fire'], [61, 'Frost']],
  brujo: [[302, 'Affliction'], [303, 'Demonology'], [301, 'Destruction']],
  druida: [[283, 'Balance'], [281, 'Feral'], [282, 'Restoration']],
};

// Quita marcas internas del texto y deja los nombres de talentos en inglés dentro del texto en español.
const clean = (t) => String(t ?? '').replace(/<!--.*?-->/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const pairs = [];
for (const tree of Object.values(en.talents)) for (const t of Object.values(tree)) {
  const esName = es.talents[t.id]?.n;
  if (esName && esName !== t.name && esName.includes(' ')) pairs.push([esName, t.name]);
}
pairs.sort((a, b) => b[0].length - a[0].length);
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\const out = { points: 51, classes: {} };');
const englishNames = (text) => pairs.reduce((acc, [a, b]) => acc.replace(new RegExp('(?<![\\p{L}])' + esc(a) + '(?![\\p{L}])', 'gu'), b), text);

const out = { points: 51, classes: {} };
for (const [slug, trees] of Object.entries(CLASSES)) {
  out.classes[slug] = trees.map(([treeId, name]) => {
    const talents = Object.values(en.talents[treeId] ?? {});
    if (!talents.length) throw new Error(`Árbol ${treeId} (${name}) sin talentos`);
    return {
      name,
      talents: talents
        .sort((a, b) => a.row - b.row || a.col - b.col)
        .map((t) => {
          const max = t.ranks.length;
          const d = es.talents[t.id]?.d ?? t.descriptions;
          return {
            id: t.id, row: t.row, col: t.col, icon: t.icon, name: t.name, max,
            pts: t.requiredPoints ?? t.row * 5,
            req: t.requires?.[0] ? [t.requires[0].id, t.requires[0].qty] : null,
            desc: Array.from({ length: max }, (_, i) => englishNames(clean(d[i + 1] ?? d[Object.keys(d).at(-1)]))),
            en: Array.from({ length: max }, (_, i) => clean(t.descriptions[i + 1] ?? t.descriptions[Object.keys(t.descriptions).at(-1)])),
          };
        }),
    };
  });
}
fs.writeFileSync(new URL('../src/data/talents.json', import.meta.url), JSON.stringify(out));
const n = Object.values(out.classes).flat().reduce((a, t) => a + t.talents.length, 0);
console.log(`${n} talentos en ${Object.keys(out.classes).length} clases.`);
