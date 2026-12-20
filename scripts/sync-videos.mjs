// Lee la lista de videos del canal de YouTube y añade los nuevos a src/data/videos.json.
// No toca los videos ya guardados (así se conserva el jefe asignado a mano).
// Uso: node scripts/sync-videos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANNEL = 'https://www.youtube.com/@guiaswowforever';
const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'videos.json');

const RAIDS = [
  ['hyjal-summit', /cima hyjal/i],
  ['barrow-deeps', /t[úu]mulo/i],
  ['onyxias-lair', /onyxia/i],
];

function raidOf(title) {
  if (!/t[áa]cticas/i.test(title)) return null; // solo las guías de jefe
  return RAIDS.find(([, re]) => re.test(title))?.[0] ?? null;
}

async function fetchVideos() {
  const res = await fetch(`${CHANNEL}/videos`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      'Accept-Language': 'es',
      Cookie: 'SOCS=CAI',
    },
  });
  if (!res.ok) throw new Error(`YouTube respondió ${res.status}`);
  const html = await res.text();
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) throw new Error('No se encontró la lista de videos en la página del canal');
  const found = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    const v = o.videoRenderer ?? o.gridVideoRenderer;
    if (v?.videoId) {
      found.push({ id: v.videoId, title: v.title?.runs?.[0]?.text ?? v.title?.simpleText ?? '' });
      return;
    }
    if (o.lockupViewModel?.contentId) {
      found.push({ id: o.lockupViewModel.contentId, title: o.lockupViewModel.metadata?.lockupMetadataViewModel?.title?.content ?? '' });
      return;
    }
    for (const k in o) walk(o[k]);
  })(JSON.parse(m[1]));
  return found.filter((v) => v.id && v.title);
}

const current = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { channel: CHANNEL, videos: [] };
const known = new Set(current.videos.map((v) => v.id));
const fresh = (await fetchVideos()).filter((v) => !known.has(v.id));

// La página lista del más nuevo al más viejo; los nuevos van al principio.
current.videos = [
  ...fresh.map((v) => ({ id: v.id, title: v.title, raid: raidOf(v.title), boss: null })),
  ...current.videos,
];
current.channel = CHANNEL;
fs.writeFileSync(FILE, JSON.stringify(current, null, 2) + '\n');

console.log(`${fresh.length} video(s) nuevo(s).`);
for (const v of fresh) console.log(`- ${v.id}  ${v.title}  [raid: ${raidOf(v.title) ?? 'ninguna'}, jefe: sin asignar]`);
