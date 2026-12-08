import Link from "next/link";
import { Jersey } from "@/components/Jersey.tsx";
import { MatchRow } from "@/components/MatchRow.tsx";
import { clubIdentity, clubStyle } from "@/lib/clubTheme.ts";
import { duelRows, duelVerdict, headline, rowTally, type FanSide } from "@/lib/domain/comparar.ts";
import type { Duelo as DueloData } from "@/lib/comparar.ts";
import { formatDate, scoreLine } from "@/components/format.ts";
import { scorersLine } from "@/lib/domain/scorers.ts";
import type { ScorersReport } from "@/lib/domain/scorers.ts";
import { DIAS, DIAS_CORTOS, extraGroups, favorite } from "@/lib/domain/duelStats.ts";
import type { DuelRow } from "@/lib/domain/comparar.ts";

function Side({ fan, club, tag, wins }: { fan: FanSide; club: DueloData["clubA"]; tag: "a" | "b"; wins: boolean }) {
  const id = clubIdentity(club);
  const eff = fan.effectiveness === null ? null : Math.round(fan.effectiveness);
  return (
    <div className={`cmp-side cmp-side-${tag}${wins ? " is-win" : ""}`} style={clubStyle(id)}>
      {wins && <span className="cmp-crown">👑 Gana</span>}
      <Jersey club={id} size={84} />
      <Link href={`/hincha/${encodeURIComponent(fan.username)}`} className="cmp-handle">
        @{fan.username}
      </Link>
      <span className="cmp-club">{fan.clubName}</span>
      <span className="cmp-big" aria-label={eff === null ? "Sin partidos jugados" : `${eff}% de efectividad`}>
        {eff === null ? "—" : eff}
        {eff !== null && <small>%</small>}
      </span>
      <span className="cmp-meta">
        {fan.played} {fan.played === 1 ? "partido" : "partidos"} · {fan.won}G {fan.drawn}E {fan.lost}P
      </span>
      <span className="cmp-verdict-pill">{fan.verdictLabel}</span>
      <span className="cmp-meta cmp-socio">
        Socio N° {String(fan.memberId).padStart(6, "0")} · {fan.tierLabel}
      </span>
    </div>
  );
}

export function DueloHeader({ d }: { d: DueloData }) {
  const v = duelVerdict(d.a, d.b);
  const ea = d.a.effectiveness === null ? null : Math.round(d.a.effectiveness);
  const eb = d.b.effectiveness === null ? null : Math.round(d.b.effectiveness);
  const top = ea === null || eb === null || ea === eb ? null : ea > eb ? "a" : "b";
  const rows = [...duelRows(d.a, d.b), ...extraGroups(d.profileA, d.profileB).flatMap((g) => g.rows)];
  const t = rowTally(rows);
  return (
    <section className="card cmp-hero" aria-labelledby="cmp-title">
      <p className="cmp-kicker">Cara a cara · Mufómetro vs Mufómetro</p>
      <div className="cmp-arena">
        <Side fan={d.a} club={d.clubA} tag="a" wins={top === "a"} />
        <span className="cmp-vs-badge" aria-hidden>
          VS
        </span>
        <Side fan={d.b} club={d.clubB} tag="b" wins={top === "b"} />
      </div>
      <div className="cmp-banner">
        <h1 id="cmp-title" className="cmp-headline">
          {headline(d.a, d.b)}
        </h1>
        <p className="cmp-verdict">
          <strong>{v.title}.</strong> {v.text}
        </p>
        <p className="cmp-tally" aria-label={`Métricas ganadas: ${t.a} a ${t.b}`}>
          <b>{t.a}</b> <span>métricas ganadas</span> <b>{t.b}</b>
        </p>
      </div>
    </section>
  );
}

export function CaraACara({ d }: { d: DueloData }) {
  const rows = duelRows(d.a, d.b);
  const t = rowTally(rows);
  const A = clubStyle(clubIdentity(d.clubA));
  const B = clubStyle(clubIdentity(d.clubB));
  return (
    <section className="card cmp-table-card">
      <h2 className="section-title">Cara a cara</h2>
      <div className="cmp-tape-head">
        <span style={A}>@{d.a.username}</span>
        <span style={B}>@{d.b.username}</span>
      </div>
      <Tape rows={rows} d={d} />
      <p className="muted small" style={{ margin: "12px 0 0" }}>
        Métricas ganadas: @{d.a.username} {t.a} · @{d.b.username} {t.b}. Sin barra no hay ganador. Solo por entretención.
      </p>
    </section>
  );
}

