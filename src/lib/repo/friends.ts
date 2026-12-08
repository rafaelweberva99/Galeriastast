import type { Db } from "../db/client.ts";
import type { Match } from "../domain/types.ts";
import { toMatch } from "./matches.ts";

/**
 * Amigos en GaluchaStats.
 * - Se agrega por nombre de usuario; la otra persona acepta o rechaza.
 * - Si los dos se envían solicitud, se hacen amigos al tiro.
 * - Al ser amigos, cada uno ve los "partidos juntos": los partidos que ambos marcaron.
 * - Bloquear borra la amistad o la solicitud y evita nuevas solicitudes de esa persona.
 */

export class FriendError extends Error {}

/** Tope de solicitudes enviadas sin respuesta (freno al spam). */
export const MAX_PENDING_SENT = 30;
/** Tope de amigos por hincha. */
export const MAX_FRIENDS = 500;

export interface FriendTeam {
  id: string;
  name: string;
  shortName: string;
  colorPrimary: string;
  colorSecondary: string;
}

export interface FriendRow {
  id: number;
  username: string;
  team: FriendTeam;
  /** Partidos que marcaron los dos. */
  together: number;
  /** Partidos marcados por el amigo. */
  marked: number;
  /** Fecha del último partido que vieron juntos (YYYY-MM-DD) o null. */
  lastTogether: string | null;
  since: string;
}

export interface RequestRow {
  id: number;
  username: string;
  team: FriendTeam;
  /** Partidos que ya marcaron los dos: ayuda a reconocer a la persona. */
  together: number;
  createdAt: string;
}

export type Relation = "self" | "none" | "friends" | "sent" | "received" | "blocked";

const now = () => new Date().toISOString().slice(0, 19).replace("T", " ");
const today = () => new Date().toISOString().slice(0, 10);

const TEAM_COLS = "t.id AS team_id, t.name AS team_name, t.short_name, t.color_primary, t.color_secondary";
const toTeam = (r: Record<string, unknown>): FriendTeam => ({
  id: r.team_id as string,
  name: r.team_name as string,
  shortName: r.short_name as string,
  colorPrimary: r.color_primary as string,
  colorSecondary: r.color_secondary as string,
});
const TOGETHER = (other: string) =>
  `(SELECT COUNT(*) FROM attendances a1 JOIN attendances a2 ON a2.match_id = a1.match_id AND a2.user_id = ${other}
     JOIN matches mt ON mt.id = a1.match_id AND mt.date <= ? WHERE a1.user_id = ?)`;

/** Relación entre el hincha y otra persona, para mostrar el botón correcto. */
export async function relationWith(db: Db, me: number, other: number): Promise<Relation> {
  if (me === other) return "self";
  if (await db.get("SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", me, other)) return "blocked";
  const f = await db.get<{ requester_id: number; status: string }>(
    "SELECT requester_id, status FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)",
    me,
    other,
    other,
    me,
  );
  if (!f) return "none";
  if (f.status === "accepted") return "friends";
  return Number(f.requester_id) === me ? "sent" : "received";
}

