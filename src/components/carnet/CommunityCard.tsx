import Link from "next/link";
import { MIN_COMMUNITY_FANS, type CommunityComparison } from "@/lib/domain/community.ts";

/**
 * Tarjeta "Tu año y tu hinchada" del carnet: accesos al resumen anual (uno por año con partidos) y cómo te comparas con los
 * demás hinchas públicos del club (solo con 5 o más, para no identificar a nadie).
 */
export function CommunityCard({
  username,
  clubId,
  clubName,
  years,
  comparison,
  owner,
  compact = false,
}: {
  username: string;
  clubId: string;
  clubName: string;
  years: number[];
  comparison: CommunityComparison | null;
  owner: boolean;
  /** Sin la parte del Wrapped (ya se muestra aparte). */
  compact?: boolean;
}) {
  const subject = owner ? "Tu" : "Su";
  return (
    <section className="card cv-card cv-community">
      {!compact && <h2 className="section-title cv-card-title">{subject} Wrapped</h2>}
      {compact ? null : years.length > 0 ? (
        <>
          <p className="muted small cv-card-hint">{owner ? "Tu año en la galería, en historias" : "Su año en la galería, en historias"}: mira cada año por separado y compáralos.</p>
          <div className="row cv-year-links">
            <Link className="btn" href={`/hincha/${encodeURIComponent(username)}/resumen/${years[0]}`}>
              ▶ Ver {owner ? "mi" : "su"} Wrapped {years[0]}
            </Link>
            {years.slice(1, 8).map((y) => (
              <Link key={y} className="btn btn-ghost" href={`/hincha/${encodeURIComponent(username)}/resumen/${y}`}>
                {y}
              </Link>
            ))}
          </div>
        </>
      ) : (
        <p className="muted small">Cuando haya partidos marcados verás aquí tu Wrapped de cada año.</p>
      )}

      <h3 className={compact ? "section-title cv-card-title" : "cv-sub"}>Entre los hinchas de {clubName}</h3>
      {comparison ? (
        <ul className="cv-compare">
          <li>
            <strong>#{comparison.attendedRank}</strong> de {comparison.attendedOf} en partidos marcados
            <span className="muted small"> · {owner ? "superas" : "supera"} al {Math.round(comparison.attendedPercentile)} % de los hinchas</span>
          </li>
          {comparison.effectivenessPercentile !== null && comparison.effectivenessRank !== null && comparison.effectivenessOf !== null && (
            <li>
              <strong>#{comparison.effectivenessRank}</strong> de {comparison.effectivenessOf} en Mufómetro
              <span className="muted small"> · {owner ? "eres" : "es"} más cábala que el {Math.round(comparison.effectivenessPercentile)} % de la hinchada</span>
            </li>
          )}
        </ul>
      ) : (
        <p className="muted small">
          Cuando haya {MIN_COMMUNITY_FANS} hinchas públicos de {clubName} verás aquí cómo {owner ? "te comparas" : "se compara"}. Mientras tanto, mira las cifras de la hinchada.
        </p>
      )}
      <Link className="cv-link cv-block-link" href={`/estadisticas/${clubId}`}>
        Ver las estadísticas de la hinchada ›
      </Link>
    </section>
  );
}
