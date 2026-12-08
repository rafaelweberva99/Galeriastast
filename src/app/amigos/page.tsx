import Link from "next/link";
import { requireCompleteUser } from "@/lib/auth.ts";
import { getDb } from "@/lib/db/client.ts";
import { listBlocked, listFriends, listReceivedRequests, listSentRequests, type FriendTeam } from "@/lib/repo/friends.ts";
import { siteUrl } from "@/lib/site.ts";
import { ClubBadge } from "@/components/ClubBadge.tsx";
import { formatDate } from "@/components/format.ts";
import { AddFriendForm } from "@/components/friends/AddFriendForm.tsx";
import { InviteLink } from "@/components/friends/InviteLink.tsx";
import { duelPath } from "@/lib/domain/comparar.ts";
import { friendOpAction } from "./actions.ts";

export const metadata = { title: "Amigos · GaluchaStats" };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Un botón que manda una acción (aceptar, rechazar, etc.) sobre otra persona. */
function Op({ op, id, label, kind = "ghost", confirm }: { op: string; id: number; label: string; kind?: "main" | "ghost" | "link"; confirm?: string }) {
  return (
    <form action={friendOpAction}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className={kind === "link" ? "btn-link" : kind === "main" ? "btn btn-sm" : "btn btn-ghost btn-sm"}
        aria-label={confirm}
      >
        {label}
      </button>
    </form>
  );
}

function Who({ username, team, meta }: { username: string; team: FriendTeam; meta: React.ReactNode }) {
  return (
    <>
      <ClubBadge team={team} size={40} />
      <div className="friend-who">
        <Link className="name" href={`/hincha/${encodeURIComponent(username)}`}>
          @{username}
        </Link>
        <span className="meta">{meta}</span>
      </div>
    </>
  );
}

