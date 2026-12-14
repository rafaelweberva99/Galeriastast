import { describe, expect, it } from "vitest";
import { computeMedallas } from "../src/lib/domain/medallas.ts";
import type { AttendedMatch, Goal, Rivalry } from "../src/lib/domain/types.ts";

const U = "universidad-de-chile";
const rivalries: Rivalry[] = [{ id: "superclasico", name: "Superclásico", teamA: "colo-colo", teamB: U }];
let n = 0;
function m(p: Partial<AttendedMatch> & { date: string; home: string; away: string; hg: number; ag: number }): AttendedMatch {
  n++;
  return {
    id: `${p.date}_${p.home}_${p.away}_${n}`,
    date: p.date,
    season: Number(p.date.slice(0, 4)),
    competitionId: "x",
    competitionName: "X",
    competitionKind: p.competitionKind ?? "liga",
    tournament: null,
    stage: null,
    homeTeamId: p.home,
    homeTeamName: p.home,
    awayTeamId: p.away,
    awayTeamName: p.away,
    homeGoals: p.hg,
    awayGoals: p.ag,
    homePens: p.homePens ?? null,
    awayPens: p.awayPens ?? null,
    venueName: p.venueName ?? `Estadio ${p.home}`,
    isFinal: p.isFinal ?? false,
    mode: p.mode ?? "propia",
  };
}
const byId = (list: ReturnType<typeof computeMedallas>) => Object.fromEntries(list.map((x) => [x.id, x]));

describe("computeMedallas", () => {
  it("sin partidos: todo bloqueado", () => {
    const list = computeMedallas([], U, rivalries);
    expect(list.length).toBeGreaterThan(30);
    expect(list.every((x) => !x.got)).toBe(true);
  });

  it("final ganada a penales contra el clásico rival", () => {
    const fin = m({ date: "2026-12-13", home: "colo-colo", away: U, hg: 1, ag: 1, homePens: 2, awayPens: 3, isFinal: true, competitionKind: "copa" });
    const r = byId(computeMedallas([fin], U, rivalries));
    for (const id of ["debut", "primer-gol", "primera-visita", "primer-copa", "primera-final", "final-ganada", "final-clasico", "final-clasico-ganada", "penales", "primer-clasico"]) {
      expect(r[id].got, id).toBe(true);
    }
    expect(r["primera-victoria"].got).toBe(false); // penales = empate en el resultado
    expect(r["final-ganada"].match?.id).toBe(fin.id);
    expect(r["bicampeon"].progress).toEqual({ have: 1, need: 2 });
  });

  it("primera victoria internacional y goleada usan el primer partido que cumple", () => {
    const a = m({ date: "2025-03-01", home: U, away: "river", hg: 0, ag: 1, competitionKind: "internacional" });
    const b = m({ date: "2025-04-01", home: U, away: "boca", hg: 4, ag: 1, competitionKind: "internacional" });
    const r = byId(computeMedallas([b, a], U, rivalries));
    expect(r["primer-internacional"].match?.id).toBe(a.id);
    expect(r["victoria-internacional"].match?.id).toBe(b.id);
    expect(r["goleada"].got).toBe(true);
    expect(r["manito"].got).toBe(false);
  });

  it("remontada con goles por minuto", () => {
    const x = m({ date: "2026-05-01", home: U, away: "everton", hg: 2, ag: 1 });
    const goals: Goal[] = [
      { matchId: x.id, teamId: "everton", player: "a", minute: 10, ownGoal: false, penalty: false },
      { matchId: x.id, teamId: U, player: "b", minute: 60, ownGoal: false, penalty: false },
      { matchId: x.id, teamId: U, player: "c", minute: 88, ownGoal: false, penalty: false },
    ];
    expect(byId(computeMedallas([x], U, rivalries, new Map([[x.id, goals]])))["remontada"].got).toBe(true);
    expect(byId(computeMedallas([x], U, rivalries))["remontada"].got).toBe(false);
  });

  it("rachas, en las malas y estadios", () => {
    const ms = [
      m({ date: "2026-01-01", home: U, away: "a", hg: 0, ag: 1 }),
      m({ date: "2026-01-08", home: U, away: "b", hg: 0, ag: 2 }),
      m({ date: "2026-01-15", home: U, away: "c", hg: 1, ag: 2 }),
      m({ date: "2026-01-22", home: "d", away: U, hg: 0, ag: 1 }),
      m({ date: "2026-01-29", home: "e", away: U, hg: 0, ag: 2 }),
      m({ date: "2026-02-05", home: "f", away: U, hg: 0, ag: 3 }),
    ];
    const r = byId(computeMedallas(ms, U, rivalries));
    expect(r["en-las-malas"].match?.id).toBe(ms[3].id);
    expect(r["racha-3"].match?.id).toBe(ms[5].id);
    expect(r["valla-invicta-visita"].got).toBe(true);
    expect(r["estadios-5"].progress).toEqual({ have: 4, need: 5 });
    expect(r["estadios-15"].progress).toEqual({ have: 4, need: 15 });
  });

  it("club sin clásico no muestra medallas de clásicos", () => {
    const list = computeMedallas([], "cobresal", rivalries);
    expect(list.some((x) => x.grupo === "clasicos")).toBe(false);
  });
});
