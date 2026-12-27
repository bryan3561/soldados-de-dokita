// Genera src/data/professions.json con las guías de subida de profesiones de timesaver.gg.
// Uso: node scripts/build-professions.mjs <rutas.txt> <carpeta-html>
//  - <carpeta-html>: las 12 páginas https://timesaver.gg/tools/wow-forever/professions/<slug> guardadas como <slug>.html.
//    De ahí salen las zonas de las profesiones de recolección y el id, icono y calidad de cada item.
//  - <rutas.txt>: la ruta de Horda de cada profesión de fabricación, copiada de la tabla de la página con
//    la facción en Horde (el HTML guardado solo trae la de Alianza). Una línea "# slug" abre cada profesión,
//    "R|rango|se aprende en|hasta" abre un rango y cada paso es
//    "desde–hasta|cantidad|nombre|spell|icono|N si es nuevo|origen|cant*reagente[*V];…" (V: lo vende un vendedor).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [routesFile, htmlDir] = process.argv.slice(2);
if (!routesFile || !htmlDir) { console.error('Uso: node scripts/build-professions.mjs <rutas.txt> <carpeta-html>'); process.exit(1); }
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'professions.json');
const SITE = 'https://timesaver.gg/tools/wow-forever/professions';
const WH = 'https://www.wowhead.com/forever';

const PROFS = [
  ['leatherworking', 'Leatherworking', 'crafting', 'trade_leatherworking'],
  ['tailoring', 'Tailoring', 'crafting', 'trade_tailoring'],
  ['blacksmithing', 'Blacksmithing', 'crafting', 'trade_blacksmithing'],
  ['alchemy', 'Alchemy', 'crafting', 'trade_alchemy'],
  ['enchanting', 'Enchanting', 'crafting', 'trade_engraving'],
  ['engineering', 'Engineering', 'crafting', 'trade_engineering'],
  ['cooking', 'Cooking', 'crafting', 'inv_misc_food_15'],
  ['first-aid', 'First Aid', 'crafting', 'spell_holy_sealofsacrifice'],
  ['mining', 'Mining', 'gathering', 'trade_mining'],
  ['herbalism', 'Herbalism', 'gathering', 'trade_herbalism'],
  ['skinning', 'Skinning', 'gathering', 'inv_misc_pelt_wolf_01'],
  ['fishing', 'Fishing', 'gathering', 'trade_fishing'],
];

const html = Object.fromEntries(PROFS.map(([slug]) => [slug, fs.readFileSync(path.join(htmlDir, `${slug}.html`), 'utf8')]));
const unescape = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/<!-- -->/g, '');
const text = (s) => unescape(s.replace(/<[^>]+>/g, '')).trim();

// Catálogo de items que traen las páginas: nombre -> { id, icon, quality }.
const items = new Map();
for (const h of Object.values(html)) {
  for (const m of h.matchAll(/\\"(\d+)\\":\[\\"(.*?)\\",\\"([\w-]*)\\",(\d)\]/g)) {
    const name = m[2].replace(/\\\\\\"/g, '"');
    if (!items.has(name)) items.set(name, { id: Number(m[1]), icon: m[3], quality: Number(m[4]) });
  }
}
const search = (name) => `${WH}/search?q=${encodeURIComponent(name)}`;
const missing = [];
function item(name, fallbackIcon, spell) {
  const it = items.get(name);
  if (it) return { name, url: `${WH}/item=${it.id}`, icon: it.icon || fallbackIcon || null, quality: it.quality };
  if (!spell) missing.push(name);
  return { name, url: spell ? `${WH}/spell=${spell}` : search(name), icon: fallbackIcon || null, quality: 1 };
}

const SOURCE = [[/^Trainer\b/, 'Instructor'], [/^Vendor\b/, 'Vendedor'], [/^Pattern on the AH/, 'Receta en la subasta'], [/^Quest\b/, 'Misión']];
function source(s) {
  let out = s.replace(/\s*·\s*fee not listed/, '');
  for (const [re, es] of SOURCE) out = out.replace(re, es);
  return out;
}

// Rutas de fabricación.
const routes = {};
let cur = null, rank = null;
for (const line of fs.readFileSync(routesFile, 'utf8').split(/\r?\n/)) {
  if (!line.trim()) continue;
  if (line.startsWith('# ')) { cur = routes[line.slice(2).trim().split(' ')[0]] = []; rank = null; continue; }
  const f = line.split('|');
  if (f[0] === 'R') { rank = { rank: f[1], trainAt: Number(f[2]), upTo: Number(f[3]), steps: [] }; cur.push(rank); continue; }
  if (!rank) { rank = { rank: null, steps: [] }; cur.push(rank); }
  const [from, to] = f[0].split('–').map(Number);
  rank.steps.push({
    from, to, qty: Number(f[1]),
    ...item(f[2], f[4], f[3]),
    isNew: f[5] === 'N',
    source: source(f[6] ?? ''),
    reagents: (f[7] ?? '').split(';').filter(Boolean).map((r) => {
      const [qty, name, v] = r.split('*');
      return { qty: Number(qty), ...item(name), vendor: v === 'V' };
    }),
  });
}

// Rutas de recolección: primera tabla de la página, con las zonas de Horda.
function gather(slug) {
  const h = html[slug];
  const table = h.slice(h.indexOf('<table'), h.indexOf('</table>'));
  const body = table.slice(table.indexOf('<tbody'));
  return [...body.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(([, tr]) => {
    const cells = [...tr.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map((c) => c[1]);
    if (slug === 'fishing') {
      return { skill: text(cells[0]), note: /Need/.test(cells[1]) ? text(cells[1]) : null, zones: text(cells[3]).replace(/^Horde:\s*/, '') };
    }
    const node = /<span class="block[^>]*>(.*?)<\/span>/s.exec(cells[1]);
    return {
      skill: text(cells[0]),
      node: node ? text(node[1]) : null,
      items: [...cells[1].matchAll(/<a href="[^"]*item=(\d+)"[^>]*>(.*?)<\/a>/gs)].map(([, id, inner]) => {
        const name = text(inner);
        const icon = /gear\/([\w-]+)\.webp/.exec(inner)?.[1] ?? null;
        return { name, url: `${WH}/item=${id}`, icon, quality: items.get(name)?.quality ?? 1 };
      }),
      zones: text(cells[3]),
    };
  });
}

const professions = PROFS.map(([slug, name, kind, icon]) => ({
  slug, name, kind, icon, sourceUrl: `${SITE}/${slug}`,
  ...(kind === 'crafting' ? { ranks: routes[slug] ?? [] } : { rows: gather(slug) }),
}));

const date = /Prices as of[^A-Z]*([A-Z][a-z]+ \d+, \d{4})/.exec(text(html.leatherworking))?.[1];
const data = { updated: date ? new Date(`${date} UTC`).toISOString().slice(0, 10) : null, faction: 'Horde', sourceUrl: SITE, professions };
fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
for (const p of professions) console.log(p.slug, p.ranks ? `${p.ranks.reduce((n, r) => n + r.steps.length, 0)} pasos` : `${p.rows.length} filas`);
if (missing.length) console.log('Sin id (enlazan a la búsqueda de Wowhead):', [...new Set(missing)].join(', '));
