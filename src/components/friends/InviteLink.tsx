"use client";

import { useState } from "react";

/** Comparte el enlace a tu Galería: ahí tus amigos tienen el botón "Agregar amigo". */
export function InviteLink({ url, username }: { url: string; username: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const text = `Agrégame como amigo en GaluchaStats y veamos a cuántos partidos fuimos juntos: @${username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "GaluchaStats", text, url });
        return;
      }
    } catch {
      return; // se canceló el menú de compartir
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* sin portapapeles: el enlace queda visible igual */
    }
  };
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={share}>
      {copied ? "✓ Enlace copiado" : "📲 Invitar a un amigo"}
    </button>
  );
}
