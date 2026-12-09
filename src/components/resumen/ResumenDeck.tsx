import Link from "next/link";
import type { AlmaGemela, GemeloCalendario } from "@/lib/domain/resumen.ts";
import { DIAS, MESES } from "@/lib/domain/duelStats.ts";
import type { CSSProperties, ReactNode } from "react";
import type { ClubIdentity } from "@/lib/clubTheme.ts";
import type { Resumen } from "@/lib/domain/resumen.ts";
import type { YearLine } from "@/lib/domain/resumen.ts";
import { verdict } from "@/lib/domain/stats.ts";
import { CountUp } from "../CountUp.tsx";
import { Jersey } from "../Jersey.tsx";
import { formatDate, pct } from "../format.ts";
import { OUTCOME_COLOR, plural, REASON_LABEL, resumenTheme, signed } from "./theme.ts";

function Slide({ n, tone = "dark", label, children }: { n: number; tone?: "dark" | "club" | "hi"; label: string; children: ReactNode }) {
  return (
    <section className={`rs-slide rs-${tone}`} style={{ "--i": n } as CSSProperties} aria-label={label}>
      <div className="rs-inner">{children}</div>
      <div className="rs-foot" aria-hidden="true">
        GaluchaStats
      </div>
    </section>
  );
}

const score = (r: { goalsFor: number; goalsAgainst: number }) => `${r.goalsFor}-${r.goalsAgainst}`;

const MONTH_INITIALS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const effColor = (e: number | null) => (e === null ? "#8a8f98" : e >= 60 ? OUTCOME_COLOR.G : e >= 40 ? OUTCOME_COLOR.E : OUTCOME_COLOR.P);

export interface DeckProps {
  username: string;
  club: ClubIdentity;
  clubName: string;
  r: Resumen;
  cta: ReactNode;
  /** Un resumen corto por año con partidos (para la tarjeta "Tus años"). */
  yearly: YearLine[];
  /** Ruta del perfil (p. ej. /hincha/ana): los años enlazan a `${base}/resumen/${año}`. */
  base: string;
  /** Alma gemela de galería (anónima), si hay alguien con 2 o más partidos en común. */
  alma?: AlmaGemela | null;
  /** Gemelo de calendario (anónimo): fue al estadio los mismos días. */
  gemelo?: GemeloCalendario | null;
}

