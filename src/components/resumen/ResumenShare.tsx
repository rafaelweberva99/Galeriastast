"use client";

import Link from "next/link";
import { useState } from "react";
import { ShareButtons } from "../ShareCarnet.tsx";

/**
 * Compartir el resumen anual. Lo principal es la tarjeta resumen (estilo Spotify Wrapped): en el teléfono se
 * comparte como imagen directo a Instagram, TikTok, X o WhatsApp; en el computador se descarga.
 * Además: la historia detallada, la versión para feed y la horizontal para X.
 */
export function ResumenShare({
  summary,
  image,
  imageX,
  story,
  text,
  url,
  isPublic,
  year,
}: {
  summary: string;
  image: string;
  imageX: string;
  story: string;
  text: string;
  url: string;
  isPublic: boolean;
  year: number;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function shareImage(src: string, name: string) {
    setBusy(true);
    setMsg(null);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], name, { type: "image/png" });
      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Mi ${year} en la galería`, text: `${text} ${url}` });
      } else {
        // Sin menú de compartir (computador): se descarga y se sube a mano.
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        setMsg("Imagen descargada: súbela a tu historia de Instagram, TikTok o X.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setMsg("No se pudo compartir. Prueba con «Descargar».");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card rs-share" aria-labelledby="rs-share-title">
      <div className="rs-share-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={summary} alt={`Resumen de tu ${year} en la galería`} width={1080} height={1920} loading="lazy" />
      </div>
      <div className="stack" style={{ gap: 10, flex: 1, minWidth: 240 }}>
        <h2 id="rs-share-title" className="section-title" style={{ margin: 0 }}>
          Comparte tu {year}
        </h2>
        <p className="muted small" style={{ margin: 0 }}>
          Tu resumen en una imagen, como el de Spotify: súbelo a tus historias de Instagram, a TikTok o a X.
        </p>
        <div className="share-actions">
          <button type="button" className="btn rs-share-main" disabled={busy} onClick={() => shareImage(summary, `galuchastats-${year}-resumen.png`)}>
            {busy ? "Preparando…" : "📲 Compartir mi resumen"}
          </button>
          <a className="btn btn-ghost" href={`${summary}?descargar=1`}>
            Descargar
          </a>
        </div>
        {msg && (
          <p className="small" role="status" style={{ margin: 0 }}>
            {msg}
          </p>
        )}
        {isPublic ? (
          <>
            <ShareButtons text={text} url={url} shareTitle={`Mi ${year} en la galería`} downloadHref={`${story}?descargar=1`} downloadLabel="Historia detallada" />
            <p className="muted small" style={{ margin: 0 }}>
              También hay una <a href={`${image}?descargar=1`}>versión para feed</a> (1080×1350) y una <a href={`${imageX}?descargar=1`}>horizontal</a> (1200×630) para X y WhatsApp.
            </p>
          </>
        ) : (
          <>
            <div className="share-actions">
              <a className="btn btn-ghost" href={`${story}?descargar=1`}>
                Historia detallada
              </a>
              <a className="btn btn-ghost" href={`${image}?descargar=1`}>
                Versión para feed
              </a>
            </div>
            <p className="small" style={{ margin: 0 }}>
              Tu Galería es privada: descarga la imagen y súbela tal cual. Para compartir el link, hazlo público en{" "}
              <Link href="/perfil#privacidad-datos">Privacidad y datos</Link>.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