function Tape({ rows, d }: { rows: DuelRow[]; d: DueloData }) {
  const A = clubStyle(clubIdentity(d.clubA));
  const B = clubStyle(clubIdentity(d.clubB));
  return (
    <ul className="cmp-tape">
      {rows.map((r) => {
        const hasBar = r.na != null && r.nb != null && r.na + r.nb > 0;
        const pa = hasBar ? Math.round((r.na! / (r.na! + r.nb!)) * 100) : 0;
        return (
          <li key={r.key} className="cmp-trow">
            <div className="cmp-tlabel">{r.label}</div>
            <div className="cmp-tvals">
              <span className={`cmp-tv${r.winner === "a" ? " cmp-win" : ""}`}>
                {r.winner === "a" && <span className="sr-only">Gana: </span>}
                {r.a}
              </span>
              <span className={`cmp-tv${r.winner === "b" ? " cmp-win" : ""}`}>
                {r.winner === "b" && <span className="sr-only">Gana: </span>}
                {r.b}
              </span>
            </div>
            {hasBar && (
              <div className="cmp-tbar" aria-hidden="true">
                <i className="a" style={{ ...A, width: `${pa}%` }} />
                <i className="b" style={{ ...B, width: `${100 - pa}%` }} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Barras por día de la semana: cuándo va cada uno. */
function Semana({ d }: { d: DueloData }) {
  const A = clubStyle(clubIdentity(d.clubA));
  const B = clubStyle(clubIdentity(d.clubB));
  const pa = d.profileA.byDay, pb = d.profileB.byDay;
  const max = Math.max(1, ...pa, ...pb);
  const fa = favorite(pa), fb = favorite(pb);
  return (
    <div className="cmp-week">
      <p className="muted small" style={{ margin: "0 0 8px" }}>
        {fa === null || fb === null
          ? "Partidos marcados por día de la semana."
          : fa === fb
            ? `Los dos son de ir el ${DIAS[fa].toLowerCase()}.`
            : `@${d.a.username} es de ${DIAS[fa].toLowerCase()} y @${d.b.username} de ${DIAS[fb].toLowerCase()}.`}
      </p>
      <div className="cmp-week-grid" role="img" aria-label={`Partidos por día: @${d.a.username} ${pa.join(", ")}; @${d.b.username} ${pb.join(", ")}`}>
        {DIAS_CORTOS.map((dia, i) => (
          <div key={dia} className="cmp-week-col">
            <div className="cmp-week-bars">
              <i style={{ ...A, height: `${(pa[i] / max) * 100}%` }} title={`@${d.a.username}: ${pa[i]}`}>
                {pa[i] > 0 && <b>{pa[i]}</b>}
              </i>
              <i className="b" style={{ ...B, height: `${(pb[i] / max) * 100}%` }} title={`@${d.b.username}: ${pb[i]}`}>
                {pb[i] > 0 && <b>{pb[i]}</b>}
              </i>
            </div>
            <span className="cmp-week-day">{dia}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Todas las demás estadísticas, por grupos: cuándo va, goles, emociones y dónde. */
export function MasEstadisticas({ d }: { d: DueloData }) {
  const groups = extraGroups(d.profileA, d.profileB);
  const A = clubStyle(clubIdentity(d.clubA));
  const B = clubStyle(clubIdentity(d.clubB));
  return (
    <>
      {groups.map((g) => {
        const t = rowTally(g.rows);
        return (
          <section key={g.key} className="card cmp-table-card" aria-labelledby={`cmp-${g.key}`}>
            <h2 id={`cmp-${g.key}`} className="section-title">
              {g.emoji} {g.title}
            </h2>
            <div className="cmp-tape-head">
              <span style={A}>@{d.a.username} · {t.a}</span>
              <span style={B}>{t.b} · @{d.b.username}</span>
            </div>
            {g.key === "cuando" && <Semana d={d} />}
            <Tape rows={g.rows} d={d} />
          </section>
        );
      })}
      <p className="muted small" style={{ margin: 0 }}>
        Goles de penal, agónicos, tripletes y remontadas salen de los goleadores cargados de cada partido; en partidos sin ese detalle no se cuentan.
      </p>
    </>
  );
}

const MAX_COMMON = 8;

export function EnComun({ d }: { d: DueloData }) {
  const c = d.common;
  return (
    <section className="card">
      <h2 className="section-title">Partidos en común</h2>
      {c.count === 0 ? (
        <p className="muted">
          Todavía no coinciden en ningún partido. Cuando marquen el mismo, aparecerá aquí: «estuvimos en la misma noche».
        </p>
      ) : (
        <>
          <p>
            Estuvieron juntos en la galería en <strong>{c.count}</strong> {c.count === 1 ? "partido" : "partidos"}.
            {c.headToHead &&
              ` De esos, @${d.a.username} se fue feliz en ${c.headToHead.a}, @${d.b.username} en ${c.headToHead.b} y hubo ${c.headToHead.draws} ${c.headToHead.draws === 1 ? "empate" : "empates"}.`}
          </p>
          <div className="cmp-common-highlights">
            {c.sameClub && c.best && <CommonItem title="La mejor noche juntos" item={c.best.match} d={d} />}
            {c.sameClub && c.worst && <CommonItem title="La peor noche juntos" item={c.worst.match} d={d} />}
            {!c.sameClub && c.biggest && <CommonItem title="El partido más abultado" item={c.biggest.match} d={d} />}
          </div>
          <details className="cmp-common-list" open={c.count <= 3}>
            <summary>Ver {c.count === 1 ? "el partido" : `los ${Math.min(c.count, MAX_COMMON)} más recientes`}</summary>
            <div className="cmp-matches">
              {c.matches.slice(0, MAX_COMMON).map((x) => (
                <div key={x.match.id}>
                  <MatchRow match={x.match} goals={d.goals.get(x.match.id)} />
                </div>
              ))}
            </div>
            {c.count > MAX_COMMON && <p className="muted small">…y {c.count - MAX_COMMON} más.</p>}
          </details>
        </>
      )}
    </section>
  );
}

function CommonItem({ title, item: m, d }: { title: string; item: DueloData["common"]["matches"][number]["match"]; d: DueloData }) {
  const goals = d.goals.get(m.id) ?? [];
  const home = scorersLine(goals, m.homeTeamId);
  const away = scorersLine(goals, m.awayTeamId);
  return (
    <div className="cmp-common-item">
      <span className="cmp-kicker">{title}</span>
      <strong>
        {m.homeTeamName} {scoreLine(m)} {m.awayTeamName}
      </strong>
      <span className="muted small">
        {formatDate(m.date)} · {m.competitionName}
      </span>
      {(home || away) && (
        <span className="muted small">
          {[home && `${m.homeTeamName}: ${home}`, away && `${m.awayTeamName}: ${away}`].filter(Boolean).join(" · ")}
        </span>
      )}
    </div>
  );
}

function Pair({ label, name, goals }: { label: string; name: string | null; goals: number | null }) {
  return (
    <div className="cmp-pair">
      <span className="cmp-kicker">{label}</span>
      {name ? (
        <strong>
          {name} <span className="muted">· {goals} {goals === 1 ? "gol" : "goles"}</span>
        </strong>
      ) : (
        <span className="muted">Sin datos de goleadores</span>
      )}
    </div>
  );
}

export function IdolosVerdugos({ d }: { d: DueloData }) {
  const col = (fan: FanSide, s: ScorersReport) => (
    <div className="cmp-idols-col">
      <h3 className="cmp-sub">@{fan.username}</h3>
      <Pair label="Ídolo" name={s.idols[0]?.player ?? null} goals={s.idols[0]?.goals ?? null} />
      <Pair label="Verdugo" name={s.executioners[0]?.player ?? null} goals={s.executioners[0]?.goals ?? null} />
    </div>
  );
  return (
    <section className="card">
      <h2 className="section-title">Ídolos y verdugos</h2>
      <div className="cmp-idols">
        {col(d.a, d.scorersA)}
        {col(d.b, d.scorersB)}
      </div>
    </section>
  );
}
