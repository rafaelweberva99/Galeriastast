import { Paged, PagedTable } from "@/components/Paged.tsx";
import Link from "next/link";
import { clubIdentity, clubStyle, fansLabel } from "@/lib/clubTheme.ts";
import { Jersey } from "@/components/Jersey.tsx";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db/client.ts";
import { decidedOutcome, effectiveness, involves, recordFor } from "@/lib/domain/stats.ts";
import { listAllClubMatches } from "@/lib/repo/matches.ts";
import { getTeam, listClubs, listRivalries } from "@/lib/repo/teams.ts";
import { goalsForClubCached } from "@/lib/repo/goals.ts";
import { scorersSeen } from "@/lib/domain/scorers.ts";
import { ScorersSection } from "@/components/ScorersSection.tsx";
import { BuyTickets } from "@/components/BuyTickets.tsx";
import { pct, recordLine, scoreLine } from "@/components/format.ts";
import { RecordBar } from "@/components/RecordBar.tsx";
import { isVisibleClub } from "@/lib/mvp.ts";
import { currentUser } from "@/lib/auth.ts";
import { isAdmin } from "@/lib/admin.ts";

type Params = Promise<{ id: string }>;

const OUTCOME_LABEL = { G: "Ganada", E: "Empate", P: "Perdida" } as const;

export async function generateMetadata({ params }: { params: Params }) {
  const team = await getTeam(await getDb(), (await params).id);
  if (!team || !isVisibleClub(team.id)) return { title: "Club · GaluchaStats" };
  const title = `${team.name} · historial y estadísticas · GaluchaStats`;
  const description = `Todos los partidos de ${team.shortName} desde 1997, goleadores y el Mufómetro: ¿eres cábala o yeta cuando vas al estadio?`;
  const images = [{ url: `/estadisticas/${team.id}/imagen`, width: 1200, height: 630, alt: team.name }];
  return {
    title,
    description,
    openGraph: { title, description, images, type: "website" as const },
    twitter: { card: "summary_large_image" as const, title, description, images: images.map((i) => i.url) },
  };
}

export default async function ClubPage({ params }: { params: Params }) {
  const { id } = await params;
  const db = await getDb();
  const club = await getTeam(db, id);
  if (!club || (!isVisibleClub(club.id) && !isAdmin(await currentUser()))) notFound();
  const matches = await listAllClubMatches(db, club.id);
  const record = recordFor(matches, club.id);
  const seasons = [...new Set(matches.map((m) => m.season))].sort((a, b) => b - a);
  const finals = matches.filter((m) => m.isFinal);
  const identity = clubIdentity(club);
  const [clubGoals, clubs] = await Promise.all([goalsForClubCached(db, club.id), listClubs(db)]);
  const scorers = scorersSeen(matches, clubGoals, club.id);
  const rivalries = (await listRivalries(db)).filter((r) => r.teamA === club.id || r.teamB === club.id);

  return (
    <div className="stack" style={clubStyle(identity) as React.CSSProperties}>
      <div className="club-banner row">
        <Jersey club={identity} size={84} />
        <div>
          <div className="small">{[identity.alias, identity.stadium ?? club.city].filter(Boolean).join(" · ")}</div>
          <h1>{club.name}</h1>
          <span className="muted">
            <Link href={`/rankings/${club.id}`}>Ranking de {fansLabel(identity)}</Link> ·{" "}
            <Link href={`/estadisticas/${club.id}`}>Estadísticas de la hinchada</Link>
          </span>
          <div>
            <BuyTickets clubId={club.id} />
          </div>
        </div>
      </div>

      <section className="grid grid-4 club-stats">
        <div className="card stat">
          <span className="stat-value">{record.played}</span>
          <span className="stat-label">partidos registrados</span>
        </div>
        <div className="card stat">
          <span className="stat-value">{pct(effectiveness(record))}</span>
          <span className="stat-label">efectividad histórica</span>
        </div>
        <div className="card stat">
          <span className="stat-value sm">{recordLine(record)}</span>
          <RecordBar record={record} />
        </div>
        <div className="card stat">
          <span className="stat-value">
            {record.goalsFor}-{record.goalsAgainst}
          </span>
          <span className="stat-label">goles a favor / en contra</span>
        </div>
      </section>

      <section className="grid grid-2 club-duo">
        <div className="card">
          <h2 className="section-title">Clásicos (historial completo)</h2>
          {rivalries.length === 0 && <p className="muted">Sin clásicos registrados.</p>}
          {rivalries.map((r) => {
            const rival = r.teamA === club.id ? r.teamB : r.teamA;
            const rec = recordFor(matches.filter((m) => involves(m, rival)), club.id);
            return (
              <div key={r.id} style={{ marginBottom: 12 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong>{r.name}</strong>
                  <span className="muted small">
                    {rec.played} PJ · {recordLine(rec)} · {pct(effectiveness(rec))}
                  </span>
                </div>
                <RecordBar record={rec} />
              </div>
            );
          })}
        </div>
        <div className="card">
          <h2 className="section-title">Finales</h2>
          {finals.length === 0 && <p className="muted">Sin finales registradas.</p>}
          <Paged>
          {finals.map((m) => {
            const o = decidedOutcome(m, club.id);
            return (
              <div key={m.id} className="final-row">
                <span>
                  {m.homeTeamName} {scoreLine(m)} {m.awayTeamName}
                  <span className="muted small"> · {m.tournament}</span>
                </span>
                {o && <span className={`pill ${o}`}>{OUTCOME_LABEL[o]}</span>}
              </div>
            );
          })}
          </Paged>
        </div>
      </section>

      <ScorersSection report={scorers} clubId={club.id} clubs={clubs} perspective="club" />

      <section className="card">
        <h2 className="section-title">Por temporada</h2>
        <PagedTable
          head={
            <thead>
              <tr>
                <th>Año</th>
                <th className="num">PJ</th>
                <th className="num">G-E-P</th>
                <th className="num">Goles</th>
                <th className="num">Efect.</th>
              </tr>
            </thead>
          }
        >
              {seasons.map((s) => {
                const r = recordFor(matches.filter((m) => m.season === s), club.id);
                return (
                  <tr key={s}>
                    <td>{s}</td>
                    <td className="num">{r.played}</td>
                    <td className="num">
                      {r.won}-{r.drawn}-{r.lost}
                    </td>
                    <td className="num">
                      {r.goalsFor}-{r.goalsAgainst}
                    </td>
                    <td className="num">{pct(effectiveness(r))}</td>
                  </tr>
                );
              })}
        </PagedTable>
      </section>
    </div>
  );
}
