/**
 * Clubes habilitados en el MVP (data/catalog/mvp.json): solo los que tienen su historial de Primera
 * completo y verificado. Los demás siguen en la base como rivales, pero no se ofrecen para crear
 * carnet ni tienen página propia. MVP_ALL_CLUBS=1 los muestra todos.
 */
import mvp from "../../data/catalog/mvp.json" with { type: "json" };

const enabled = mvp.enabled && process.env.MVP_ALL_CLUBS !== "1";
export const MVP_CLUBS: readonly string[] = mvp.clubs;
/** Clubes de Primera B de la temporada en curso: también se pueden elegir como club (historial desde 2014-15). */
export const B_CLUBS: readonly string[] = mvp.b;
/** Clubes de Segunda División: también se pueden elegir como club (historial de Segunda desde 2021). */
export const SEGUNDA_CLUBS: readonly string[] = (mvp as { segunda?: string[] }).segunda ?? [];

/** Temporada a la que corresponden las divisiones (Primera / Primera B) mostradas en el sitio. */
export const DIVISION_SEASON: number = (mvp as { temporada?: number }).temporada ?? 2026;

export type Division = "primera" | "b" | "segunda";
export const divisionOf = (id: string): Division => (B_CLUBS.includes(id) ? "b" : SEGUNDA_CLUBS.includes(id) ? "segunda" : "primera");
export const DIVISION_LABEL: Record<Division, string> = { primera: "Primera División", b: "Primera B", segunda: "Segunda División" };

export function isVisibleClub(id: string): boolean {
  // La Selección chilena tiene su propia sección (no se elige como club, pero su historial es público).
  return !enabled || MVP_CLUBS.includes(id) || B_CLUBS.includes(id) || SEGUNDA_CLUBS.includes(id);
}

export function visibleClubs<T extends { id: string }>(clubs: T[]): T[] {
  return clubs.filter((c) => isVisibleClub(c.id));
}

export const MVP_ACTIVE = enabled;
