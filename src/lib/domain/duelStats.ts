/**
 * "Cara a cara" ampliado: muchas estadísticas para picarse con un amigo, aunque sean de clubes distintos
 * y nunca vayan juntos. Lógica pura: recibe los partidos marcados (ya jugados) y sus goles.
 */
import { isPlayed, outcomeFor } from "./stats.ts";
import { pickWinner, type DuelRow } from "./comparar.ts";
import type { Goal, Match } from "./types.ts";

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const DIAS_CORTOS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"] as const;
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;
/** Desde este minuto un gol es "agónico". */
export const LATE_MINUTE = 85;

export interface FanProfile {
  /** Partidos por día de la semana (0 = lunes ... 6 = domingo). */
  byDay: number[];
  /** Partidos por mes (0 = enero). */
  byMonth: number[];
  total: number;
  weekend: number;
  home: number;
  away: number;
  venues: number;
  topVenue: { name: string; count: number } | null;
  /** Solo partidos jugados (con resultado). */
  played: number;
  goalsSeen: number;
  zeroZero: number;
  maxGoals: Match | null;
  penaltiesFor: number;
  penaltiesAgainst: number;
  ownGoalsFor: number;
  lateFor: number;
  lateAgainst: number;
  hatTricks: number;
  bigWins: number;
  bigLosses: number;
  comebacks: number;
  /** Partidos definidos por penales y cuántos ganó su club. */
  shootouts: number;
  shootoutsWon: number;
  cups: number;
  international: number;
}

/** Día de la semana (0 = lunes) de una fecha AAAA-MM-DD, sin depender de la zona horaria. */
export function dayIndex(date: string): number {
  const d = new Date(`${date.slice(0, 10)}T12:00:00Z`).getUTCDay();
  return (d + 6) % 7;
}

/** ¿Su club estuvo abajo en algún momento y terminó ganando? Necesita los minutos de todos los goles. */
export function isComeback(m: Match, goals: Goal[], clubId: string): boolean {
  if (outcomeFor(m, clubId) !== "G") return false;
  const total = (m.homeGoals ?? 0) + (m.awayGoals ?? 0);
  if (goals.length !== total || goals.some((g) => g.minute === null)) return false;
  let diff = 0;
  for (const g of [...goals].sort((x, y) => x.minute! - y.minute!)) {
    diff += g.teamId === clubId ? 1 : -1;
    if (diff < 0) return true;
  }
  return false;
}

export function fanProfile(attended: Match[], goals: Map<string, Goal[]>, clubId: string): FanProfile {
  const p: FanProfile = {
    byDay: Array(7).fill(0), byMonth: Array(12).fill(0), total: attended.length, weekend: 0, home: 0, away: 0, venues: 0, topVenue: null,
    played: 0, goalsSeen: 0, zeroZero: 0, maxGoals: null, penaltiesFor: 0, penaltiesAgainst: 0, ownGoalsFor: 0, lateFor: 0, lateAgainst: 0,
    hatTricks: 0, bigWins: 0, bigLosses: 0, comebacks: 0, shootouts: 0, shootoutsWon: 0, cups: 0, international: 0,
  };
  const venues = new Map<string, number>();
  for (const m of attended) {
    const d = dayIndex(m.date);
    p.byDay[d]++;
    if (d >= 5) p.weekend++;
    p.byMonth[Number(m.date.slice(5, 7)) - 1]++;
    if (m.homeTeamId === clubId) p.home++;
    else if (m.awayTeamId === clubId) p.away++;
    if (m.venueName) venues.set(m.venueName, (venues.get(m.venueName) ?? 0) + 1);
    if (m.competitionKind === "copa" || m.competitionKind === "supercopa") p.cups++;
    if (m.competitionKind === "internacional") p.international++;
    if (!isPlayed(m)) continue;
    p.played++;
    const tg = m.homeGoals! + m.awayGoals!;
    p.goalsSeen += tg;
    if (tg === 0) p.zeroZero++;
    if (!p.maxGoals || tg > p.maxGoals.homeGoals! + p.maxGoals.awayGoals! || (tg === p.maxGoals.homeGoals! + p.maxGoals.awayGoals! && m.date > p.maxGoals.date)) p.maxGoals = m;
    const mine = m.homeTeamId === clubId ? m.homeGoals! - m.awayGoals! : m.awayTeamId === clubId ? m.awayGoals! - m.homeGoals! : null;
    if (mine !== null && mine >= 3) p.bigWins++;
    if (mine !== null && mine <= -3) p.bigLosses++;
    if (m.homePens !== null && m.awayPens !== null && (m.homeTeamId === clubId || m.awayTeamId === clubId)) {
      p.shootouts++;
      const [pf, pa] = m.homeTeamId === clubId ? [m.homePens, m.awayPens] : [m.awayPens, m.homePens];
      if (pf > pa) p.shootoutsWon++;
    }
    const gs = goals.get(m.id) ?? [];
    const byPlayer = new Map<string, number>();
    for (const g of gs) {
      const forUs = g.teamId === clubId;
      if (g.penalty && !g.ownGoal) forUs ? p.penaltiesFor++ : p.penaltiesAgainst++;
      if (g.ownGoal && forUs) p.ownGoalsFor++;
      if (g.minute !== null && g.minute >= LATE_MINUTE) forUs ? p.lateFor++ : p.lateAgainst++;
      if (forUs && !g.ownGoal) byPlayer.set(g.player, (byPlayer.get(g.player) ?? 0) + 1);
    }
    for (const n of byPlayer.values()) if (n >= 3) p.hatTricks++;
    if (isComeback(m, gs, clubId)) p.comebacks++;
  }
  p.venues = venues.size;
  for (const [name, count] of venues) if (!p.topVenue || count > p.topVenue.count) p.topVenue = { name, count };
  return p;
}

