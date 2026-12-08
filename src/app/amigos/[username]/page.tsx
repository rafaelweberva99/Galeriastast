import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCompleteUser } from "@/lib/auth.ts";
import { getDb } from "@/lib/db/client.ts";
import { outcomeFor } from "@/lib/domain/stats.ts";
import { matchesTogether, relationWith } from "@/lib/repo/friends.ts";
import { goalsForMatches } from "@/lib/repo/goals.ts";
import { getTeam } from "@/lib/repo/teams.ts";
import { getUserByUsername, safeDecode } from "@/lib/repo/users.ts";
import { ClubBadge } from "@/components/ClubBadge.tsx";
import { formatDate } from "@/components/format.ts";
import { MatchRow } from "@/components/MatchRow.tsx";
import { duelPath } from "@/lib/domain/comparar.ts";

type Params = Promise<{ username: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { username } = await params;
  return { title: `Tú y @${safeDecode(username)} · Amigos · GaluchaStats` };
}

export default async function TogetherPage({ params }: { params: Params }) {
  const user = await requireCompleteUser();
  const { username } = await params;
  const db = await getDb();
  const friend = await getUserByUsername(db, safeDecode(username));
  if (!friend || (await relationWith(db, user.id, friend.id)) !== "friends") notFound();
  const [matches, myTeam, theirTeam] = await Promise.all([matchesTogether(db, user.id, friend.id), getTeam(db, user.clubId), getTeam(db, friend.clubId)]);
  const list = matches ?? [];
  const goals = await goalsForMatches(db, list.map((m) => m.id));
  // Resultado de tu club en los partidos juntos donde jugó tu club.
  const rec = { G: 0, E: 0, P: 0 };
  for (const m of list) {
    const o = outcomeFor(m, user.clubId);
    if (o) rec[o]++;
  }
  const mine = rec.G + rec.E + rec.P;
  const first = list.at(-1);
  const sameClub = user.clubId === friend.clubId;

  return (
    <div className="stack" style={{ maxWidth: 760, margin: "24px auto" }}>
      <section className="card stack">
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {myTeam && <ClubBadge team={myTeam} size={44} />}
          {theirTeam && <ClubBadge team={theirTeam} size={44} />}
          <div>
            <h1 style={{ margin: 0 }}>Tú y @{friend.username}</h1>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              {sameClub ? `Los dos son de ${myTeam?.shortName ?? "tu club"}` : `${myTeam?.shortName ?? "Tu club"} y ${theirTeam?.shortName ?? "su club"}`}
              {first && <> · juntos desde el {formatDate(first.date)}</>}
            </p>
          </div>
        </div>
        <div className="together-stats">
          <div className="card">
            <span className="stat-value sm">{list.length}</span>
            <div className="muted small">{list.length === 1 ? "partido juntos" : "partidos juntos"}</div>
          </div>
          <div className="card">
            <span className="stat-value sm">{mine > 0 ? `${rec.G}-${rec.E}-${rec.P}` : "—"}</span>
            <div className="muted small">ganados, empates y perdidos de {myTeam?.shortName ?? "tu club"}</div>
          </div>
          <div className="card">
            <span className="stat-value sm">{mine > 0 ? `${Math.round(((rec.G * 3 + rec.E) / (mine * 3)) * 100)}%` : "—"}</span>
            <div className="muted small">rendimiento de {myTeam?.shortName ?? "tu club"} cuando van juntos</div>
          </div>
        </div>
        {!sameClub && (
          <p className="friend-rival-note">
            Son de clubes distintos: puede que nunca vayan juntos, pero sí pueden competir. En el <strong>Cara a cara</strong> se miden en más de 35
            estadísticas: qué día va cada uno, goles de penal, goles agónicos, remontadas, goleadas, estadios visitados y mucho más.
          </p>
        )}
        <div className="friend-cta">
          <Link className="btn btn-sm" href={duelPath(user.username, friend.username)}>
            ⚔️ Cara a cara: ¿quién es más hincha?
          </Link>
          <Link className="btn btn-ghost btn-sm" href={`/hincha/${encodeURIComponent(friend.username)}`}>
            Ver la Galería de @{friend.username}
          </Link>
          <Link className="btn btn-ghost btn-sm" href="/amigos">
            Todos mis amigos
          </Link>
        </div>
      </section>

      <section className="card stack" aria-labelledby="juntos">
        <h2 id="juntos" className="section-title" style={{ margin: 0 }}>
          Partidos juntos
        </h2>
        {list.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            {sameClub
              ? "Todavía no marcan ningún partido en común. Cuando los dos marquen el mismo partido en «Selección de partidos», aparecerá aquí."
              : "Todavía no coinciden en ningún partido. Si un día van al mismo (un clásico, por ejemplo), aparecerá aquí."}
          </p>
        ) : (
          <div className="stack" style={{ gap: 0 }}>
            {list.map((m) => (
              <MatchRow key={m.id} match={m} highlight={user.clubId} goals={goals.get(m.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
