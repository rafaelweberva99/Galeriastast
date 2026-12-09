"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Pop-up que invita a ver el Wrapped del año: sale una sola vez por navegador (hasta que lo cierra o lo abre). */
export function WrappedPopup({ username, year, played }: { username: string; year: number; played: number }) {
  const path = usePathname();
  const key = `gs-wrapped-popup-${year}`;
  const [open, setOpen] = useState(false);
  const href = `/hincha/${encodeURIComponent(username)}/resumen/${year}`;
  // No interrumpir mientras ya ve su Wrapped, acepta condiciones o carga partidos.
  const skip = path.includes("/resumen/") || ["/aceptar", "/bienvenida", "/importar", "/terminos", "/privacidad"].includes(path);

  useEffect(() => {
    if (skip) return;
    let seen = false;
    try {
      seen = localStorage.getItem(key) === "1";
    } catch {}
    if (seen) return;
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [key, skip]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close() {
    try {
      localStorage.setItem(key, "1");
    } catch {}
    setOpen(false);
  }

  if (!open || skip) return null;
  return (
    <div className="wpop-back" onClick={close}>
      <div className="wpop" role="dialog" aria-modal="true" aria-labelledby="wpop-t" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="wpop-x" aria-label="Cerrar" onClick={close}>
          ×
        </button>
        <div className="wpop-deck" aria-hidden="true">
          <div className="wb-card c1">
            <span>{year}</span>
          </div>
          <div className="wb-card c2">
            <b>{played}</b>
            <span>{played === 1 ? "vez a la galería" : "veces a la galería"}</span>
          </div>
          <div className="wb-card c3">
            <b>▶</b>
            <span>en historias</span>
          </div>
        </div>
        <p className="wb-k">Nuevo · Tu Wrapped</p>
        <h2 id="wpop-t">Tu {year} en la galería ya está listo</h2>
        <p className="wpop-p">
          Tus partidos, tus goles, tu mes más cabalero y tu racha, tarjeta por tarjeta. Míralo y compártelo en tus historias.
        </p>
        <Link className="btn wb-btn wpop-btn" href={href} onClick={close}>
          ▶ Ver mi Wrapped {year}
        </Link>
        <button type="button" className="wpop-later" onClick={close}>
          Ahora no
        </button>
      </div>
    </div>
  );
}