/** Índice del máximo (el primero si hay empate), o null si todo es cero. */
export function favorite(values: number[]): number | null {
  let best = -1;
  values.forEach((v, i) => {
    if (v > 0 && (best < 0 || v > values[best])) best = i;
  });
  return best < 0 ? null : best;
}

export interface DuelGroup {
  key: string;
  title: string;
  emoji: string;
  rows: DuelRow[];
}

const dash = "—";
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : null);

export function extraGroups(a: FanProfile, b: FanProfile): DuelGroup[] {
  const num = (key: string, label: string, va: number | null, vb: number | null, better: "alto" | "bajo" | null, suf = ""): DuelRow => ({
    key,
    label,
    a: va === null ? dash : `${va}${suf}`,
    b: vb === null ? dash : `${vb}${suf}`,
    winner: pickWinner(va, vb, better),
    ...(better === "alto" ? { na: va, nb: vb } : {}),
  });
  const info = (key: string, label: string, va: string, vb: string): DuelRow => ({ key, label, a: va, b: vb, winner: null });
  const day = (p: FanProfile) => {
    const i = favorite(p.byDay);
    return i === null ? dash : `${DIAS[i]} (${p.byDay[i]})`;
  };
  const month = (p: FanProfile) => {
    const i = favorite(p.byMonth);
    return i === null ? dash : `${MESES[i][0].toUpperCase()}${MESES[i].slice(1)} (${p.byMonth[i]})`;
  };
  const avg = (p: FanProfile) => (p.played ? Math.round((p.goalsSeen / p.played) * 10) / 10 : null);
  const venue = (p: FanProfile) => (p.topVenue ? `${p.topVenue.name} (${p.topVenue.count})` : dash);
  const maxG = (p: FanProfile) => {
    const m = p.maxGoals;
    return m ? `${m.homeTeamName} ${m.homeGoals}-${m.awayGoals} ${m.awayTeamName}` : dash;
  };
  const played = (p: FanProfile, v: number) => (p.played ? v : null);
  return [
    {
      key: "cuando",
      title: "¿Cuándo va al estadio?",
      emoji: "📅",
      rows: [
        info("dia", "Día favorito", day(a), day(b)),
        num("finde", "Partidos en fin de semana", a.weekend, b.weekend, "alto"),
        num("semana", "Partidos entre semana", a.total - a.weekend, b.total - b.weekend, "alto"),
        num("finde-pct", "% de fin de semana", pct(a.weekend, a.total), pct(b.weekend, b.total), null, "%"),
        info("mes", "Mes favorito", month(a), month(b)),
      ],
    },
    {
      key: "goles",
      title: "Los goles que vio",
      emoji: "⚽",
      rows: [
        num("goles", "Goles vistos (de los dos equipos)", played(a, a.goalsSeen), played(b, b.goalsSeen), "alto"),
        num("promedio", "Promedio de goles por partido", avg(a), avg(b), "alto"),
        num("pen-f", "Goles de penal a favor", played(a, a.penaltiesFor), played(b, b.penaltiesFor), "alto"),
        num("pen-c", "Goles de penal en contra", played(a, a.penaltiesAgainst), played(b, b.penaltiesAgainst), "bajo"),
        num("agonico", `Goles agónicos a favor (${LATE_MINUTE}' o más)`, played(a, a.lateFor), played(b, b.lateFor), "alto"),
        num("agonico-c", `Goles agónicos en contra (${LATE_MINUTE}' o más)`, played(a, a.lateAgainst), played(b, b.lateAgainst), "bajo"),
        num("autogol", "Autogoles del rival a favor", played(a, a.ownGoalsFor), played(b, b.ownGoalsFor), "alto"),
        num("hattrick", "Tripletes de su club", played(a, a.hatTricks), played(b, b.hatTricks), "alto"),
        num("cero", "0-0 que se comió", played(a, a.zeroZero), played(b, b.zeroZero), "bajo"),
        info("max", "El partido con más goles", maxG(a), maxG(b)),
      ],
    },
    {
      key: "emociones",
      title: "Noches de emoción",
      emoji: "🔥",
      rows: [
        num("remontadas", "Remontadas vistas", played(a, a.comebacks), played(b, b.comebacks), "alto"),
        num("goleadas", "Goleadas a favor (3+ goles)", played(a, a.bigWins), played(b, b.bigWins), "alto"),
        num("goleadas-c", "Goleadas en contra (3+ goles)", played(a, a.bigLosses), played(b, b.bigLosses), "bajo"),
        num("penales", "Definiciones a penales", a.shootouts, b.shootouts, "alto"),
        num("penales-g", "Definiciones a penales ganadas", a.shootouts || b.shootouts ? a.shootoutsWon : null, a.shootouts || b.shootouts ? b.shootoutsWon : null, "alto"),
      ],
    },
    {
      key: "donde",
      title: "¿Dónde?",
      emoji: "🏟️",
      rows: [
        num("local", "De local", a.home, b.home, "alto"),
        num("visita", "De visita (más viajero)", a.away, b.away, "alto"),
        num("estadios", "Estadios distintos", a.venues, b.venues, "alto"),
        info("estadio", "Su estadio más visitado", venue(a), venue(b)),
        num("copas", "Partidos de copa", a.cups, b.cups, "alto"),
        num("inter", "Partidos internacionales", a.international, b.international, "alto"),
      ],
    },
  ];
}
