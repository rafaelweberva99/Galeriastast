import type { Db } from "./db/client.ts";
import { buildAlmaGemela, buildGemeloCalendario, buildResumen, matchesOfYear, yearlySummary, yearsWithMatches, type Resumen } from "./domain/resumen.ts";
import { findCalendarTwin, findSoulmate } from "./repo/soulmate.ts";
import { goalsForAttended } from "./repo/goals.ts";
import { listAllClubMatches, listAttended } from "./repo/matches.ts";
import { getTeam, listRivalries } from "./repo/teams.ts";
import type { User } from "./repo/users.ts";

/** Texto para compartir el resumen anual en X u otras redes. */
export function resumenShareText(r: Resumen, clubShort: string): string {
  if (r.played === 0) return `Armé mi Galería de hincha de ${clubShort} en GaluchaStats.`;
  const eff = r.effectiveness === null ? "" : ` con ${Math.round(r.effectiveness)}% de efectividad`;
  return `Mi ${r.year} en la galería: ${r.played} ${r.played === 1 ? "partido" : "partidos"} de ${clubShort}${eff} (${r.record.won}G-${r.record.drawn}E-${r.record.lost}P). Me dicen "${r.title.label}". ¿Y el tuyo?`;
}

/** Reúne lo necesario para el resumen anual de un hincha: el resumen del año y los años disponibles. */
export async function loadResumen(db: Db, user: User, year: number) {
  const club = await getTeam(db, user.clubId);
  if (!club) throw new Error(`Club ${user.clubId} no existe`);
  const [allAttended, rivalries, clubMatches, goals] = await Promise.all([
    listAttended(db, user.id),
    listRivalries(db),
    listAllClubMatches(db, club.id),
    goalsForAttended(db, user.id),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const attended = allAttended.filter((m) => m.date <= today);
  const years = yearsWithMatches(attended, club.id);
  const resumen = buildResumen({ year, clubId: club.id, attended, goals, clubMatches, rivalries });
  const mine = matchesOfYear(attended, club.id, year);
  const mate = await findSoulmate(db, user.id, mine.map((m) => m.id));
  const alma = mate ? buildAlmaGemela({ mine, sharedIds: mate.matchIds, clubId: club.id, sameClub: mate.clubId === club.id }) : null;
  const myDates = mine.map((m) => m.date.slice(0, 10));
  const twin = await findCalendarTwin(db, user.id, myDates, mine.map((m) => m.id), year, mate?.userId ?? null);
  const gemelo = twin ? buildGemeloCalendario({ year, myDates, theirDates: twin.dates, sameMatch: twin.sameMatch, sameClub: twin.clubId === club.id }) : null;
  return { club, resumen, years, yearly: yearlySummary(attended, club.id), alma, gemelo };
}
