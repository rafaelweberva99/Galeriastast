import type { Db } from "../db/client.ts";
import { countedFan } from "./fanCount.ts";
import { REMINDER_KIND } from "./emails.ts";

export interface AdminSummary {
  users: number;
  publicUsers: number;
  attendances: number;
  usersLast7Days: number;
  byClub: { clubId: string; name: string; users: number; attendances: number }[];
  pendingLegal: number;
  /** Hinchas que no han marcado ningún partido. */
  withoutMarks: number;
  /** Recordatorios enviados por correo (uno por hincha). */
  remindersSent: number;
}

export interface RecentFan {
  username: string;
  clubName: string;
  createdAt: string;
  marked: number;
  /** Segundo club (null si no tiene). */
  secondClubName: string | null;
  /** Cuándo marcó su último partido (null si nunca marcó). */
  lastMarkedAt: string | null;
  /** Cuándo se le envió el recordatorio (null si no se le ha enviado). */
  reminderSentAt: string | null;
  /** Pidió no recibir más recordatorios. */
  optedOut: boolean;
  /** Amigos aceptados. */
  friends: number;
}

/** Últimos hinchas registrados: usuario y club (ya públicos en su Galería), fecha y partidos marcados. Sin correo. */
export async function recentFans(db: Db, limit = 100): Promise<RecentFan[]> {
  const rows = await db.all<{
    username: string;
    club_name: string;
    created_at: string;
    marked: number | string;
    second_name: string | null;
    last_marked: string | null;
    reminded_at: string | null;
    opted_out: number | string;
    friends: number | string;
  }>(
    `SELECT u.username, t.name AS club_name, u.created_at,
            (SELECT COUNT(*) FROM attendances a WHERE a.user_id = u.id) AS marked,
            (SELECT MAX(a.created_at) FROM attendances a WHERE a.user_id = u.id) AS last_marked,
            (SELECT e.sent_at FROM email_events e WHERE e.user_id = u.id AND e.kind = ?) AS reminded_at,
            (SELECT COUNT(*) FROM email_optouts o WHERE o.user_id = u.id) AS opted_out,
            (SELECT COUNT(*) FROM friendships f WHERE f.status = 'accepted' AND (f.requester_id = u.id OR f.addressee_id = u.id)) AS friends,
            t2.name AS second_name
       FROM users u JOIN teams t ON t.id = u.club_id
       LEFT JOIN user_second_club sc ON sc.user_id = u.id
       LEFT JOIN teams t2 ON t2.id = sc.club_id
      ORDER BY u.created_at DESC, u.id DESC LIMIT ?`,
    REMINDER_KIND,
    limit,
  );
  return rows.map((r) => ({
    username: r.username,
    clubName: r.club_name,
    createdAt: r.created_at,
    marked: Number(r.marked),
    secondClubName: r.second_name,
    lastMarkedAt: r.last_marked,
    reminderSentAt: r.reminded_at,
    optedOut: Number(r.opted_out) > 0,
    friends: Number(r.friends),
  }));
}

/** Cifras agregadas para el panel de administración (sin datos personales de los hinchas). */
export async function adminSummary(db: Db, current: { terms: string; privacy: string }): Promise<AdminSummary> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const totals = (await db.get(
    // Cuentas anteriores al corte: todas; desde el corte, solo con al menos 1 partido marcado (fanCount.ts).
    `SELECT (SELECT COUNT(*) FROM users u WHERE ${countedFan()}) AS users,
            (SELECT COUNT(*) FROM users u WHERE u.is_public = 1 AND ${countedFan()}) AS public_users,
            (SELECT COUNT(*) FROM attendances) AS attendances,
            (SELECT COUNT(*) FROM users u WHERE u.created_at >= ? AND ${countedFan()}) AS recent,
            (SELECT COUNT(*) FROM users u WHERE NOT EXISTS (SELECT 1 FROM attendances a WHERE a.user_id = u.id)) AS without_marks,
            (SELECT COUNT(*) FROM email_events WHERE kind = ?) AS reminders_sent`,
    since,
    REMINDER_KIND,
  ))!;
  const byClub = await db.all(
    `SELECT t.id AS club_id, t.name, COUNT(DISTINCT u.id) AS users, COUNT(a.match_id) AS attendances
       FROM users u JOIN teams t ON t.id = u.club_id
       LEFT JOIN attendances a ON a.user_id = u.id
      WHERE ${countedFan()}
      GROUP BY t.id, t.name ORDER BY users DESC, attendances DESC`,
  );
  // Hinchas sin la versión vigente de los Términos o de la Política de Privacidad aceptada.
  const pending = (await db.get(
    `SELECT COUNT(*) AS n FROM users u WHERE
       NOT EXISTS (SELECT 1 FROM consents c WHERE c.user_id = u.id AND c.kind = 'terms' AND c.version = ? AND c.granted = 1)
       OR NOT EXISTS (SELECT 1 FROM consents c WHERE c.user_id = u.id AND c.kind = 'privacy' AND c.version = ? AND c.granted = 1)`,
    current.terms,
    current.privacy,
  ))!;
  return {
    users: Number(totals.users),
    publicUsers: Number(totals.public_users),
    attendances: Number(totals.attendances),
    usersLast7Days: Number(totals.recent),
    byClub: byClub.map((r) => ({
      clubId: r.club_id as string,
      name: r.name as string,
      users: Number(r.users),
      attendances: Number(r.attendances),
    })),
    pendingLegal: Number(pending.n),
    withoutMarks: Number(totals.without_marks),
    remindersSent: Number(totals.reminders_sent),
  };
}