export default async function FriendsPage() {
  const user = await requireCompleteUser();
  const db = await getDb();
  const [friends, received, sent, blocked] = await Promise.all([
    listFriends(db, user.id),
    listReceivedRequests(db, user.id),
    listSentRequests(db, user.id),
    listBlocked(db, user.id),
  ]);
  const myUrl = `${siteUrl()}/hincha/${encodeURIComponent(user.username)}`;

  return (
    <div className="stack" style={{ maxWidth: 680, margin: "24px auto" }}>
      {/* 1. Qué es y cómo agregar */}
      <section className="card stack">
        <div className="friends-head">
          <div>
            <h1>Amigos</h1>
            <p className="muted" style={{ margin: "4px 0 0" }}>
              {friends.length === 0 ? "Aún no tienes amigos agregados." : plural(friends.length, "amigo", "amigos")}
              {received.length > 0 && <> · {plural(received.length, "solicitud nueva", "solicitudes nuevas")}</>}
            </p>
          </div>
          <InviteLink url={myUrl} username={user.username} />
        </div>
        <AddFriendForm />
        <p className="muted small" style={{ margin: 0 }}>
          Tu usuario es <strong>@{user.username}</strong>. Compártelo, o comparte tu Galería: ahí tus amigos tienen el botón «Agregar amigo».
        </p>
      </section>

      {/* 2. Solicitudes recibidas: lo primero que hay que resolver */}
      {received.length > 0 && (
        <section className="card stack" aria-labelledby="recibidas">
          <h2 id="recibidas" className="section-title" style={{ margin: 0 }}>
            Te quieren agregar ({received.length})
          </h2>
          <p className="muted small" style={{ margin: 0 }}>
            Si aceptas, ambos verán los partidos a los que fueron juntos.
          </p>
          <ul className="friend-list">
            {received.map((r) => (
              <li key={r.id} className="friend-row">
                <Who
                  username={r.username}
                  team={r.team}
                  meta={
                    <>
                      {r.team.shortName}
                      {r.together > 0 && <> · ya marcaron {plural(r.together, "partido", "partidos")} en común</>}
                    </>
                  }
                />
                <span />
                <div className="friend-actions">
                  <Op op="accept" id={r.id} label="Aceptar" kind="main" />
                  <Op op="reject" id={r.id} label="Rechazar" />
                  <Op op="block" id={r.id} label="Bloquear" kind="link" confirm={`Bloquear a @${r.username}`} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 3. Mis amigos */}
      <section className="card stack" aria-labelledby="mis-amigos">
        <h2 id="mis-amigos" className="section-title" style={{ margin: 0 }}>
          Mis amigos {friends.length > 0 && `(${friends.length})`}
        </h2>
        {friends.length === 0 ? (
          <div className="friend-empty">
            <span className="big" aria-hidden>
              🏟️
            </span>
            Agrega a tu yunta de estadio y descubran a cuántos partidos fueron juntos.
            <ol className="friend-steps" style={{ textAlign: "left", maxWidth: 380, margin: "12px auto 0" }}>
              <li>Escribe su usuario arriba y envía la solicitud.</li>
              <li>Tu amigo la acepta desde «Amigos».</li>
              <li>Listo: verán sus partidos juntos.</li>
            </ol>
          </div>
        ) : (
          <>
            <p className="muted small" style={{ margin: 0 }}>
              Ordenados por partidos juntos. Toca el número para ver cuáles fueron.
            </p>
            <ul className="friend-list">
              {friends.map((f) => {
                const href = `/amigos/${encodeURIComponent(f.username)}`;
                return (
                  <li key={f.id} className="friend-row">
                    <Who
                      username={f.username}
                      team={f.team}
                      meta={
                        <>
                          {f.team.shortName} · {plural(f.marked, "partido marcado", "partidos marcados")}
                          {f.lastTogether && <> · juntos por última vez el {formatDate(f.lastTogether)}</>}
                        </>
                      }
                    />
                    <Link className="friend-count" href={href} aria-label={`Ver los ${f.together} partidos juntos con @${f.username}`}>
                      <b>{f.together}</b>
                      <small>juntos</small>
                    </Link>
                    <div className="friend-actions">
                      <Link className="btn btn-ghost btn-sm" href={href}>
                        Partidos juntos
                      </Link>
                      <Link className="btn btn-ghost btn-sm" href={duelPath(user.username, f.username)}>
                        ⚔️ Cara a cara
                      </Link>
                      <details className="friend-more">
                        <summary>Más opciones</summary>
                        <div>
                          <Op op="remove" id={f.id} label="Eliminar amigo" kind="link" confirm={`Eliminar a @${f.username} de tus amigos`} />
                          <Op op="block" id={f.id} label="Bloquear" kind="link" confirm={`Bloquear a @${f.username}`} />
                        </div>
                      </details>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {/* 4. Enviadas */}
      {sent.length > 0 && (
        <section className="card stack" aria-labelledby="enviadas">
          <h2 id="enviadas" className="section-title" style={{ margin: 0 }}>
            Esperando respuesta ({sent.length})
          </h2>
          <ul className="friend-list">
            {sent.map((r) => (
              <li key={r.id} className="friend-row">
                <Who username={r.username} team={r.team} meta={<>{r.team.shortName} · solicitud enviada</>} />
                <span />
                <div className="friend-actions">
                  <Op op="cancel" id={r.id} label="Cancelar solicitud" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 5. Privacidad y bloqueados */}
      <section className="card stack" aria-labelledby="como-funciona">
        <h2 id="como-funciona" className="section-title" style={{ margin: 0 }}>
          Cómo funciona
        </h2>
        <ul className="friend-steps">
          <li>Solo se hacen amigos si los dos están de acuerdo: uno envía la solicitud y el otro la acepta.</li>
          <li>Ser amigos les muestra a ambos los partidos que fueron juntos. Tu correo nunca se muestra.</li>
          <li>Puedes eliminar a un amigo o bloquear a alguien cuando quieras; no se le avisa.</li>
          <li>Si bloqueas a alguien, no te puede enviar solicitudes.</li>
        </ul>
        {blocked.length > 0 && (
          <details>
            <summary>Bloqueados ({blocked.length})</summary>
            <ul className="friend-list">
              {blocked.map((b) => (
                <li key={b.id} className="friend-row" style={{ gridTemplateColumns: "1fr auto" }}>
                  <span>@{b.username}</span>
                  <Op op="unblock" id={b.id} label="Desbloquear" />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}
