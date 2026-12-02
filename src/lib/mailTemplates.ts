/** Textos de los correos (puros, sin red): aviso de nuevo registro y recordatorio a los 7 días. */
import { createHmac, timingSafeEqual } from "node:crypto";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Aviso para el dueño: quién se registró (solo usuario y club, sin correo). */
export function newFanNotice(opts: { username: string; clubName: string; total: number }) {
  const { username, clubName, total } = opts;
  return {
    subject: `Nuevo hincha: @${username} (${clubName})`,
    text: `@${username}, hincha de ${clubName}, terminó su cuenta (marcó su primer partido).\nYa son ${total} ${total === 1 ? "hincha" : "hinchas"} con al menos 1 partido en GaluchaStats.`,
  };
}

/** Recordatorio a quien se registró hace unos días y no marcó ningún partido. */
export function reminderMail(opts: { username: string; clubName: string; url: string; unsubscribeUrl: string }) {
  const { username, clubName, url, unsubscribeUrl } = opts;
  const subject = `@${username}, tu Galería de ${clubName} quedó a medias ⚽`;
  const text = [
    `Hola @${username},`,
    "",
    `Hace unos días creaste tu cuenta en GaluchaStats, pero todavía no marcas ningún partido de ${clubName}.`,
    "Con solo unos cuantos partidos ya puedes ver tu efectividad, el goleador que más viste y el que más te hizo sufrir.",
    "",
    `Marca los que viste (aparece la lista de partidos de tu club, solo tocas "Fui" en los que estuviste): ${url}`,
    "",
    "¿Compraste las entradas en línea? Es más rápido subir una captura de tus entradas y se cargan solas.",
    "",
    "GaluchaStats · hecho por hinchas, solo para entretención.",
    `Si no quieres recibir más recordatorios: ${unsubscribeUrl}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111;line-height:1.5">
<p>Hola <strong>@${esc(username)}</strong>,</p>
<p>Hace unos días creaste tu cuenta en GaluchaStats, pero todavía no marcas ningún partido de <strong>${esc(clubName)}</strong>.</p>
<p>Con solo unos cuantos partidos ya puedes ver tu efectividad, el goleador que más viste y el que más te hizo sufrir.</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#0b3a9c;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold">Marcar mis partidos</a></p>
<p style="color:#555;font-size:14px">¿Compraste las entradas en línea? Es más rápido subir una captura de tus entradas y se cargan solas.</p>
<hr style="border:none;border-top:1px solid #ddd">
<p style="color:#777;font-size:12px">GaluchaStats · hecho por hinchas, solo para entretención.<br><a href="${esc(unsubscribeUrl)}">No quiero recibir más recordatorios</a></p>
</div>`;
  return { subject, text, html };
}

// --- Enlace de baja firmado (sin guardar tokens): HMAC del id de usuario. ---

function secret(): string {
  const s = process.env.MAIL_SECRET || process.env.CRON_SECRET;
  if (!s) throw new Error("Falta MAIL_SECRET (o CRON_SECRET) para firmar los enlaces de baja.");
  return s;
}

export function unsubscribeToken(userId: number): string {
  const sig = createHmac("sha256", secret()).update(`baja:${userId}`).digest("base64url").slice(0, 32);
  return `${userId}.${sig}`;
}

/** Devuelve el id de usuario si el token es válido; si no, null. */
export function verifyUnsubscribeToken(token: string): number | null {
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{32})$/.exec(token);
  if (!m) return null;
  const expected = unsubscribeToken(Number(m[1])).split(".")[1];
  const a = Buffer.from(m[2]);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? Number(m[1]) : null;
}

/** Correo de "olvidé mi contraseña": enlace de un solo uso, válido 1 hora. */
export function resetMail(opts: { username: string; url: string }) {
  const { username, url } = opts;
  const subject = "Cambia tu contraseña de GaluchaStats";
  const text = [
    `Hola @${username},`,
    "",
    "Alguien (esperamos que tú) pidió cambiar la contraseña de tu cuenta en GaluchaStats.",
    `Elige una nueva aquí (el enlace sirve una vez y dura 1 hora): ${url}`,
    "",
    "Si no fuiste tú, ignora este correo: tu contraseña actual sigue igual.",
    "",
    "GaluchaStats · hecho por hinchas, solo para entretención.",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111;line-height:1.5">
<p>Hola <strong>@${esc(username)}</strong>,</p>
<p>Alguien (esperamos que tú) pidió cambiar la contraseña de tu cuenta en GaluchaStats.</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#0b3a9c;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold">Elegir contraseña nueva</a></p>
<p style="color:#555;font-size:14px">El enlace sirve una sola vez y dura 1 hora. Si no fuiste tú, ignora este correo: tu contraseña actual sigue igual.</p>
<hr style="border:none;border-top:1px solid #ddd">
<p style="color:#777;font-size:12px">GaluchaStats · hecho por hinchas, solo para entretención.</p>
</div>`;
  return { subject, text, html };
}
