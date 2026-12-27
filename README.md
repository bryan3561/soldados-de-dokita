# Los Soldados de Dokita

Manual de raid del core 2 para World of Warcraft: Forever. Sitio estático hecho con Astro; Vercel lo publica con cada push a `main`.

## Uso

```
npm install
npm run dev      # sitio local en http://localhost:4321
npm run build    # genera dist/
```

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Clases, specs, talentos, consumibles e historial de cambios | `src/data/classes/<clase>.json` |
| Raids y jefes | `src/data/raids/<raid>.json` |
| Equipo recomendado por spec | `src/data/bis/<clase>.json` |
| Videos del canal y a qué jefe pertenece cada uno | `src/data/videos.json` |
| Roster del core | `src/data/roster.json` |
| Addons | `src/data/addons.json` |
| Datos generales y consumibles de raid | `src/data/game.json` |
| Guías de subida de profesiones | `src/data/professions.json` |

### Roster

Añade un soldado por línea en `src/data/roster.json`:

```json
{ "members": [
  { "name": "Dokita", "class": "sacerdote", "spec": "Holy", "role": "healer", "note": "Líder de raid" }
] }
```

Los nombres de spec y de habilidades van siempre en inglés. `class` es el nombre del archivo de la clase (guerrero, paladin, cazador, picaro, sacerdote, chaman, mago, brujo, druida) y `role` es tank, healer, melee o ranged.

## Actualización nocturna

Una tarea programada de Claude (`dokita-cambios-nocturnos`) corre cada noche a las 12 en el PC del administrador: busca cambios de clase nuevos en Wowhead y en el registro de hotfixes de Blizzard, los añade a `src/data/classes`, sincroniza los videos del canal y hace push.

- `npm run sync-videos` añade los videos nuevos del canal a `videos.json`.
- `npm run check-data` comprueba que los datos tienen la forma correcta.

Sitio hecho por fans. World of Warcraft es una marca de Blizzard Entertainment.

## Calculadora de talentos

`/talentos/<clase>/` usa `src/data/talents.json` (467 talentos, 51 puntos). Los datos salen de la calculadora de Wowhead: nombres en inglés y descripciones en español e inglés. Para regenerarlos tras un parche, exporta los datos en ambos idiomas y ejecuta `node scripts/build-talents.mjs <export-en.json> <export-es.json>`.

## Profesiones

`/profesiones/` muestra la ruta de subida 1-300 de cada profesión para Horda, tomada de [timesaver.gg](https://timesaver.gg/tools/wow-forever/professions). La ruta de fabricación es la más barata según la subasta del día, así que cambia con el mercado. Para regenerar `src/data/professions.json`, guarda las 12 páginas de profesión como `<slug>.html`, copia la ruta de Horda de cada una al archivo de rutas (el formato está al inicio del script) y ejecuta `node scripts/build-professions.mjs <rutas.txt> <carpeta-html>`.
