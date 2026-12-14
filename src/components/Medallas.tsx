import { MEDALLA_GRUPOS, type Medalla } from "@/lib/domain/medallas.ts";

function fecha(d: string): string {
  const [y, m, day] = d.split("-");
  return `${Number(day)}/${Number(m)}/${y}`;
}

/** Medallas desbloqueables, agrupadas. Las bloqueadas se ven en gris con lo que falta. */
export function Medallas({ list, owner }: { list: Medalla[]; owner: boolean }) {
  const got = list.filter((m) => m.got).length;
  return (
    <section className="card premios medallas" aria-labelledby="medallas-title">
      <div className="medallas-head">
        <h2 id="medallas-title" className="section-title" style={{ margin: 0 }}>
          Medallas
        </h2>
        <span className="medallas-count">
          🏅 {got} / {list.length}
        </span>
      </div>
      <div className="cv-badge-bar medallas-bar" aria-hidden>
        <span style={{ width: `${Math.round((got / Math.max(1, list.length)) * 100)}%` }} />
      </div>
      {MEDALLA_GRUPOS.map((g) => {
        const items = list.filter((m) => m.grupo === g.key);
        if (!items.length) return null;
        return (
          <div key={g.key} className="medalla-grupo">
            <h3 className="small muted medalla-grupo-title">
              {g.label} · {items.filter((m) => m.got).length}/{items.length}
            </h3>
            <ul className="medalla-grid">
              {items.map((m) => (
                <li key={m.id} className={`medalla ${m.got ? "got" : ""} ${m.especial ? "especial" : ""}`} title={m.desc}>
                  <span className="medalla-icon" aria-hidden>
                    {m.got ? m.icon : "🔒"}
                  </span>
                  <strong className="medalla-title">{m.title}</strong>
                  <span className="medalla-desc">{m.desc}</span>
                  {m.got && m.match ? (
                    <a className="medalla-match" href={`/partidos/${m.match.id}`}>
                      {fecha(m.match.date)} · {m.match.label}
                    </a>
                  ) : m.progress ? (
                    <span className="medalla-desc">
                      {m.progress.have} / {m.progress.need}
                    </span>
                  ) : (
                    <span className="medalla-desc">{owner ? "Por desbloquear" : "Bloqueada"}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
