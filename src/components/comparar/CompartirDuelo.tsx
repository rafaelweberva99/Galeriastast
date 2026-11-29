"use client";

import { useState } from "react";

/** Compartir el duelo: imagen grande, el mensaje listo, y botones claros (menú del teléfono, X, WhatsApp, copiar, descargar). */
export function CompartirDuelo({ text, url, image }: { text: string; url: string; image: string }) {
  const [copied, setCopied] = useState(false);
  const x = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}&hashtags=GaluchaStats`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copia el link:", url);
    }
  };
  return (
    <section className="card cmp-share" aria-labelledby="cmp-share-title">
      <div className="cmp-share-head">
        <h2 id="cmp-share-title" className="section-title" style={{ margin: 0 }}>
          Compártelo y pícate
        </h2>
        <span className="muted small">Así se verá en X y WhatsApp</span>
      </div>
      <div className="share-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="Imagen para compartir el cara a cara" width={1200} height={630} loading="lazy" />
      </div>
      <blockquote className="cmp-quote">{text}</blockquote>
      <div className="cmp-share-actions">
        <a className="btn btn-primary-wide" href={wa} target="_blank" rel="noopener noreferrer">
          Mandar por WhatsApp
        </a>
        <a className="btn btn-ghost" href={x} target="_blank" rel="noopener noreferrer">
          Publicar en X
        </a>
        <button type="button" className="btn btn-ghost" onClick={copy}>
          {copied ? "¡Link copiado!" : "Copiar link"}
        </button>
        <a className="btn btn-ghost" href={`${image}?descargar=1`}>
          Bajar imagen
        </a>
      </div>
    </section>
  );
}
