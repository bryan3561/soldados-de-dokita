// Carga todos los JSON de src/data y los deja listos para las páginas.
const classFiles = import.meta.glob('../data/classes/*.json', { eager: true, import: 'default' });
const raidFiles = import.meta.glob('../data/raids/*.json', { eager: true, import: 'default' });
const bisFiles = import.meta.glob('../data/bis/*.json', { eager: true, import: 'default' });
const single = import.meta.glob('../data/*.json', { eager: true, import: 'default' });

const pick = (name, fallback) => single[`../data/${name}.json`] ?? fallback;
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : []);

const CLASS_ORDER = ['guerrero', 'paladin', 'cazador', 'picaro', 'sacerdote', 'chaman', 'mago', 'brujo', 'druida'];
const RAID_ORDER = ['onyxias-lair', 'barrow-deeps', 'hyjal-summit'];

// Colores de clase del juego (el del chamán algo más claro para leerse sobre fondo oscuro).
export const CLASS_COLOR = {
  guerrero: '#C69B6D', paladin: '#F48CBA', cazador: '#AAD372', picaro: '#FFF468', sacerdote: '#FFFFFF',
  chaman: '#3D8BFF', mago: '#3FC7EB', brujo: '#8788EE', druida: '#FF7C0A',
};

export const ROLE_LABEL = { tank: 'Tanque', healer: 'Sanador', melee: 'Cuerpo a cuerpo', ranged: 'A distancia' };
export const RAID_LABEL = { meta: 'Habitual en raid', viable: 'Viable en raid', nicho: 'De nicho' };

export const videos = list(pick('videos', { videos: [] }).videos);
export const channel = pick('videos', {}).channel ?? 'https://www.youtube.com/@guiaswowforever';
export const game = pick('game', {});
export const addons = pick('addons', { addons: [] });
export const roster = pick('roster', { members: [] });
export const professions = pick('professions', { professions: [] });

const bisBySlug = Object.fromEntries(Object.values(bisFiles).map((b) => [b.slug, b]));
// Empareja la lista de equipo con su spec por el nombre en inglés (el druida feral, por oso o gato).
function bisFor(classSlug, spec) {
  const all = list(bisBySlug[classSlug]?.specs);
  const en = String(spec.nameEn ?? '').toLowerCase();
  return all.find((b) => String(b.nameEn ?? '').toLowerCase() === en)
    ?? all.find((b) => ['bear', 'cat'].some((k) => en.includes(k) && String(b.nameEn ?? '').toLowerCase().includes(k)))
    ?? null;
}

export const classes = Object.values(classFiles)
  .map((c) => ({
    ...c,
    color: CLASS_COLOR[c.slug] ?? '#555',
    roles: list(c.roles),
    specs: list(c.specs).map((s) => ({
      ...s,
      name: s.nameEn ?? s.name, // los nombres de spec se muestran en inglés
      talents: s.talents ?? {},
      rotation: list(s.rotation),
      stats: list(s.stats),
      consumables: list(s.consumables),
      sources: list(s.sources),
      bis: bisFor(c.slug, s),
    })),
    changes: list(c.changes)
      .map((ch) => ({ ...ch, items: list(ch.items) }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    bis: list(bisBySlug[c.slug]?.specs).map((b) => ({ ...b, name: b.nameEn ?? b.name })),
    sources: list(c.sources),
  }))
  .sort((a, b) => CLASS_ORDER.indexOf(a.slug) - CLASS_ORDER.indexOf(b.slug));

export const raids = Object.values(raidFiles)
  .map((r) => ({
    ...r,
    prep: list(r.prep),
    sources: list(r.sources),
    bosses: list(r.bosses)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
      .map((b) => ({
        ...b,
        abilities: list(b.abilities),
        phases: list(b.phases),
        tanks: list(b.tanks),
        healers: list(b.healers),
        dps: list(b.dps),
        loot: list(b.loot),
        video: videos.find((v) => v.raid === r.slug && v.boss === b.slug) ?? null,
      })),
  }))
  .sort((a, b) => RAID_ORDER.indexOf(a.slug) - RAID_ORDER.indexOf(b.slug));

// Todos los cambios de clase en una sola lista, del más reciente al más antiguo.
export const changes = classes
  .flatMap((c) => c.changes.map((ch) => ({ ...ch, classSlug: c.slug, className: c.name, color: c.color })))
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function fecha(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''));
  if (!m) return iso ?? 'Sin fecha';
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}