/** Envía una solicitud por nombre de usuario. Devuelve "sent" o "accepted" (si la otra persona ya te la había enviado). */
export async function sendFriendRequest(db: Db, me: number, username: string): Promise<{ result: "sent" | "accepted"; username: string }> {
  const name = username.trim().replace(/^@/, "");
  if (!name) throw new FriendError("Escribe el usuario de tu amigo.");
  return db.transaction(async (tx) => {
    const other = await tx.get<{ id: number; username: string }>("SELECT id, username FROM users WHERE lower(username) = lower(?)", name);
    if (!other) throw new FriendError(`No encontramos a @${name}. Revisa que esté bien escrito.`);
    const otherId = Number(other.id);
    if (otherId === me) throw new FriendError("Ese eres tú 😄");
    if (await tx.get("SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", me, otherId)) {
      throw new FriendError(`Tienes bloqueado a @${other.username}. Desbloquéalo abajo para enviarle una solicitud.`);
    }
    if (await tx.get("SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", otherId, me)) {
      throw new FriendError(`No puedes enviarle una solicitud a @${other.username}.`);
    }
    const existing = await tx.get<{ requester_id: number; status: string }>(
      "SELECT requester_id, status FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)",
      me,
      otherId,
      otherId,
      me,
    );
    if (existing?.status === "accepted") throw new FriendError(`Ya eres amigo de @${other.username}.`);
    if (existing && Number(existing.requester_id) === me) throw new FriendError(`Ya le enviaste una solicitud a @${other.username}. Falta que la acepte.`);
    if (existing) {
      // Te había enviado una solicitud: se acepta.
      await assertFriendRoom(tx, me, otherId);
      await tx.run("UPDATE friendships SET status = 'accepted', accepted_at = ? WHERE requester_id = ? AND addressee_id = ?", now(), otherId, me);
      return { result: "accepted" as const, username: other.username };
    }
    const pending = await tx.get<{ n: number | string }>("SELECT COUNT(*) AS n FROM friendships WHERE requester_id = ? AND status = 'pending'", me);
    if (Number(pending?.n ?? 0) >= MAX_PENDING_SENT) {
      throw new FriendError(`Tienes ${MAX_PENDING_SENT} solicitudes sin respuesta. Espera que las acepten o cancela algunas.`);
    }
    await assertFriendRoom(tx, me, otherId);
    await tx.run("INSERT INTO friendships (requester_id, addressee_id) VALUES (?, ?)", me, otherId);
    return { result: "sent" as const, username: other.username };
  });
}

async function assertFriendRoom(db: Db, me: number, other: number): Promise<void> {
  for (const [id, who] of [[me, "Ya tienes"], [other, "Esa persona ya tiene"]] as const) {
    const n = await db.get<{ n: number | string }>(
      "SELECT COUNT(*) AS n FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)",
      id,
      id,
    );
    if (Number(n?.n ?? 0) >= MAX_FRIENDS) throw new FriendError(`${who} ${MAX_FRIENDS} amigos, el máximo.`);
  }
}

/** Acepta una solicitud recibida. */
export async function acceptFriendRequest(db: Db, me: number, fromId: number): Promise<void> {
  await db.transaction(async (tx) => {
    const req = await tx.get("SELECT 1 FROM friendships WHERE requester_id = ? AND addressee_id = ? AND status = 'pending'", fromId, me);
    if (!req) throw new FriendError("Esa solicitud ya no existe.");
    await assertFriendRoom(tx, me, fromId);
    await tx.run("UPDATE friendships SET status = 'accepted', accepted_at = ? WHERE requester_id = ? AND addressee_id = ?", now(), fromId, me);
  });
}

/** Rechaza una solicitud recibida, cancela una enviada o elimina una amistad (borra la fila en cualquier sentido). */
export async function removeFriendship(db: Db, me: number, other: number): Promise<void> {
  await db.run(
    "DELETE FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)",
    me,
    other,
    other,
    me,
  );
}

export async function blockUser(db: Db, me: number, other: number): Promise<void> {
  if (me === other) throw new FriendError("No puedes bloquearte a ti mismo.");
  await db.transaction(async (tx) => {
    if (!(await tx.get("SELECT 1 FROM users WHERE id = ?", other))) throw new FriendError("Esa cuenta ya no existe.");
    await removeFriendship(tx, me, other);
    if (!(await tx.get("SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", me, other))) {
      await tx.run("INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", me, other);
    }
  });
}

export async function unblockUser(db: Db, me: number, other: number): Promise<void> {
  await db.run("DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", me, other);
}

/** Mis amigos: primero con quienes más partidos fui, luego por nombre. */
export async function listFriends(db: Db, me: number): Promise<FriendRow[]> {
  const rows = await db.all(
    `SELECT u.id, u.username, ${TEAM_COLS}, f.accepted_at,
            ${TOGETHER("u.id")} AS together,
            (SELECT COUNT(*) FROM attendances ax JOIN matches mx ON mx.id = ax.match_id AND mx.date <= ? WHERE ax.user_id = u.id) AS marked,
            (SELECT MAX(mt.date) FROM attendances a1 JOIN attendances a2 ON a2.match_id = a1.match_id AND a2.user_id = u.id
               JOIN matches mt ON mt.id = a1.match_id AND mt.date <= ? WHERE a1.user_id = ?) AS last_together
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
       JOIN teams t ON t.id = u.club_id
      WHERE f.status = 'accepted' AND (f.requester_id = ? OR f.addressee_id = ?)`,
    today(),
    me,
    today(),
    today(),
    me,
    me,
    me,
    me,
  );
  return rows
    .map((r) => ({
      id: Number(r.id),
      username: r.username as string,
      team: toTeam(r),
      together: Number(r.together),
      marked: Number(r.marked),
      lastTogether: (r.last_together as string | null) ?? null,
      since: (r.accepted_at as string | null) ?? "",
    }))
    .sort((a, b) => b.together - a.together || a.username.localeCompare(b.username, "es", { sensitivity: "base" }));
}

