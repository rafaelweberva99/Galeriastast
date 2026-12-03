# Goleadores por partido

`fetch_goals.py` descarga los goles de cada partido de la base (jugador, minuto, penal, autogol)
desde la API de marcadores de ESPN y, como respaldo, desde las fichas de worldfootball.net.
Genera `goals.csv`, `players.csv`, `coverage.csv` y `mismatches.csv` en el formato que carga
`src/lib/ingest/goals.ts`.

Estado:
- Probado solo con datos simulados (`python3 -I scripts/goals/test_fetch_goals.py`). La red del
  entorno de desarrollo bloquea ambas fuentes.
- Antes de cargar los resultados a la app, dos agentes los verifican por separado contra la prensa.
  La carga además exige que los goles de cada partido sumen el marcador.
- Ninguna de las dos fuentes tiene licencia abierta. Revisa sus términos antes de publicar.

Uso (desde la raíz del repo; la corrida completa toma horas, por eso todo queda en caché):

    python3 -I scripts/goals/fetch_goals.py --db data/galeriastats.db --out data/raw/goals --priority

## 2000-2001: anexos de Wikipedia (Colo-Colo y U. de Chile)

RSSSF solo trae apellidos en 2000 y 2001. `wikipedia_annex.py` lee los anexos de temporada de es.wikipedia.org
(`Anexo:Temporada 2001 del Club ...`), que traen cada partido con sus goleadores enlazados (nombre completo), y solo
escribe un partido si existe en la base, los goles suman el marcador, todos los goleadores tienen nombre completo y
RSSSF (otra fuente) coincide en los apellidos. Solo existen los anexos de 2001 de Colo-Colo y la U; los de 2000 no. También lee los partidos de Copa Libertadores de esos
anexos (fechas con `{{fecha|d|m|a}}`); las copas no tienen segunda fuente, así que solo pasan los controles de Wikipedia y la base.

    python3 -I scripts/goals/wikipedia_annex.py --years 2001 --out data/raw/goals_wiki

## Actualización semanal (resultados y goleadores recién jugados)

`scripts/update_weekly.py` completa los partidos ya jugados que aún no tienen marcador en `data/matches/2024-2026.csv`
y agrega sus goleadores a `data/goals/goals.csv` (ESPN; solo si la suma calza con el marcador). Ver su cabecera para el uso.
Lo ejecuta cada domingo un agente programado.

## 2014: anexos "Detalle de resultados" de Wikipedia

`wiki_detalle.py` lee los anexos del Clausura y el Apertura 2014 (plantillas `{{partidos}}`, nombre completo desde el enlace) y
completa los partidos de Primera A que no tenían goleadores en ninguna otra fuente → `data/goals/goals-primera-a-wiki.csv`.

    DATABASE_PATH=/tmp/base.db npm run data:ingest && python3 scripts/goals/wiki_detalle.py --db /tmp/base.db

## 2000-2001: RSSSF con apellidos

`rsssf_apellidos.py` lee los goleadores de RSSSF (solo apellidos) y pasa cada apellido a nombre completo con los goleadores que
ya están en la base (mismo club ±3/±5 temporadas, o cualquier club ±2). Solo escribe un partido si TODOS sus goleadores quedan con
un único jugador posible y suman el marcador → `data/goals/goals-primera-a-rsssf.csv`. Probado contra 82 partidos de 2001 que ya
tenían goleadores de otra fuente: 79 iguales y 3 con otra variante del mismo nombre.

1997-1999: RSSSF no trae goleadores por partido y Wikipedia tampoco; worldfootball.net pide verificación de Cloudflare.
