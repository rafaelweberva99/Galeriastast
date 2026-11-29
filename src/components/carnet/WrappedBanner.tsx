import Link from "next/link";
import type { YearLine } from "@/lib/domain/resumen.ts";

/** Entrada al Wrapped desde Mi Galería: un banner vistoso con una muestra de lo que viene y un botón por año. */
export function WrappedBanner({ username, yearly, owner }: { username: string; yearly: YearLine[]; owner: boolean }) {
  if (yearly.length === 0) return null;
  const latest = yearly[0];
  const href = (y: number) => `/hincha/${encodeURIComponent(username)}/resumen/${y}`;
  return (
    <section className="wb" aria-label="Tu Wrapped">
      <div className="wb-text">
        <p className="wb-k">Tu Wrapped</p>
        <h2>{owner ? `Tu ${latest.year}, en historias` : `Su ${latest.year}, en historias`}</h2>
        <p className="wb-p">Tus partidos, tus goles, tu mes y tu racha, tarjeta por tarjeta. Mira cada año y compáralos.</p>
        <div className="wb-actions">
          <Link className="btn wb-btn" href={href(latest.year)}>
            ▶ Ver {owner ? "mi" : "su"} Wrapped {latest.year}
          </Link>
          {yearly.slice(1, 6).map((y) => (
            <Link key={y.year} className="wb-year" href={href(y.year)}>
              {y.year}
            </Link>
          ))}
        </div>
      </div>
      <div className="wb-deck" aria-hidden="true">
        <div className="wb-card c1">
          <span>{latest.year}</span>
        </div>
        <div className="wb-card c2">
          <b>{latest.played}</b>
          <span>{latest.played === 1 ? "vez a la galería" : "veces a la galería"}</span>
        </div>
        <div className="wb-card c3">
          <b>{latest.effectiveness === null ? "—" : `${Math.round(latest.effectiveness)}%`}</b>
          <span>Mufómetro</span>
        </div>
      </div>
    </section>
  );
}
