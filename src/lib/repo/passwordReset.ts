/** Recuperar contraseña: enlace de un solo uso que dura 1 hora. En la base solo queda el hash del enlace. */
import { randomBytes } from "node:crypto";
import type { Db } from "../db/client.ts";
import { hashPassword, hashToken, MAX_PASSWORD_LENGTH, type User } from "./users.ts";

export const RESET_TTL_MS = 60 * 60_000;
export const MIN_PASSWORD_LENGTH = 8;

/** Crea un enlace para el correo dado (anula los anteriores). null si no hay cuenta con ese correo. */
export async function createResetToken(db: Db, email: string, now = new Date()): Promise<{ user: Pick<User, "id" | "username" | "email">; token: string } | null> {
  const r = await db.get("SELECT id, username, email FROM users WHERE lower(email) = lower(?)", email.trim());
  if (!r) return null;
  const userId = Number(r.id);
  const token = randomBytes(32).toString("base64url");
  await db.run("DELETE FROM password_resets WHERE user_id = ? OR expires_at < ?", userId, now.toISOString());
  await db.run(
    "INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    hashToken(token),
    userId,
    new Date(now.getTime() + RESET_TTL_MS).toISOString(),
  );
  return { user: { id: userId, username: String(r.username), email: String(r.email) }, token };
}

/** ¿El enlace sirve todavía? */
export async function resetTokenValid(db: Db, token: string, now = new Date()): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return false;
  const r = await db.get("SELECT 1 AS ok FROM password_resets WHERE token_hash = ? AND expires_at > ?", hashToken(token), now.toISOString());
  return !!r;
}

export type ResetResult = "ok" | "invalido" | "clave-corta" | "clave-larga";

/** Cambia la contraseña con el enlace, lo gasta y cierra todas las sesiones abiertas de esa cuenta. */
export async function resetPassword(db: Db, token: string, password: string, now = new Date()): Promise<ResetResult> {
  if (password.length < MIN_PASSWORD_LENGTH) return "clave-corta";
  if (password.length > MAX_PASSWORD_LENGTH) return "clave-larga";
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return "invalido";
  const hash = await hashPassword(password);
  return db.transaction(async (tx) => {
    // El DELETE ... RETURNING gasta el enlace de forma atómica: dos usos simultáneos no pasan ambos.
    const r = await tx.get("DELETE FROM password_resets WHERE token_hash = ? AND expires_at > ? RETURNING user_id", hashToken(token), now.toISOString());
    if (!r) return "invalido" as const;
    const userId = Number(r.user_id);
    await tx.run("UPDATE users SET password_hash = ? WHERE id = ?", hash, userId);
    await tx.run("DELETE FROM sessions WHERE user_id = ?", userId);
    await tx.run("DELETE FROM password_resets WHERE user_id = ?", userId);
    return "ok" as const;
  });
}
