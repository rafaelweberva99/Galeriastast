"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientIp } from "@/lib/auth.ts";
import { getDb } from "@/lib/db/client.ts";
import { sendMail } from "@/lib/mail.ts";
import { resetMail } from "@/lib/mailTemplates.ts";
import { createResetToken, resetPassword } from "@/lib/repo/passwordReset.ts";
import { lockedUntil, recordFailure, throttleKey } from "@/lib/repo/throttle.ts";
import { siteUrl } from "@/lib/site.ts";

export interface ResetState {
  error?: string;
  sent?: boolean;
  email?: string;
}

const emailSchema = z.string().trim().max(254).email();

/** Pide el enlace. La respuesta es siempre la misma, exista o no la cuenta (no se puede averiguar quién está registrado). */
export async function pedirRecuperacion(_: ResetState, form: FormData): Promise<ResetState> {
  const raw = String(form.get("email") ?? "");
  const parsed = emailSchema.safeParse(raw);
  if (!parsed.success) return { error: "Escribe el correo con el que te registraste.", email: raw.slice(0, 254) };
  const email = parsed.data;
  const db = await getDb();
  const keys = [throttleKey("reset", email), throttleKey("resetIp", await clientIp())];
  // Cada pedido cuenta, para que nadie llene de correos la bandeja de otra persona.
  const until = await lockedUntil(db, keys);
  if (!until) {
    for (const k of keys) await recordFailure(db, k);
    // El correo se arma y se envía después de responder: el tiempo de respuesta no delata si la cuenta existe.
    after(async () => {
      try {
        const r = await createResetToken(db, email);
        if (!r) return;
        await sendMail({ to: r.user.email, ...resetMail({ username: r.user.username, url: `${siteUrl()}/restablecer/${r.token}` }) });
      } catch (e) {
        console.error("[mail] recuperación falló:", (e as Error).message);
      }
    });
  }
  return { sent: true, email };
}

const MENSAJES = {
  "clave-corta": "La contraseña debe tener al menos 8 caracteres.",
  "clave-larga": "La contraseña es demasiado larga.",
  invalido: "Este enlace ya no sirve (se usó o pasó 1 hora). Pide uno nuevo.",
} as const;

export async function cambiarClave(token: string, _: ResetState, form: FormData): Promise<ResetState> {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("password2") ?? "")) return { error: "Las dos contraseñas no coinciden." };
  const db = await getDb();
  const r = await resetPassword(db, token, password);
  if (r !== "ok") return { error: MENSAJES[r] };
  redirect("/ingresar?clave=cambiada");
}
