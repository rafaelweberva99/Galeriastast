import type { Db, Row } from "../db/client.ts";
import type { Rivalry } from "../domain/types.ts";
import { B_CLUBS, MVP_CLUBS, SEGUNDA_CLUBS, divisionOf, type Division } from "../mvp.ts";
import { countedFan } from "./fanCount.ts";
import { CURRENT_CLUBS } from "../ticketing.ts";


export interface Team {
  id: string;
  name: string;
  shortName: string;
  city: string | null;
  colorPrimary: string;
  colorSecondary: string;
}

function toTeam(r: Row): Team {
  return {
    id: r.id as string,
    name: r.name as string,
    shortName: r.short_name as string,
    city: (r.city as string | null) ?? null,
    colorPrimary: r.color_primary as string,
    colorSecondary: r.color_secondary as string,
  };
}

/**
 * Clubes chilenos profesionales (con al menos un partido en Primera División),
 * ordenados alfabéticamente. Los clubes amateur que solo aparecen en Copa Chile quedan fuera.
 */
export async function listClubs(db: Db): Promise<(Team & { matches: number; fans: number; lastSeason: number; current: boolean; division: Division })[]> {
  const rows = await db.all(
    `SELECT t.*,
         (SELECT COUNT(*) FROM matches m WHERE m.home_team_id = t.id OR m.away_team_id = t.id) AS matches,
         (SELECT COUNT(*) FROM users u JOIN (SELECT id AS user_id, club_id FROM users UNION ALL SELECT user_id, club_id FROM user_second_club) fc ON fc.user_id = u.id WHERE fc.club_id = t.id AND u.is_public = 1 AND ${countedFan()}) AS fans,
         (SELECT MAX(m.season) FROM matches m WHERE m.competition_id = 'primera-division'
            AND (m.home_team_id = t.id OR m.away_team_id = t.id)) AS last_season
       FROM teams t
       WHERE t.is_chilean = 1 AND (EXISTS (
         SELECT 1 FROM matches m WHERE m.competition_id = 'primera-division'
           AND (m.home_team_id = t.id OR m.away_team_id = t.id))
         OR t.id IN (${[...CURRENT_CLUBS, ...MVP_CLUBS, ...B_CLUBS, ...SEGUNDA_CLUBS].map(() => "?").join(", ")}))
       ORDER BY t.name`,
    ...CURRENT_CLUBS,
    ...MVP_CLUBS,
    ...B_CLUBS,
    ...SEGUNDA_CLUBS,
  );
  return rows.map((r) => ({
    ...toTeam(r),
    matches: Number(r.matches),
    fans: Number(r.fans),
    lastSeason: r.last_season === null ? 0 : Number(r.last_season),
    // En Primera hoy: según las divisiones de mvp.json (los que bajaron dejan de estar, los que subieron entran).
    current: divisionOf(r.id as string) === "primera" && (CURRENT_CLUBS.includes(r.id as string) || MVP_CLUBS.includes(r.id as string)),
    division: divisionOf(r.id as string),
  }));
}

export async function getTeam(db: Db, id: string): Promise<Team | null> {
  const r = await db.get("SELECT * FROM teams WHERE id = ?", id);
  return r ? toTeam(r) : null;
}

export async function listRivalries(db: Db): Promise<Rivalry[]> {
  return (await db.all("SELECT id, name, team_a, team_b FROM rivalries")).map((r) => ({
    id: r.id as string,
    name: r.name as string,
    teamA: r.team_a as string,
    teamB: r.team_b as string,
  }));
}

/** Equipos por id (incluye los extranjeros y los amateur que no salen en listClubs). */
export async function teamsByIds(db: Db, ids: string[]): Promise<Team[]> {
  if (ids.length === 0) return [];
  const rows = await db.all(`SELECT * FROM teams WHERE id IN (${ids.map(() => "?").join(", ")})`, ...ids);
  return rows.map(toTeam);
}
