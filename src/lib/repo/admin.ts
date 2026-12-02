import type { Db } from "../db/client.ts";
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
  }>(
    `SELECT u.username, t.name AS club_name, u.created_at,
            (SELECT COUNT(*) FROM attendances a WHERE a.user_id = u.id) AS marked,
            (SELECT MAX(a.created_at) FROM attendances a WHERE a.user_id = u.id) AS last_marked,
            (SELECT e.sent_at FROM email_events e WHERE e.user_id = u.id AND e.kind = ?) AS reminded_at,
            (SELECT COUNT(*) FROM email_optouts o WHERE o.user_id = u.id) AS opted_out,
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
  }));
}

/** Cifras agregadas para el panel de administración (sin datos personales de los hinchas). */
export async function adminSummary(db: Db, current: { terms: string; privacy: string }): Promise<AdminSummary> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const totals = (await db.get(
    // Solo cuentan como hinchas quienes terminaron la cuenta (al menos 1 partido marcado).
    `SELECT (SELECT COUNT(*) FROM users u WHERE EXISTS (SELECT 1 FROM attendances a WHERE a.user_id = u.id)) AS users,
            (SELECT COUNT(*) FROM users u WHERE u.is_public = 1 AND EXISTS (SELECT 1 FROM attendances a WHERE a.user_id = u.id)) AS public_users,
            (SELECT COUNT(*) FROM attendances) AS attendances,
            (SELECT COUNT(*) FROM users u WHERE u.created_at >= ? AND EXISTS (SELECT 1 FROM attendances a WHERE a.user_id = u.id)) AS recent,
            (SELECT COUNT(*) FROM users u WHERE NOT EXISTS (SELECT 1 FROM attendances a WHERE a.user_id = u.id)) AS without_marks,
            (SELECT COUNT(*) FROM email_events WHERE kind = ?) AS reminders_sent`,
    since,
    REMINDER_KIND,
  ))!;
  const byClub = await db.all(
    `SELECT t.id AS club_id, t.name, COUNT(DISTINCT u.id) AS users, COUNT(a.match_id) AS attendances
       FROM users u JOIN teams t ON t.id = u.club_id
       JOIN attendances a ON a.user_id = u.id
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
