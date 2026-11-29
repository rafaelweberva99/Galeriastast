import { describe, expect, it } from "vitest";
import { openSqlite } from "../src/lib/db/client.ts";
import { createResetToken, resetPassword, resetTokenValid } from "../src/lib/repo/passwordReset.ts";
import { authenticate, createUser, createSession, userForSession } from "../src/lib/repo/users.ts";

async function setup() {
  const db = await openSqlite(":memory:");
  await db.exec("INSERT INTO teams (id, name, short_name) VALUES ('colo-colo', 'Colo-Colo', 'Colo-Colo')");
  const u = await createUser(db, { username: "ana", email: "Ana@x.cl", password: "clave-vieja-1", clubId: "colo-colo" });
  return { db, u };
}

describe("recuperar contraseña", () => {
  it("correo desconocido: no hay enlace", async () => {
    const { db } = await setup();
    expect(await createResetToken(db, "nadie@x.cl")).toBeNull();
    await db.close();
  });

  it("el enlace cambia la clave, se gasta y cierra las sesiones", async () => {
    const { db, u } = await setup();
    const s = await createSession(db, u.id);
    const r = (await createResetToken(db, "ana@X.cl"))!; // sin distinguir mayúsculas
    expect(await resetTokenValid(db, r.token)).toBe(true);
    expect(await resetPassword(db, r.token, "clave-nueva-2")).toBe("ok");
    expect(await authenticate(db, "ana", "clave-nueva-2")).not.toBeNull();
    expect(await authenticate(db, "ana", "clave-vieja-1")).toBeNull();
    expect(await userForSession(db, s.token)).toBeNull();
    expect(await resetPassword(db, r.token, "otra-clave-3")).toBe("invalido"); // un solo uso
    await db.close();
  });

  it("un enlace nuevo anula el anterior; vence a la hora; valida largo y formato", async () => {
    const { db } = await setup();
    const a = (await createResetToken(db, "ana@x.cl"))!;
    const b = (await createResetToken(db, "ana@x.cl"))!;
    expect(await resetTokenValid(db, a.token)).toBe(false);
    expect(await resetPassword(db, b.token, "corta")).toBe("clave-corta");
    expect(await resetTokenValid(db, b.token)).toBe(true); // el error de largo no gasta el enlace
    expect(await resetTokenValid(db, b.token, new Date(Date.now() + 61 * 60_000))).toBe(false);
    expect(await resetPassword(db, "basura", "clave-larga-ok")).toBe("invalido");
    await db.close();
  });
});
