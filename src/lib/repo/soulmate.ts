import type { Db } from "../db/client.ts";

/**
 * Alma gemela de galería: entre los hinchas con Galería pública (y sin bloqueos con este hincha), el que más
 * partidos de la lista marcó también. Devuelve solo lo justo para mostrarlo sin nombre: los partidos en común
 * y su club. Nunca su usuario.
 */
export async function findSoulmate(db: Db, userId: number, matchIds: string[]): Promise<{ matchIds: Set<string>; clubId: string; userId: number } | null> {
  if (matchIds.length < 2) return null;
  const marks = matchIds.map(() => "?").join(", ");
  const best = await db.get<{ user_id: number; club_id: string; n: number | string }>(
    `SELECT a.user_id, u.club_id, COUNT(*) AS n
       FROM attendances a JOIN users u ON u.id = a.user_id
      WHERE a.match_id IN (${marks}) AND a.user_id <> ? AND u.is_public = 1
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = ? AND b.blocked_id = a.user_id) OR (b.blocker_id = a.user_id AND b.blocked_id = ?))
      GROUP BY a.user_id, u.club_id
      ORDER BY n DESC, a.user_id
      LIMIT 1`,
    ...matchIds, userId, userId, userId,
  );
  if (!best || Number(best.n) < 2) return null;
  const rows = await db.all<{ match_id: string }>(
    `SELECT match_id FROM attendances WHERE user_id = ? AND match_id IN (${marks})`,
    best.user_id, ...matchIds,
  );
  return { matchIds: new Set(rows.map((r) => r.match_id)), clubId: best.club_id, userId: best.user_id };
}

/**
 * Gemelo de calendario: entre los hinchas con Galería pública (sin bloqueos), el que fue al estadio más días
 * de la lista, a cualquier partido. Devuelve sus días del año y cuántos fueron el mismo partido. Nunca su usuario.
 */
export async function findCalendarTwin(
  db: Db,
  userId: number,
  dates: string[],
  matchIds: string[],
  year: number,
  /** El alma gemela ya mostrada: el gemelo de calendario es otra persona. */
  exclude: number | null = null,
): Promise<{ dates: string[]; sameMatch: number; clubId: string } | null> {
  const days = [...new Set(dates)];
  if (days.length < 2) return null;
  const marks = days.map(() => "?").join(", ");
  const best = await db.get<{ user_id: number; club_id: string; n: number | string }>(
    `SELECT a.user_id, u.club_id, COUNT(DISTINCT m.date) AS n
       FROM attendances a JOIN users u ON u.id = a.user_id JOIN matches m ON m.id = a.match_id
      WHERE m.date IN (${marks}) AND m.home_goals IS NOT NULL AND a.user_id <> ? AND a.user_id <> ? AND u.is_public = 1
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = ? AND b.blocked_id = a.user_id) OR (b.blocker_id = a.user_id AND b.blocked_id = ?))
      GROUP BY a.user_id, u.club_id
      ORDER BY n DESC, a.user_id
      LIMIT 1`,
    ...days, userId, exclude ?? -1, userId, userId,
  );
  if (!best || Number(best.n) < 2) return null;
  const rows = await db.all<{ date: string; match_id: string }>(
    `SELECT m.date, a.match_id FROM attendances a JOIN matches m ON m.id = a.match_id
      WHERE a.user_id = ? AND m.date >= ? AND m.date <= ? AND m.home_goals IS NOT NULL`,
    best.user_id, `${year}-01-01`, `${year}-12-31`,
  );
  const mine = new Set(matchIds);
  return { dates: rows.map((r) => r.date.slice(0, 10)), sameMatch: rows.filter((r) => mine.has(r.match_id)).length, clubId: best.club_id };
}
