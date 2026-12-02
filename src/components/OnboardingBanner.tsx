"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Aviso fijo mientras el hincha no haya marcado ningún partido: su carnet está vacío hasta entonces. */
export function OnboardingBanner() {
  const path = usePathname();
  // En estas páginas ya está cargando partidos (o no aplica).
  if (["/bienvenida", "/importar", "/partidos", "/ingresar", "/registro", "/aceptar", "/terminos", "/privacidad"].includes(path) || path.startsWith("/partidos/")) return null;
  return (
    <div className="onb-banner" role="status">
      <div className="container onb-row">
        <span>
          <strong>Tu cuenta está a un paso.</strong> Marca al menos 1 partido al que hayas ido para terminarla y ver tu Galería.
        </span>
        <Link className="btn onb-btn" href="/partidos?completar=1">
          Marcar partidos
        </Link>
      </div>
    </div>
  );
}
