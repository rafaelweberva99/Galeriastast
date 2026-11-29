"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

/** Cuánto dura cada tarjeta antes de pasar a la siguiente (se pausa al mantener apretado). */
const SLIDE_MS = 7000;
const TICK_MS = 60;

/**
 * "Tu Wrapped": las tarjetas del resumen anual como historias a pantalla completa.
 * Tocar a la derecha avanza, a la izquierda retrocede; mantener apretado pausa; también sirve deslizar y las flechas del teclado.
 * Arriba están las barras de progreso y los años para saltar de uno a otro. Al cerrar aparece la página normal (`children`).
 */
export function WrappedViewer({
  slides,
  labels,
  years,
  year,
  base,
  themeStyle,
  children,
}: {
  slides: ReactNode[];
  labels: string[];
  years: number[];
  year: number;
  /** Ruta del perfil, p. ej. /hincha/ana: los años enlazan a `${base}/resumen/${año}`. */
  base: string;
  /** Colores del club para las tarjetas (variables CSS). */
  themeStyle?: CSSProperties;
  children: ReactNode;
}) {
  const last = slides.length - 1;
  const [open, setOpen] = useState(true);
  const [idx, setIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [calm, setCalm] = useState(false);
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const go = useCallback(
    (to: number) => {
      setIdx(Math.min(last, Math.max(0, to)));
      setProgress(0);
    },
    [last],
  );

  // Avance automático (no en la última tarjeta, ni pausado, ni con "reducir movimiento").
  useEffect(() => {
    if (!open || paused || calm || idx >= last) return;
    const id = window.setInterval(() => {
      setProgress((p) => {
        const n = p + TICK_MS / SLIDE_MS;
        if (n >= 1) {
          window.setTimeout(() => go(idx + 1), 0);
          return 1;
        }
        return n;
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [open, paused, calm, idx, last, go]);

  // Mientras está abierto, la página de fondo no se desplaza.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        go(idx + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(idx - 1);
      } else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, idx, go]);

  const onDown = (e: ReactPointerEvent) => {
    press.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    setPaused(true);
  };
  const onUp = (e: ReactPointerEvent) => {
    setPaused(false);
    const p = press.current;
    press.current = null;
    if (!p) return;
    if ((e.target as HTMLElement).closest("a, button")) return; // enlaces y botones de la tarjeta hacen lo suyo
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const dt = Date.now() - p.t;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && dt < 700) return go(dx < 0 ? idx + 1 : idx - 1);
    if (dt < 350 && Math.abs(dx) < 14 && Math.abs(dy) < 14) {
      const rect = stage.current?.getBoundingClientRect();
      const left = rect ? e.clientX - rect.left < rect.width * 0.33 : false;
      go(left ? idx - 1 : idx + 1);
    }
  };
  // Un enlace interno a una ancla (p. ej. "Compartir mi año") cierra las historias y baja a esa parte de la página.
  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute("href")!.slice(1);
    setOpen(false);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  if (!open) {
    return (
      <>
        <button type="button" className="btn wr-reopen" onClick={() => { go(0); setOpen(true); }}>
          ▶ Ver mi {year} como historia
        </button>
        {children}
      </>
    );
  }

  return (
    <>
      <div className="wr" style={themeStyle} role="dialog" aria-modal="true" aria-label={`Tu ${year} en la galería`}>
        {/* Solo en pantallas anchas: los años a la izquierda y el índice de tarjetas a la derecha. */}
        <aside className="wr-rail wr-rail-l">
          <p className="wr-brand">Tu Wrapped</p>
          <p className="wr-rail-year">{year}</p>
          <nav className="wr-ylist" aria-label="Elegir año">
            {years.map((y) => (
              <Link key={y} href={`${base}/resumen/${y}`} scroll={false} className={y === year ? "on" : undefined} aria-current={y === year ? "page" : undefined}>
                {y}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="wr-stage" ref={stage} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { press.current = null; setPaused(false); }} onClick={onClick}>
          <div className="wr-top" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
            <div className="wr-bars" aria-hidden="true">
              {slides.map((_, i) => (
                <span key={i} className="wr-bar">
                  <i style={{ width: i < idx || (calm && i <= idx) ? "100%" : i === idx ? `${progress * 100}%` : "0%" }} />
                </span>
              ))}
            </div>
            <div className="wr-row">
              <nav className="wr-years" aria-label="Elegir año">
                {years.map((y) => (
                  <Link key={y} href={`${base}/resumen/${y}`} scroll={false} className={y === year ? "on" : undefined} aria-current={y === year ? "page" : undefined}>
                    {y}
                  </Link>
                ))}
              </nav>
              <button type="button" className="wr-close" aria-label="Cerrar las historias" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
          </div>

          <div className="wr-pane" key={idx}>
            {slides[idx]}
          </div>

          <p className="wr-hint" aria-live="polite">
            {idx === 0 ? "Toca la pantalla para seguir ›" : `${idx + 1} de ${slides.length} · ${labels[idx] ?? ""}`}
          </p>
          <div className="wr-keys" aria-hidden="true">
            <button type="button" tabIndex={-1} onClick={(e) => { e.stopPropagation(); go(idx - 1); }} className="wr-prev" disabled={idx === 0}>
              ‹
            </button>
            <button type="button" tabIndex={-1} onClick={(e) => { e.stopPropagation(); go(idx + 1); }} className="wr-next" disabled={idx === last}>
              ›
            </button>
          </div>
        </div>
        <aside className="wr-rail wr-rail-r">
          <p className="wr-brand">Tarjetas</p>
          <ol className="wr-chapters">
            {labels.map((l, i) => (
              <li key={i}>
                <button type="button" className={i === idx ? "on" : i < idx ? "seen" : undefined} onClick={() => go(i)}>
                  <span>{i + 1}</span>
                  {l}
                </button>
              </li>
            ))}
          </ol>
          <p className="wr-keyhint">
            <kbd>←</kbd> <kbd>→</kbd> para moverte · <kbd>Esc</kbd> para cerrar
          </p>
          <button type="button" className="wr-close-lg" onClick={() => setOpen(false)}>
            Cerrar y ver todo
          </button>
        </aside>
      </div>
      {/* Sin JavaScript no hay historias: se ve la página normal. */}
      <noscript>
        <style>{".wr{display:none}.wr-behind{display:block!important}"}</style>
      </noscript>
      {/* El contenido normal queda detrás (para quien no usa las historias o las cierra). */}
      <div className="wr-behind" aria-hidden="true">
        {children}
      </div>
    </>
  );
}