async function listRequests(db: Db, me: number, direction: "received" | "sent"): Promise<RequestRow[]> {
  const [mine, theirs] = direction === "received" ? ["addressee_id", "requester_id"] : ["requester_id", "addressee_id"];
  const rows = await db.all(
    `SELECT u.id, u.username, ${TEAM_COLS}, f.created_at, ${TOGETHER("u.id")} AS together
       FROM friendships f
       JOIN users u ON u.id = f.${theirs}
       JOIN teams t ON t.id = u.club_id
      WHERE f.${mine} = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC, u.username`,
    today(),
    me,
    me,
  );
  return rows.map((r) => ({
    id: Number(r.id),
    username: r.username as string,
    team: toTeam(r),
    together: Number(r.together),
    createdAt: r.created_at as string,
  }));
}

export const listReceivedRequests = (db: Db, me: number) => listRequests(db, me, "received");
export const listSentRequests = (db: Db, me: number) => listRequests(db, me, "sent");

export async function countReceivedRequests(db: Db, me: number): Promise<number> {
  const r = await db.get<{ n: number | string }>("SELECT COUNT(*) AS n FROM friendships WHERE addressee_id = ? AND status = 'pending'", me);
  return Number(r?.n ?? 0);
}

export async function listBlocked(db: Db, me: number): Promise<{ id: number; username: string }[]> {
  const rows = await db.all(
    "SELECT u.id, u.username FROM user_blocks b JOIN users u ON u.id = b.blocked_id WHERE b.blocker_id = ? ORDER BY lower(u.username)",
    me,
  );
  return rows.map((r) => ({ id: Number(r.id), username: r.username as string }));
}

/** Partidos que marcaron los dos (solo si son amigos), del más reciente al más antiguo. */
export async function matchesTogether(db: Db, me: number, friend: number): Promise<Match[] | null> {
  if ((await relationWith(db, me, friend)) !== "friends") return null;
  const rows = await db.all(
    `SELECT m.id, m.date, m.season, m.competition_id, c.name AS competition_name, c.kind AS competition_kind,
            m.tournament, m.stage, m.home_team_id, ht.name AS home_team_name, m.away_team_id, at.name AS away_team_name,
            m.home_goals, m.away_goals, m.home_pens, m.away_pens, v.name AS venue_name, m.is_final
       FROM attendances a1
       JOIN attendances a2 ON a2.match_id = a1.match_id AND a2.user_id = ?
       JOIN matches m ON m.id = a1.match_id
       JOIN competitions c ON c.id = m.competition_id
       JOIN teams ht ON ht.id = m.home_team_id
       JOIN teams at ON at.id = m.away_team_id
       LEFT JOIN venues v ON v.id = m.venue_id
      WHERE a1.user_id = ? AND m.date <= ?
      ORDER BY m.date DESC, m.id`,
    friend,
    me,
    today(),
  );
  return rows.map(toMatch);
}

/** Para la exportación de datos personales. */
export async function exportFriends(db: Db, me: number) {
  const friends = await listFriends(db, me);
  const received = await listReceivedRequests(db, me);
  const sent = await listSentRequests(db, me);
  const blocked = await listBlocked(db, me);
  return {
    friends: friends.map((f) => ({ username: f.username, since: f.since, matchesTogether: f.together })),
    requestsReceived: received.map((r) => ({ username: r.username, at: r.createdAt })),
    requestsSent: sent.map((r) => ({ username: r.username, at: r.createdAt })),
    blocked: blocked.map((b) => b.username),
  };
}
