import type { Db } from "../db/client.ts";

/** Partidos marcados por el usuario (jugados o futuros): sirve para saber si ya empezó a cargar. */
export async function countMarked(db: Db, userId: number): Promise<number> {
  const row = await db.get<{ n: number | string }>("SELECT COUNT(*) AS n FROM attendances WHERE user_id = ?", userId);
  return Number(row?.n ?? 0);
}

/** Partidos ya jugados de su club a los que fue en un año (lo que cuenta el Wrapped de ese año). */
export async function countPlayedInYear(db: Db, userId: number, clubId: string, year: number, today: string): Promise<number> {
  const row = await db.get<{ n: number | string }>(
    `SELECT COUNT(*) AS n FROM attendances a JOIN matches m ON m.id = a.match_id
     WHERE a.user_id = ? AND m.date >= ? AND m.date <= ? AND (m.home_team_id = ? OR m.away_team_id = ?) AND m.home_goals IS NOT NULL`,
    userId, `${year}-01-01`, today < `${year}-12-31` ? today : `${year}-12-31`, clubId, clubId,
  );
  return Number(row?.n ?? 0);
}
