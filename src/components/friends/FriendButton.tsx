import Link from "next/link";
import { friendOpAction } from "@/app/amigos/actions.ts";
import type { Relation } from "@/lib/repo/friends.ts";
import { duelPath } from "@/lib/domain/comparar.ts";

/** Botón de amistad en la Galería de otro hincha. */
export function FriendButton({ relation, id, username, loggedIn, me }: { relation: Relation | null; id: number; username: string; loggedIn: boolean; me?: string }) {
  const enc = encodeURIComponent(username);
  if (!loggedIn) {
    return (
      <div className="cv-toolbar">
        <Link href="/registro" className="cv-pill">
          👥 Crea tu Galería y agrega a @{username} como amigo
        </Link>
      </div>
    );
  }
  if (!relation || relation === "self" || relation === "blocked") return null;
  const op = (name: string, label: string, cls = "btn btn-sm") => (
    <form action={friendOpAction}>
      <input type="hidden" name="op" value={name} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="username" value={username} />
      <button type="submit" className={cls}>
        {label}
      </button>
    </form>
  );
  return (
    <div className="cv-toolbar friend-cta">
      {relation === "none" && op("add", `➕ Agregar a @${username} como amigo`)}
      {relation === "sent" && (
        <>
          <span className="cv-pill">⏳ Solicitud enviada</span>
          {op("cancel", "Cancelar", "btn-link")}
        </>
      )}
      {relation === "received" && (
        <>
          <span className="cv-pill">👋 @{username} quiere ser tu amigo</span>
          {op("accept", "Aceptar")}
          {op("reject", "Rechazar", "btn btn-ghost btn-sm")}
        </>
      )}
      {relation === "friends" && (
        <>
          <span className="cv-pill">✓ Son amigos</span>
          <Link className="btn btn-ghost btn-sm" href={`/amigos/${enc}`}>
            Ver partidos juntos
          </Link>
          {me && (
            <Link className="btn btn-ghost btn-sm" href={duelPath(me, username)}>
              ⚔️ Cara a cara
            </Link>
          )}
        </>
      )}
    </div>
  );
}