const MES_CORTO = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** El año en 12 mini calendarios: tus días de estadio y, encendidos, los que coincidieron con tu gemelo. */
function YearCalendar({ g }: { g: GemeloCalendario }) {
  const mine = new Set(g.myDates);
  const both = new Set(g.sharedDates);
  return (
    <div className="rs-cal" aria-label={`Calendario ${g.year}: ${g.sharedDates.length} días en común`}>
      {MES_CORTO.map((name, m) => {
        const first = (new Date(Date.UTC(g.year, m, 1)).getUTCDay() + 6) % 7;
        const days = new Date(Date.UTC(g.year, m + 1, 0)).getUTCDate();
        return (
          <div key={m} className="rs-cal-m">
            <span className="rs-cal-name">{name}</span>
            <div className="rs-cal-grid">
              {Array.from({ length: first }, (_, i) => (
                <i key={`b${i}`} className="rs-cal-blank" />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const d = `${g.year}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                return <i key={d} className={both.has(d) ? "rs-cal-d both" : mine.has(d) ? "rs-cal-d me" : "rs-cal-d"} />;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Estilo del resumen (colores del club) para el contenedor que lo muestre. */
export function deckStyle(club: ClubIdentity): CSSProperties {
  const t = resumenTheme(club);
  return { "--rs-bg": t.bg, "--rs-bg-deep": t.bgDeep, "--rs-hi": t.hi, "--rs-hi-ink": t.hiInk } as CSSProperties;
}

/**
 * Las tarjetas "tipo historia" del resumen anual (cada una con un solo mensaje), listas para el visor a pantalla completa
 * o para la cuadrícula de la página. Devuelve los nodos y un nombre corto de cada una.
 */
export function buildSlides({ username, club, clubName, r, cta, yearly, base, alma, gemelo }: DeckProps): { nodes: ReactNode[]; labels: string[] } {
  const v = verdict(r.record);
  const mo = r.matchOfYear;
  const nodes: ReactNode[] = [];
  const labels: string[] = [];
  let n = 0;
  const add = (label: string, node: ReactNode) => {
    nodes.push(node);
    labels.push(label);
  };

  add(
    "Portada",
    <Slide key="portada" n={n++} tone="club" label="Portada">
      <p className="rs-eyebrow">Tu Wrapped · en la galería</p>
      <h2 className="rs-year">{r.year}</h2>
      <div className="rs-jersey">
        <Jersey club={club} size={120} number="12" />
      </div>
      <p className="rs-handle">@{username}</p>
      <p className="rs-pill">{r.title.label}</p>
    </Slide>,
  );

  add(
    "Cuántas veces fuiste",
    <Slide key="veces" n={n++} tone="hi" label="Cuántas veces fuiste">
      <p className="rs-eyebrow">Este año fuiste</p>
      <p className="rs-big">
        <CountUp value={r.played} />
      </p>
      <p className="rs-h">{r.played === 1 ? "vez a la galería" : "veces a la galería"}</p>
      <p className="rs-line">
        {r.first && r.last && r.first.match.id !== r.last.match.id
          ? `Del ${formatDate(r.first.match.date)} al ${formatDate(r.last.match.date)}, con ${clubName}.`
          : r.first
            ? `Tu partido fue el ${formatDate(r.first.match.date)}, con ${clubName}.`
            : ""}
      </p>
      {r.previous && (
        <p className="rs-chip">
          {r.previous.deltaPlayed === 0 ? `Los mismos que en ${r.previous.year}` : `${signed(r.previous.deltaPlayed)} que en ${r.previous.year}`}
        </p>
      )}
    </Slide>,
  );

  if (r.busiestMonth) {
    const max = Math.max(...r.byMonth, 1);
    add(
      "Mes a mes",
      <Slide key="meses" n={n++} label="Tu año mes a mes">
        <p className="rs-eyebrow">Tu año, mes a mes</p>
        <div className="rs-months" role="img" aria-label={`Partidos por mes: ${r.byMonth.join(", ")}`}>
          {r.byMonth.map((c, i) => (
            <div key={i} className={i + 1 === r.busiestMonth!.month ? "on" : undefined}>
              <b>{c || ""}</b>
              <em>
                <i style={{ height: `${c === 0 ? 3 : 10 + (c / max) * 90}%`, animationDelay: `${i * 45}ms` }} />
              </em>
              <span>{MONTH_INITIALS[i]}</span>
            </div>
          ))}
        </div>
        <p className="rs-k" style={{ marginTop: 14 }}>
          Tu mes
        </p>
        <p className="rs-month rs-hl">{r.busiestMonth.name}</p>
        <p className="rs-line">{plural(r.busiestMonth.count, "partido", "partidos")} en tu mes más cancherito.</p>
      </Slide>,
    );
  }

  add(
    "Tu balance",
    <Slide key="balance" n={n++} label="Tu balance">
      <p className="rs-eyebrow">Tu balance</p>
      <div className="rs-geps">
        {([["G", r.record.won, "Ganados"], ["E", r.record.drawn, "Empates"], ["P", r.record.lost, "Perdidos"]] as const).map(([k, val, lab]) => (
          <div key={k} className="rs-gep" style={{ "--c": OUTCOME_COLOR[k] } as CSSProperties}>
            <span className="rs-gep-n">
              <CountUp value={val} />
            </span>
            <span className="rs-k">{lab}</span>
          </div>
        ))}
      </div>
      <div className="rs-bar" role="img" aria-label={`${r.record.won} ganados, ${r.record.drawn} empates, ${r.record.lost} perdidos`}>
        <i style={{ flexGrow: r.record.won, background: OUTCOME_COLOR.G }} />
        <i style={{ flexGrow: r.record.drawn, background: OUTCOME_COLOR.E }} />
        <i style={{ flexGrow: r.record.lost, background: OUTCOME_COLOR.P }} />
      </div>
      {r.goalsSeenFor + r.goalsSeenAgainst > 0 && (
        <p className="rs-line">
          Viste {plural(r.goalsSeenFor, "gol", "goles")} de tu club y {r.goalsSeenAgainst} en contra.
        </p>
      )}
    </Slide>,
  );

  add(
    "Mufómetro",
    <Slide key="mufo" n={n++} tone="club" label="Tu Mufómetro">
      <p className="rs-eyebrow">Mufómetro {r.year}</p>
      <p className="rs-big rs-big-md">{r.effectiveness === null ? "—" : <CountUp value={Math.round(r.effectiveness)} suffix="%" />}</p>
      {r.played >= 5 ? <p className="rs-pill">{v.label}</p> : <p className="rs-line">Con 5 partidos o más el Mufómetro te da veredicto.</p>}
      {r.previous && r.previous.deltaEffectiveness !== null && Math.abs(r.previous.deltaEffectiveness) >= 1 && (
        <p className="rs-chip">{`${signed(r.previous.deltaEffectiveness)} pts de efectividad vs ${r.previous.year}`}</p>
      )}
    </Slide>,
  );

  if (mo) {
    add(
      "Partido del año",
      <Slide key="partido" n={n++} label="Tu partido del año">
        <p className="rs-eyebrow">Tu partido del año</p>
        <p className="rs-chip rs-chip-solid">{REASON_LABEL[mo.reason]}</p>
        <p className="rs-team">{mo.match.homeTeamName}</p>
        <p className="rs-score" style={{ color: OUTCOME_COLOR[mo.outcome] }}>
          {mo.match.homeGoals}-{mo.match.awayGoals}
        </p>
        <p className="rs-team">{mo.match.awayTeamName}</p>
        <p className="rs-line">
          {formatDate(mo.match.date)} · {mo.match.competitionName}
          {mo.match.homePens !== null ? ` · penales ${mo.match.homePens}-${mo.match.awayPens}` : ""}
        </p>
      </Slide>,
    );
  }

  if (r.bestWin || r.worstLoss) {
    add(
      "Lo mejor y lo peor",
      <Slide key="mejorpeor" n={n++} label="Lo mejor y lo peor">
        <p className="rs-eyebrow">Lo mejor y lo peor</p>
        {r.bestWin ? (
          <div className="rs-duo" style={{ "--c": OUTCOME_COLOR.G } as CSSProperties}>
            <span className="rs-k">Mejor victoria</span>
            <strong className="rs-duo-score">{score(r.bestWin)}</strong>
            <span className="rs-duo-match">
              {r.bestWin.match.homeTeamName} - {r.bestWin.match.awayTeamName}
            </span>
            <span className="rs-k">{formatDate(r.bestWin.match.date)}</span>
          </div>
        ) : (
          <p className="rs-line">Este año no viste ganar a tu club. Ya vendrá.</p>
        )}
        {r.worstLoss ? (
          <div className="rs-duo" style={{ "--c": OUTCOME_COLOR.P } as CSSProperties}>
            <span className="rs-k">Peor derrota</span>
            <strong className="rs-duo-score">{score(r.worstLoss)}</strong>
            <span className="rs-duo-match">
              {r.worstLoss.match.homeTeamName} - {r.worstLoss.match.awayTeamName}
            </span>
            <span className="rs-k">{formatDate(r.worstLoss.match.date)}</span>
          </div>
        ) : (
          <p className="rs-line">Y no viste perder a tu club. Cábala pura.</p>
        )}
      </Slide>,
    );
  }

  if (r.idol || r.executioner) {
    add(
      "Ídolo y verdugo",
      <Slide key="idolo" n={n++} tone="hi" label="Tu ídolo y tu verdugo">
        <p className="rs-eyebrow">Goles que viste: {r.goalsSeenFor + r.goalsSeenAgainst}</p>
        {r.idol && (
          <div className="rs-duo" style={{ "--c": OUTCOME_COLOR.G } as CSSProperties}>
            <span className="rs-k">Tu ídolo del año</span>
            <strong className="rs-name">{r.idol.player}</strong>
            <span className="rs-duo-match">{plural(r.idol.goals, "gol", "goles")} que viste</span>
          </div>
        )}
        {r.executioner && (
          <div className="rs-duo" style={{ "--c": OUTCOME_COLOR.P } as CSSProperties}>
            <span className="rs-k">Tu verdugo del año</span>
            <strong className="rs-name">{r.executioner.player}</strong>
            <span className="rs-duo-match">{plural(r.executioner.goals, "gol", "goles")} contra tu club</span>
          </div>
        )}
      </Slide>,
    );
  }

  if (r.streak) {
    add(
      "Tu racha",
      <Slide key="racha" n={n++} label="Tu racha">
        <p className="rs-eyebrow">Tu mejor racha</p>
        <p className="rs-big">
          <CountUp value={r.streak.length} />
        </p>
        <p className="rs-h">
          {r.streak.kind === "wins" ? "victorias seguidas" : r.streak.length === 1 ? "partido sin perder" : "partidos sin perder"}
        </p>
        <div className="rs-seq" role="img" aria-label={`Resultados del año: ${r.sequence.join(", ")}`}>
          {r.sequence.slice(0, 40).map((o, i) => (
            <i key={i} style={{ background: OUTCOME_COLOR[o] }} />
          ))}
        </div>
        <p className="rs-line">
          {r.longestWinless >= 4 ? `También aguantaste ${r.longestWinless} partidos sin ganar. Eso es fe.` : "Cada cuadrito es un partido, en orden."}
        </p>
      </Slide>,
    );
  }

  if (r.topVenue || r.topRival) {
    add(
      "Tu casa y tu rival",
      <Slide key="casa" n={n++} tone="hi" label="Tu casa y tu rival">
        <p className="rs-eyebrow">Tu casa y tu rival</p>
        {r.topVenue && (
          <div className="rs-duo" style={{ "--c": "currentColor" } as CSSProperties}>
            <span className="rs-k">Tu estadio del año</span>
            <strong className="rs-name">{r.topVenue.name}</strong>
            <span className="rs-duo-match">
              {plural(r.topVenue.count, "vez", "veces")}
              {r.topVenue.distinct > 1 ? ` · pisaste ${r.topVenue.distinct} estadios distintos` : ""}
            </span>
          </div>
        )}
        {r.topRival && (
          <div className="rs-duo" style={{ "--c": "currentColor" } as CSSProperties}>
            <span className="rs-k">El rival que más viste</span>
            <strong className="rs-name">{r.topRival.name}</strong>
            <span className="rs-duo-match">{plural(r.topRival.count, "vez", "veces")} en la galería</span>
          </div>
        )}
      </Slide>,
    );
  }

  if (yearly.length > 1) {
    const shown = yearly.slice(0, 7);
    const max = Math.max(...shown.map((y) => y.played), 1);
    add(
      "Tus años",
      <Slide key="anios" n={n++} label="Tus años">
        <p className="rs-eyebrow">Tus años en la galería</p>
        <div className="rs-yrs">
          {shown.map((y) => (
            <Link key={y.year} href={`${base}/resumen/${y.year}`} scroll={false} className={y.year === r.year ? "rs-yr on" : "rs-yr"}>
              <span className="rs-yr-y">{y.year}</span>
              <span className="rs-yr-track">
                <i style={{ width: `${Math.max(8, (y.played / max) * 100)}%`, background: effColor(y.effectiveness) }} />
              </span>
              <span className="rs-yr-n">{y.played}</span>
              <span className="rs-yr-e">{y.effectiveness === null ? "—" : `${Math.round(y.effectiveness)}%`}</span>
            </Link>
          ))}
        </div>
        <p className="rs-line">Toca un año para ver su Wrapped. El largo de la barra son los partidos; el color, el Mufómetro.</p>
      </Slide>,
    );
  }

  if (alma) {
    add(
      "Tu alma gemela",
      <Slide key="alma" n={n++} tone="dark" label="Tu alma gemela de galería">
        <p className="rs-eyebrow">Tu alma gemela de galería</p>
        <p className="rs-soul" aria-hidden="true">
          <span>🧍</span>
          <span className="rs-soul-heart">♥</span>
          <span>🧍</span>
        </p>
        <p className="rs-h">
          Hay un hincha {alma.sameClub ? "de tu mismo club" : "de otro club"} que estuvo en{" "}
          <b className="rs-soul-n">
            {alma.shared} de tus {alma.played}
          </b>{" "}
          partidos
        </p>
        <p className="rs-chip">{alma.pct}% de coincidencia</p>
        <p className="rs-line">
          Cuando están los dos, {clubName} va {alma.record.won}G-{alma.record.drawn}E-{alma.record.lost}P
          {alma.effectiveness === null ? "" : ` (${Math.round(alma.effectiveness)}%)`}. Todo empezó el {formatDate(alma.first.date)} vs {alma.first.rival}.
        </p>
        <p className="rs-line rs-soul-q">¿Quién será? 👀 No te decimos el nombre: búscalo en la próxima.</p>
      </Slide>,
    );
  }

  if (gemelo) {
    const sameDay = gemelo.myDay === gemelo.theirDay;
    const sameMonth = gemelo.myMonth === gemelo.theirMonth;
    add(
      "Tu gemelo de calendario",
      <Slide key="gemelo" n={n++} tone="dark" label="Tu gemelo de calendario">
        <p className="rs-eyebrow">Tu gemelo de calendario</p>
        <p className="rs-h">
          Un hincha {gemelo.sameClub ? "de tu club" : "de otro club"} fue al estadio{" "}
          <b className="rs-soul-n">los mismos {gemelo.sharedDates.length} días</b> que tú
        </p>
        <YearCalendar g={gemelo} />
        <p className="rs-cal-key">
          <span><i className="rs-cal-d me" /> tus días</span>
          <span><i className="rs-cal-d both" /> los dos</span>
        </p>
        <p className="rs-chip">
          {gemelo.sameMatch === 0
            ? "Siempre en estadios distintos"
            : gemelo.sameMatch >= gemelo.sharedDates.length
              ? "Siempre en el mismo partido"
              : `${gemelo.sameMatch} en el mismo partido, ${gemelo.sharedDates.length - gemelo.sameMatch} en otro estadio`}
        </p>
        <p className="rs-line">
          {sameDay ? `Los dos son de ${DIAS[gemelo.myDay].toLowerCase()}` : `Tú eres de ${DIAS[gemelo.myDay].toLowerCase()}; tu gemelo, de ${DIAS[gemelo.theirDay].toLowerCase()}`}
          {sameMonth ? ` y su mes es ${MESES[gemelo.myMonth]}, igual que el tuyo.` : `. Tu mes fue ${MESES[gemelo.myMonth]}; el suyo, ${MESES[gemelo.theirMonth]}.`}
        </p>
        <p className="rs-line rs-soul-q">{sameDay && sameMonth ? "Mismo día, mismo mes… ¿coincidencia? 👀" : "¿Coincidencia? 👀"}</p>
      </Slide>,
    );
  }

  const idxYear = yearly.findIndex((y) => y.year === r.year);
  const newer = idxYear > 0 ? yearly[idxYear - 1].year : null;
  const older = idxYear >= 0 && idxYear < yearly.length - 1 ? yearly[idxYear + 1].year : null;
  add(
    "Cierre",
    <Slide key="cierre" n={n++} tone="club" label="Cierre">
      <p className="rs-eyebrow">Te dicen</p>
      <p className="rs-title">{r.title.label}</p>
      <p className="rs-line">{r.title.blurb}</p>
      <p className="rs-h" style={{ marginTop: 18 }}>
        ¿Y tu año?
      </p>
      <div className="rs-cta">{cta}</div>
      {(newer || older) && (
        <div className="rs-nextyear">
          {older && (
            <Link className="rs-yr-btn" href={`${base}/resumen/${older}`} scroll={false}>
              ‹ {older}
            </Link>
          )}
          {newer && (
            <Link className="rs-yr-btn" href={`${base}/resumen/${newer}`} scroll={false}>
              {newer} ›
            </Link>
          )}
        </div>
      )}
    </Slide>,
  );

  return { nodes, labels };
}

/** Cuadrícula normal de tarjetas (la página sin el visor de historias). */
export function ResumenDeck(props: DeckProps) {
  return (
    <div className="rs-deck" style={deckStyle(props.club)}>
      {buildSlides(props).nodes}
    </div>
  );
}

export function CtaCrear() {
  return (
    <Link className="btn rs-btn" href="/registro">
      Crear mi Galería
    </Link>
  );
}
