import { decidedOutcome, involves, isPlayed, outcomeFor } from "./stats.ts";
import type { AttendedMatch, Goal, Rivalry } from "./types.ts";

/**
 * Medallas desbloqueables del hincha: hitos que se ganan yendo a la galería (primera final, primera victoria
 * internacional, ganar el clásico, etc.). Todo se calcula con los partidos ya jugados a los que fue, en orden.
 */
export type MedallaGrupo = "debut" | "finales" | "clasicos" | "resultados" | "viajero" | "aguante";

export const MEDALLA_GRUPOS: { key: MedallaGrupo; label: string }[] = [
  { key: "debut", label: "Primeros pasos" },
  { key: "finales", label: "Copas y finales" },
  { key: "clasicos", label: "Clásicos" },
  { key: "resultados", label: "Resultados épicos" },
  { key: "viajero", label: "Viajero" },
  { key: "aguante", label: "Aguante" },
];

export interface Medalla {
  id: string;
  grupo: MedallaGrupo;
  icon: string;
  title: string;
  desc: string;
  got: boolean;
  /** Partido con el que se desbloqueó. */
  match?: { id: string; date: string; label: string };
  /** Avance para las medallas de cantidad. */
  progress?: { have: number; need: number };
  /** Medalla difícil (se dibuja con brillo). */
  especial?: boolean;
}

interface Def {
  id: string;
  grupo: MedallaGrupo;
  icon: string;
  title: string;
  desc: string;
  especial?: boolean;
}

function label(m: AttendedMatch): string {
  const score = isPlayed(m) ? ` ${m.homeGoals}-${m.awayGoals}` : "";
  const pens = m.homePens !== null && m.awayPens !== null ? ` (${m.homePens}-${m.awayPens} pen.)` : "";
  return `${m.homeTeamName}${score} ${m.awayTeamName}${pens}`;
}

/** Diferencia de goles a favor del club (null si no se jugó). */
function diff(m: AttendedMatch, clubId: string): number | null {
  if (!isPlayed(m)) return null;
  const d = m.homeGoals! - m.awayGoals!;
  return m.homeTeamId === clubId ? d : -d;
}

/** ¿El club iba perdiendo en algún momento y terminó ganando? (necesita los goles con minuto). */
function isComeback(m: AttendedMatch, clubId: string, goals: Goal[] | undefined): boolean {
  if (!goals?.length || outcomeFor(m, clubId) !== "G") return false;
  const timed = goals.filter((g) => g.minute !== null);
  if (timed.length !== goals.length) return false;
  let score = 0;
  for (const g of [...timed].sort((a, b) => a.minute! - b.minute!)) {
    score += g.teamId === clubId ? 1 : -1;
    if (score < 0) return true;
  }
  return false;
}

const isClasico = (m: AttendedMatch, clubId: string, rivals: Set<string>) =>
  rivals.has(m.homeTeamId === clubId ? m.awayTeamId : m.homeTeamId);

