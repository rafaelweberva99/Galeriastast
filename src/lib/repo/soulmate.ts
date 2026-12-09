import type { Db } from "../db/client.ts";

/**
 * Alma gemela de galería: entre los hinchas con Galería pública (y sin bloqueos con este hincha), el que más
 * partidos de la lista marcó también. Devuelve solo lo justo para mostrarlo sin nombre: los partidos en común
 * y su club. Nunca su usuario.
 */
export async function findSoulmate(db: Db, userId: number, matchIds: string[]): Promise<{ matchIds: Set<string>; clubId: string } | null> {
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
  return { matchIds: new Set(rows.map((r) => r.match_id)), clubId: best.club_id };
}
