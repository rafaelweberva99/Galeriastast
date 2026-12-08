"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth.ts";
import { getDb } from "@/lib/db/client.ts";
import {
  acceptFriendRequest,
  blockUser,
  FriendError,
  removeFriendship,
  sendFriendRequest,
  unblockUser,
} from "@/lib/repo/friends.ts";

export interface FriendFormState {
  error?: string;
  ok?: string;
}

function refresh(...usernames: string[]) {
  revalidatePath("/amigos", "layout");
  revalidatePath("/", "layout"); // contador del menú
  for (const u of usernames) revalidatePath(`/hincha/${u}`);
}

/** Formulario "Agregar amigo" (por usuario). */
export async function addFriendAction(_: FriendFormState, form: FormData): Promise<FriendFormState> {
  const user = await requireUser();
  const username = String(form.get("username") ?? "").slice(0, 40);
  try {
    const r = await sendFriendRequest(await getDb(), user.id, username);
    refresh(r.username);
    return r.result === "accepted"
      ? { ok: `¡Listo! @${r.username} ya te había enviado una solicitud: ahora son amigos.` }
      : { ok: `Solicitud enviada a @${r.username}. Cuando la acepte, aparecerá en tu lista.` };
  } catch (e) {
    if (e instanceof FriendError) return { error: e.message };
    throw e;
  }
}

const opSchema = z.object({
  op: z.enum(["accept", "reject", "cancel", "remove", "block", "unblock", "add"]),
  id: z.coerce.number().int().positive(),
  username: z.string().max(40).optional(),
});

/** Botones de las filas (aceptar, rechazar, cancelar, eliminar, bloquear, desbloquear) y "Agregar amigo" en un perfil. */
export async function friendOpAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = opSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { op, id, username } = parsed.data;
  const db = await getDb();
  try {
    if (op === "accept") await acceptFriendRequest(db, user.id, id);
    else if (op === "block") await blockUser(db, user.id, id);
    else if (op === "unblock") await unblockUser(db, user.id, id);
    else if (op === "add" && username) await sendFriendRequest(db, user.id, username);
    else await removeFriendship(db, user.id, id);
  } catch (e) {
    if (!(e instanceof FriendError)) throw e;
  }
  refresh(user.username, ...(username ? [username] : []));
}