export function computeMedallas(
  attended: AttendedMatch[],
  clubId: string,
  rivalries: Rivalry[],
  goals: Map<string, Goal[]> = new Map(),
): Medalla[] {
  const ms = attended.filter((m) => involves(m, clubId) && isPlayed(m)).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const rivals = new Set(rivalries.flatMap((r) => (r.teamA === clubId ? [r.teamB] : r.teamB === clubId ? [r.teamA] : [])));
  const win = (m: AttendedMatch) => outcomeFor(m, clubId) === "G";
  const finalWin = (m: AttendedMatch) => decidedOutcome(m, clubId) === "G";
  const away = (m: AttendedMatch) => m.awayTeamId === clubId;
  const clasico = (m: AttendedMatch) => isClasico(m, clubId, rivals);
  const out: Medalla[] = [];

  /** Medalla que se gana con el primer partido que cumple `test`. */
  const first = (d: Def, test: (m: AttendedMatch) => boolean) => {
    const m = ms.find(test);
    out.push({ ...d, got: !!m, match: m ? { id: m.id, date: m.date, label: label(m) } : undefined });
  };
  /** Medalla que se gana al llegar a `need` partidos que cumplen `test` (se guarda el partido que la desbloqueó). */
  const count = (d: Def, need: number, test: (m: AttendedMatch) => boolean) => {
    const hits = ms.filter(test);
    const m = hits[need - 1];
    out.push({ ...d, got: !!m, match: m ? { id: m.id, date: m.date, label: label(m) } : undefined, progress: { have: Math.min(hits.length, need), need } });
  };
  /** Medalla por cantidad de cosas distintas (estadios, rivales, temporadas...). */
  const distinct = (d: Def, need: number, key: (m: AttendedMatch) => string | null) => {
    const seen = new Set<string>();
    let at: AttendedMatch | undefined;
    for (const m of ms) {
      const k = key(m);
      if (k === null || seen.has(k)) continue;
      seen.add(k);
      if (seen.size === need) at = m;
    }
    out.push({ ...d, got: !!at, match: at ? { id: at.id, date: at.date, label: label(at) } : undefined, progress: { have: Math.min(seen.size, need), need } });
  };
  /** Medalla por racha de partidos seguidos (de los que fue) que cumplen `test`. */
  const streak = (d: Def, need: number, test: (m: AttendedMatch) => boolean, pool: AttendedMatch[] = ms) => {
    let run = 0;
    let best = 0;
    let at: AttendedMatch | undefined;
    for (const m of pool) {
      run = test(m) ? run + 1 : 0;
      best = Math.max(best, run);
      if (!at && run >= need) at = m;
    }
    out.push({ ...d, got: !!at, match: at ? { id: at.id, date: at.date, label: label(at) } : undefined, progress: { have: Math.min(best, need), need } });
  };

  // Primeros pasos
  first({ id: "debut", grupo: "debut", icon: "🎟️", title: "Debut en la galería", desc: "Tu primer partido registrado." }, () => true);
  first({ id: "primer-gol", grupo: "debut", icon: "⚽", title: "Primer grito de gol", desc: "Ver a tu equipo hacer un gol." }, (m) => (m.homeTeamId === clubId ? m.homeGoals! : m.awayGoals!) > 0);
  first({ id: "primera-victoria", grupo: "debut", icon: "✅", title: "Primera victoria", desc: "Ver ganar a tu equipo." }, win);
  first({ id: "primera-visita", grupo: "debut", icon: "🚌", title: "Primera visita", desc: "Acompañar a tu equipo de visita." }, away);
  first({ id: "victoria-visita", grupo: "debut", icon: "🛣️", title: "Ganar de visita", desc: "Ver ganar a tu equipo fuera de casa." }, (m) => away(m) && win(m));
  first({ id: "infiltrado", grupo: "debut", icon: "🕶️", title: "Infiltrado", desc: "Ir a un partido desde la galería rival." }, (m) => m.mode === "infiltrado");

  // Copas y finales
  first({ id: "primer-copa", grupo: "finales", icon: "🏆", title: "Noche de copa", desc: "Tu primer partido de copa nacional." }, (m) => m.competitionKind === "copa");
  first({ id: "primer-internacional", grupo: "finales", icon: "🌎", title: "Noche internacional", desc: "Tu primer partido internacional." }, (m) => m.competitionKind === "internacional");
  first({ id: "victoria-internacional", grupo: "finales", icon: "🌍", title: "Primera victoria internacional", desc: "Ver ganar a tu equipo en un torneo internacional." }, (m) => m.competitionKind === "internacional" && win(m));
  first({ id: "supercopa", grupo: "finales", icon: "⭐", title: "Supercopa", desc: "Ir a una Supercopa." }, (m) => m.competitionKind === "supercopa");
  first({ id: "primera-final", grupo: "finales", icon: "🎬", title: "Primera final", desc: "Estar en la galería en una final." }, (m) => m.isFinal);
  first({ id: "final-ganada", grupo: "finales", icon: "🥇", title: "Campeón en la galería", desc: "Ver a tu equipo ganar una final.", especial: true }, (m) => m.isFinal && finalWin(m));
  first({ id: "final-clasico", grupo: "finales", icon: "⚔️", title: "Final contra el clásico rival", desc: "Ir a una final contra tu clásico rival." }, (m) => m.isFinal && clasico(m));
  first({ id: "final-clasico-ganada", grupo: "finales", icon: "👑", title: "Campeón ante el clásico", desc: "Ganar una final contra tu clásico rival.", especial: true }, (m) => m.isFinal && clasico(m) && finalWin(m));
  first({ id: "penales", grupo: "finales", icon: "🧤", title: "Infarto en los penales", desc: "Ver a tu equipo ganar una definición a penales." }, (m) => outcomeFor(m, clubId) === "E" && finalWin(m));
  count({ id: "bicampeon", grupo: "finales", icon: "🏅", title: "Bicampeón", desc: "Ver a tu equipo ganar 2 finales." }, 2, (m) => m.isFinal && finalWin(m));
  count({ id: "tricampeon", grupo: "finales", icon: "🎖️", title: "Tricampeón", desc: "Ver a tu equipo ganar 3 finales.", especial: true }, 3, (m) => m.isFinal && finalWin(m));
  count({ id: "noches-intl", grupo: "finales", icon: "✈️", title: "Copero", desc: "10 partidos internacionales." }, 10, (m) => m.competitionKind === "internacional");

  // Clásicos (solo si el club tiene clásico)
  if (rivals.size) {
    first({ id: "primer-clasico", grupo: "clasicos", icon: "🔥", title: "Primer clásico", desc: "Ir a tu primer clásico." }, clasico);
    first({ id: "clasico-ganado", grupo: "clasicos", icon: "💪", title: "Ganar el clásico", desc: "Ver a tu equipo ganar un clásico." }, (m) => clasico(m) && win(m));
    first({ id: "clasico-visita", grupo: "clasicos", icon: "🏴", title: "Clásico ganado de visita", desc: "Ganar el clásico en cancha ajena." }, (m) => clasico(m) && away(m) && win(m));
    first({ id: "clasico-goleada", grupo: "clasicos", icon: "🌪️", title: "Paliza en el clásico", desc: "Ganar un clásico por 3 o más goles.", especial: true }, (m) => clasico(m) && (diff(m, clubId) ?? 0) >= 3);
    count({ id: "clasicos-10", grupo: "clasicos", icon: "📣", title: "Clasiquero", desc: "Ir a 10 clásicos." }, 10, clasico);
    count({ id: "clasico-dueno", grupo: "clasicos", icon: "🦁", title: "Dueño del clásico", desc: "Ver 5 clásicos ganados." }, 5, (m) => clasico(m) && win(m));
    streak({ id: "clasico-racha", grupo: "clasicos", icon: "🧔", title: "Paternidad", desc: "3 clásicos seguidos sin perder (de los que fuiste)." }, 3, (m) => outcomeFor(m, clubId) !== "P", ms.filter(clasico));
  }

  // Resultados épicos
  first({ id: "goleada", grupo: "resultados", icon: "🎉", title: "Goleada", desc: "Ganar por 3 o más goles." }, (m) => (diff(m, clubId) ?? 0) >= 3);
  first({ id: "manito", grupo: "resultados", icon: "🖐️", title: "La manito", desc: "Ganar por 5 o más goles.", especial: true }, (m) => (diff(m, clubId) ?? 0) >= 5);
  first({ id: "festival", grupo: "resultados", icon: "🎆", title: "Festival de goles", desc: "Un partido con 6 o más goles." }, (m) => m.homeGoals! + m.awayGoals! >= 6);
  first({ id: "remontada", grupo: "resultados", icon: "🔁", title: "Remontada", desc: "Ganar un partido que se iba perdiendo." }, (m) => isComeback(m, clubId, goals.get(m.id)));
  first({ id: "cero-cero", grupo: "resultados", icon: "🥱", title: "El 0 a 0", desc: "Aguantar un 0-0 completo." }, (m) => m.homeGoals === 0 && m.awayGoals === 0);
  first({ id: "valla-invicta-visita", grupo: "resultados", icon: "🧱", title: "Muralla de visita", desc: "Ganar de visita sin recibir goles." }, (m) => away(m) && win(m) && (m.homeTeamId === clubId ? m.awayGoals : m.homeGoals) === 0);
  streak({ id: "racha-3", grupo: "resultados", icon: "📈", title: "En racha", desc: "3 victorias seguidas en la galería." }, 3, win);
  streak({ id: "racha-5", grupo: "resultados", icon: "🚀", title: "Imparable", desc: "5 victorias seguidas en la galería.", especial: true }, 5, win);
  streak({ id: "invicto-10", grupo: "resultados", icon: "🛡️", title: "Talismán", desc: "10 partidos seguidos sin perder." }, 10, (m) => outcomeFor(m, clubId) !== "P");

  // Viajero
  distinct({ id: "estadios-5", grupo: "viajero", icon: "🗺️", title: "Turista", desc: "5 estadios distintos." }, 5, (m) => m.venueName);
  distinct({ id: "estadios-15", grupo: "viajero", icon: "🧭", title: "Mochilero", desc: "15 estadios distintos.", especial: true }, 15, (m) => m.venueName);
  distinct({ id: "rivales-10", grupo: "viajero", icon: "🆚", title: "Conoce a todos", desc: "Ver a tu equipo contra 10 rivales distintos." }, 10, (m) => (m.homeTeamId === clubId ? m.awayTeamId : m.homeTeamId));
  distinct({ id: "rivales-25", grupo: "viajero", icon: "📚", title: "Enciclopedia", desc: "25 rivales distintos." }, 25, (m) => (m.homeTeamId === clubId ? m.awayTeamId : m.homeTeamId));
  distinct({ id: "competiciones", grupo: "viajero", icon: "🎯", title: "Todo terreno", desc: "Liga, copa e internacional: las tres." }, 3, (m) => (m.competitionKind === "supercopa" ? null : m.competitionKind));
  count({ id: "visitas-10", grupo: "viajero", icon: "🚐", title: "Caravana", desc: "10 partidos de visita." }, 10, away);

  // Aguante
  distinct({ id: "temporadas-3", grupo: "aguante", icon: "📅", title: "Tres temporadas", desc: "Ir en 3 temporadas distintas." }, 3, (m) => String(m.season));
  distinct({ id: "temporadas-10", grupo: "aguante", icon: "🗓️", title: "Una década", desc: "Ir en 10 temporadas distintas.", especial: true }, 10, (m) => String(m.season));
  {
    const m = malas(ms, clubId);
    out.push({ id: "en-las-malas", grupo: "aguante", icon: "🌧️", title: "En las malas", desc: "Volver a la galería después de 3 derrotas seguidas.", got: !!m, match: m ? { id: m.id, date: m.date, label: label(m) } : undefined });
  }
  first({ id: "final-perdida", grupo: "aguante", icon: "💔", title: "Corazón roto", desc: "Estar en una final perdida. También es aguante." }, (m) => m.isFinal && decidedOutcome(m, clubId) === "P");
  count({ id: "visitas-25", grupo: "aguante", icon: "🏕️", title: "Peregrino", desc: "25 partidos de visita.", especial: true }, 25, away);

  return out;
}

/** "En las malas": el partido al que volvió tras 3 derrotas seguidas en la galería. */
function malas(ms: AttendedMatch[], clubId: string): AttendedMatch | undefined {
  let run = 0;
  for (const m of ms) {
    if (run >= 3) return m;
    run = outcomeFor(m, clubId) === "P" ? run + 1 : 0;
  }
  return undefined;
}
