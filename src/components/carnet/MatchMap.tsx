import type { Outcome } from "@/lib/domain/types.ts";

const MONTHS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export interface MapDot {
  date: string;
  outcome: Outcome | null;
  label: string;
}

/**
 * "Tu mapa de partidos": una fila por año, una columna por mes y un punto de color por cada partido que viste
 * (verde ganado, amarillo empate, rojo perdido). De un vistazo se ve cuándo fuiste y cómo te fue.
 */
export function MatchMap({ dots }: { dots: MapDot[] }) {
  const years = [...new Set(dots.map((d) => Number(d.date.slice(0, 4))))].sort((a, b) => b - a);
  if (years.length === 0) return <p className="muted cv-empty">Cuando marques partidos aparecerán aquí, mes a mes.</p>;
  const byMonth = new Map<string, MapDot[]>();
  for (const d of dots) {
    const k = d.date.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), d]);
  }
  return (
    <div className="mm" role="group" aria-label="Mapa de tus partidos por año y mes">
      <div className="mm-line mm-head" aria-hidden="true">
        <span />
        {MONTHS.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
        <span />
      </div>
      {years.map((y) => {
        const rows = dots.filter((d) => d.date.startsWith(String(y)));
        const won = rows.filter((d) => d.outcome === "G").length;
        return (
          <div className="mm-line" key={y}>
            <span className="mm-year">{y}</span>
            {MONTHS.map((_, i) => {
              const list = (byMonth.get(`${y}-${String(i + 1).padStart(2, "0")}`) ?? []).sort((a, b) => a.date.localeCompare(b.date));
              const shown = list.slice(0, 9);
              return (
                <div
                  key={i}
                  className={`mm-cell${list.length ? " has" : ""}`}
                  data-n={Math.min(list.length, 9)}
                  title={list.length ? list.map((d) => `${d.date.slice(8, 10)}/${d.date.slice(5, 7)} · ${d.label}`).join("\n") : undefined}
                >
                  {shown.map((d, j) => (
                    <i key={j} className={`mm-dot ${d.outcome ?? "N"}`} />
                  ))}
                </div>
              );
            })}
            <span className="mm-count" title={`${rows.length} partidos, ${won} ganados`}>
              {rows.length}
            </span>
          </div>
        );
      })}
      <div className="cv-legend cv-legend-results">
        <span><i className="cv-dot-key win" /> Ganado</span>
        <span><i className="cv-dot-key draw" /> Empate</span>
        <span><i className="cv-dot-key loss" /> Perdido</span>
        <span className="muted small">Un punto por partido</span>
      </div>
    </div>
  );
}
