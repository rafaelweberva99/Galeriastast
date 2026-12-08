import { describe, expect, it } from "vitest";
import { dayIndex, extraGroups, fanProfile, favorite, isComeback } from "../src/lib/domain/duelStats.ts";
import type { Goal } from "../src/lib/domain/types.ts";
import { match } from "./fixtures.ts";

const g = (matchId: string, teamId: string, minute: number | null, extra: Partial<Goal> = {}): Goal => ({
  matchId, teamId, player: "X", minute, ownGoal: false, penalty: false, ...extra,
});

describe("dayIndex y favorite", () => {
  it("lunes = 0, domingo = 6", () => {
    expect(dayIndex("2026-12-07")).toBe(0); // lunes
    expect(dayIndex("2026-12-13")).toBe(6); // domingo
  });
  it("favorito: el máximo, el primero en empate, null si todo es cero", () => {
    expect(favorite([0, 2, 5, 5])).toBe(2);
    expect(favorite([0, 0])).toBeNull();
  });
});

describe("isComeback", () => {
  it("estuvo abajo y ganó", () => {
    const m = match({ homeTeamId: "u", awayTeamId: "cc", homeGoals: 2, awayGoals: 1 });
    expect(isComeback(m, [g(m.id, "cc", 10), g(m.id, "u", 50), g(m.id, "u", 88)], "u")).toBe(true);
  });
  it("ganó siempre arriba, o faltan minutos: no cuenta", () => {
    const m = match({ homeTeamId: "u", awayTeamId: "cc", homeGoals: 2, awayGoals: 1 });
    expect(isComeback(m, [g(m.id, "u", 10), g(m.id, "cc", 50), g(m.id, "u", 88)], "u")).toBe(false);
    expect(isComeback(m, [g(m.id, "cc", null), g(m.id, "u", 50), g(m.id, "u", 88)], "u")).toBe(false);
    expect(isComeback(m, [g(m.id, "cc", 10), g(m.id, "u", 50)], "u")).toBe(false);
  });
});

describe("fanProfile", () => {
  const sab = match({ date: "2026-12-12", homeTeamId: "u", awayTeamId: "cc", homeGoals: 4, awayGoals: 1, venueName: "Nacional" });
  const mie = match({ date: "2026-12-09", homeTeamId: "uc", awayTeamId: "u", homeGoals: 0, awayGoals: 0, venueName: "Claro Arena", competitionKind: "copa" });
  const pen = match({ date: "2026-12-13", homeTeamId: "u", awayTeamId: "ev", homeGoals: 1, awayGoals: 1, homePens: 4, awayPens: 3, venueName: "Nacional" });
  const goals = new Map([
    [sab.id, [g(sab.id, "cc", 5), g(sab.id, "u", 20, { penalty: true, player: "Vargas" }), g(sab.id, "u", 40, { player: "Vargas" }), g(sab.id, "u", 60, { player: "Vargas" }), g(sab.id, "u", 90, { ownGoal: true, player: "Rival" })]],
    [pen.id, [g(pen.id, "ev", 87, { penalty: true }), g(pen.id, "u", 89)]],
  ]);
  const p = fanProfile([sab, mie, pen], goals, "u");
  it("días, fin de semana, local y visita, estadios", () => {
    expect(p.byDay[5]).toBe(1);
    expect(p.byDay[2]).toBe(1);
    expect(p.weekend).toBe(2);
    expect([p.home, p.away]).toEqual([2, 1]);
    expect(p.venues).toBe(2);
    expect(p.topVenue).toEqual({ name: "Nacional", count: 2 });
    expect(p.cups).toBe(1);
  });
  it("goles: penales, agónicos, autogoles, tripletes, goleadas, 0-0, remontada y penales", () => {
    expect(p.goalsSeen).toBe(7);
    expect([p.penaltiesFor, p.penaltiesAgainst]).toEqual([1, 1]);
    expect([p.lateFor, p.lateAgainst]).toEqual([2, 1]);
    expect(p.ownGoalsFor).toBe(1);
    expect(p.hatTricks).toBe(1);
    expect(p.bigWins).toBe(1);
    expect(p.zeroZero).toBe(1);
    expect(p.comebacks).toBe(1);
    expect([p.shootouts, p.shootoutsWon]).toEqual([1, 1]);
    expect(p.maxGoals?.id).toBe(sab.id);
  });
  it("grupos: ganadores y textos", () => {
    const vacio = fanProfile([], new Map(), "cc");
    const groups = extraGroups(p, vacio);
    const row = (k: string) => groups.flatMap((x) => x.rows).find((r) => r.key === k)!;
    expect(row("dia").a).toBe("Miércoles (1)");
    expect(row("dia").b).toBe("—");
    expect(row("finde").winner).toBe("a");
    expect(row("pen-f").b).toBe("—");
    expect(row("pen-f").winner).toBeNull();
    expect(groups.map((x) => x.key)).toEqual(["cuando", "goles", "emociones", "donde"]);
  });
});
