import type { RivalInsight } from "@/lib/domain/insights/types.ts";
import type { Team } from "@/lib/repo/teams.ts";
import { clubIdentity } from "@/lib/clubTheme.ts";
import { Jersey } from "../Jersey.tsx";

const VERDICT = { cabala: "Cábala", yeta: "Yeta", neutro: "", "poca-muestra": "" } as const;

/** "Tus rivales": los que más viste, con su camiseta, cómo te fue y si eres cábala o yeta con ellos. */
export function RivalCards({ rivals, clubs, limit = 6 }: { rivals: RivalInsight[]; clubs: Team[]; limit?: number }) {
  const top = [...rivals].sort((a, b) => b.pj - a.pj || a.rivalName.localeCompare(b.rivalName, "es")).slice(0, limit);
  if (top.length === 0) return <p className="muted cv-empty">Cuando marques más partidos verás aquí a tus rivales.</p>;
  const teams = new Map(clubs.map((t) => [t.id, t]));
  return (
    <ul className="rc">
      {top.map((r) => {
        const t = teams.get(r.rivalId);
        const verdict = VERDICT[r.verdict];
        return (
          <li key={r.rivalId} className="rc-row">
            <span className="rc-badge">{t ? <Jersey club={clubIdentity(t)} size={38} /> : <span className="rc-ini">{r.rivalName.slice(0, 2)}</span>}</span>
            <div className="rc-main">
              <div className="rc-top">
                <strong>{r.rivalName}</strong>
                {verdict && <span className={`rc-chip ${r.verdict}`}>{verdict}</span>}
              </div>
              <div className="rc-bar" role="img" aria-label={`${r.g} ganados, ${r.e} empates, ${r.p} perdidos`}>
                <i className="G" style={{ flexGrow: r.g }} />
                <i className="E" style={{ flexGrow: r.e }} />
                <i className="P" style={{ flexGrow: r.p }} />
              </div>
              <span className="rc-sub">
                {r.pj} {r.pj === 1 ? "partido" : "partidos"} · {r.g}G {r.e}E {r.p}P
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