// --- Amigos (¿funciona como red social?) ------------------------------------

export interface AdminFriendStats {
  /** Amistades aceptadas (cada par cuenta una vez). */
  friendships: number;
  /** Solicitudes sin respuesta. */
  pending: number;
  friendshipsLast7Days: number;
  requestsLast7Days: number;
  /** Hinchas (de los que cuentan) con al menos 1 amigo, y el total de hinchas para el porcentaje. */
  fansWithFriends: number;
  fans: number;
  /** Promedio de amigos entre quienes tienen al menos 1, y el máximo. */
  avgFriends: number;
  maxFriends: number;
  /** Amistades que ya marcaron al menos 1 partido en común. */
  withMatchTogether: number;
  /** Amistades entre hinchas de clubes distintos. */
  crossClub: number;
  blocks: number;
  /** Cuántos hinchas tienen 0, 1, 2-4, 5-9 y 10+ amigos. */
  distribution: { label: string; fans: number }[];
  /** Hinchas con más amigos (usuario y club ya son públicos en su Galería). */
  top: { username: string; clubName: string; friends: number }[];
}

/** Cifras de la red de amigos para el panel de administración. No muestra quién es amigo de quién. */
export async function adminFriendStats(db: Db): Promise<AdminFriendStats> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 19).replace("T", " ");
  const t = (await db.get(
    `SELECT (SELECT COUNT(*) FROM friendships WHERE status = 'accepted') AS friendships,
            (SELECT COUNT(*) FROM friendships WHERE status = 'pending') AS pending,
            (SELECT COUNT(*) FROM friendships WHERE status = 'accepted' AND accepted_at >= ?) AS f7,
            (SELECT COUNT(*) FROM friendships WHERE created_at >= ?) AS r7,
            (SELECT COUNT(*) FROM user_blocks) AS blocks,
            (SELECT COUNT(*) FROM users u WHERE ${countedFan()}) AS fans,
            (SELECT COUNT(*) FROM friendships f JOIN users a ON a.id = f.requester_id JOIN users b ON b.id = f.addressee_id
              WHERE f.status = 'accepted' AND a.club_id <> b.club_id) AS cross_club,
            (SELECT COUNT(*) FROM friendships f WHERE f.status = 'accepted' AND EXISTS (
               SELECT 1 FROM attendances a1 JOIN attendances a2 ON a2.match_id = a1.match_id AND a2.user_id = f.addressee_id
                WHERE a1.user_id = f.requester_id)) AS together`,
    since,
    since,
  ))!;
  // Amigos por hincha (todos los hinchas que cuentan, incluidos los que tienen 0).
  const per = await db.all<{ username: string; club_name: string; n: number | string }>(
    `SELECT u.username, tm.name AS club_name,
            (SELECT COUNT(*) FROM friendships f WHERE f.status = 'accepted' AND (f.requester_id = u.id OR f.addressee_id = u.id)) AS n
       FROM users u JOIN teams tm ON tm.id = u.club_id
      WHERE ${countedFan()}`,
  );
  const counts = per.map((r) => ({ username: r.username, clubName: r.club_name, friends: Number(r.n) }));
  const withF = counts.filter((c) => c.friends > 0);
  const bucket = (lo: number, hi: number) => counts.filter((c) => c.friends >= lo && c.friends <= hi).length;
  return {
    friendships: Number(t.friendships),
    pending: Number(t.pending),
    friendshipsLast7Days: Number(t.f7),
    requestsLast7Days: Number(t.r7),
    fansWithFriends: withF.length,
    fans: Number(t.fans),
    avgFriends: withF.length ? withF.reduce((s, c) => s + c.friends, 0) / withF.length : 0,
    maxFriends: withF.reduce((m, c) => Math.max(m, c.friends), 0),
    withMatchTogether: Number(t.together),
    crossClub: Number(t.cross_club),
    blocks: Number(t.blocks),
    distribution: [
      { label: "0 amigos", fans: bucket(0, 0) },
      { label: "1 amigo", fans: bucket(1, 1) },
      { label: "2 a 4", fans: bucket(2, 4) },
      { label: "5 a 9", fans: bucket(5, 9) },
      { label: "10 o más", fans: bucket(10, Infinity) },
    ],
    top: withF.sort((a, b) => b.friends - a.friends || a.username.localeCompare(b.username)).slice(0, 10),
  };
}
