import { describe, expect, it } from "vitest";
import { buildAlmaGemela, buildResumen } from "../src/lib/domain/resumen.ts";
import { match } from "./fixtures.ts";

const U = "universidad-de-chile";
const home = (date: string, rival: string, hg: number, ag: number) =>
  match({ homeTeamId: U, awayTeamId: rival, homeTeamName: "U", awayTeamName: rival, date, homeGoals: hg, awayGoals: ag });

describe("alma gemela de galería", () => {
  const mine = [home("2026-02-01", "Audax", 2, 0), home("2026-03-01", "Everton", 1, 1), home("2026-04-01", "Cobresal", 0, 1), home("2026-05-01", "Huachipato", 3, 1)];

  it("cuenta los partidos en común, el porcentaje, el récord y el primero", () => {
    const a = buildAlmaGemela({ mine, sharedIds: new Set([mine[3].id, mine[0].id, mine[2].id]), clubId: U, sameClub: false });
    expect(a).not.toBeNull();
    expect(a!.shared).toBe(3);
    expect(a!.played).toBe(4);
    expect(a!.pct).toBe(75);
    expect(a!.sameClub).toBe(false);
    expect(a!.record).toMatchObject({ won: 2, drawn: 0, lost: 1 });
    expect(a!.first).toEqual({ date: "2026-02-01", rival: "Audax" });
  });

  it("con menos de 2 partidos en común no hay alma gemela", () => {
    expect(buildAlmaGemela({ mine, sharedIds: new Set([mine[0].id]), clubId: U, sameClub: true })).toBeNull();
    expect(buildAlmaGemela({ mine, sharedIds: new Set(["otro"]), clubId: U, sameClub: true })).toBeNull();
  });

  it("el resumen trae el top 5 de rivales", () => {
    const r = buildResumen({ year: 2026, clubId: U, attended: mine, goals: new Map(), clubMatches: mine, rivalries: [] });
    expect(r.topRivals.map((x) => x.name)).toHaveLength(4);
    expect(r.topScorers).toEqual([]);
  });
});
