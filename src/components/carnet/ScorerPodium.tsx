import type { ScorerTally } from "@/lib/domain/scorers.ts";
import type { Team } from "@/lib/repo/teams.ts";
import { clubIdentity, type ClubIdentity } from "@/lib/clubTheme.ts";
import { plural } from "../resumen/theme.ts";
import { Jersey } from "../Jersey.tsx";

/** Podio de los tres jugadores que más goles viste (ídolos de tu club o verdugos): 2º, 1º y 3º, con su camiseta. */
export function ScorerPodium({ items, clubs, own, tone }: { items: ScorerTally[]; clubs: Team[]; own: ClubIdentity; tone: "idol" | "foe" }) {
  const top = items.slice(0, 3);
  if (top.length === 0) return <p className="muted cv-empty">Aún sin goleadores cargados en tus partidos.</p>;
  const teams = new Map(clubs.map((t) => [t.id, t]));
  const place = [1, 0, 2].filter((i) => top[i]); // 2º, 1º, 3º
  return (
    <ol className={`pd ${tone}`} aria-label="Podio de goleadores">
      {place.map((i) => {
        const s = top[i];
        const team = tone === "foe" ? teams.get(s.teamId) : undefined;
        return (
          <li key={s.player} className={`pd-col p${i + 1}`}>
            <Jersey club={tone === "foe" && team ? clubIdentity(team) : own} size={i === 0 ? 62 : 48} />
            <strong className="pd-name">{s.player}</strong>
            <span className="pd-sub">{plural(s.matches, "partido", "partidos")}</span>
            <span className="pd-step" aria-label={`Puesto ${i + 1}: ${plural(s.goals, "gol", "goles")}`}>
              <b>{s.goals}</b>
              <small>{s.goals === 1 ? "gol" : "goles"}</small>
              <em>{i + 1}º</em>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
