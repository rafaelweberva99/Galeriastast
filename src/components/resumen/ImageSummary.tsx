/**
 * Tarjeta resumen 1080×1920 al estilo del resumen de Spotify Wrapped: arte arriba, dos listas "top 5"
 * (goleadores y rivales) y las cifras grandes abajo. Para historias de Instagram, TikTok y X.
 * Reglas de satori: todo div con varios hijos lleva display:flex y el texto va en una sola cadena.
 */
import { ImageResponse } from "next/og";
import { jerseySvg, luminance, mix, type ClubIdentity } from "@/lib/clubTheme.ts";
import type { AlmaGemela, Resumen } from "@/lib/domain/resumen.ts";
import { alpha, loadFonts } from "./ImageCard.tsx";
import { resumenTheme } from "./theme.ts";

export const SUMMARY_SIZE = { width: 1080, height: 1920 };
const DISPLAY = "Oswald";
const BODY = "Barlow";

const short = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

export async function summaryImage(opts: { username: string; club: ClubIdentity; clubName: string; r: Resumen; alma: AlmaGemela | null; site: string }) {
  const { username, club, r, alma, site } = opts;
  const fonts = await loadFonts();
  const t = resumenTheme(club);
  // Fondo vivo (como Spotify): el color del club, oscurecido solo si es muy claro.
  const bg = luminance(club.colors.primary) > 0.6 ? mix(club.colors.primary, -0.35) : club.colors.primary;
  const ink = luminance(bg) > 0.45 ? "#111111" : "#ffffff";
  const soft = alpha(ink === "#111111" ? "#000000" : "#ffffff", 0.72);
  const second = club.colors.secondary && Math.abs(luminance(club.colors.secondary) - luminance(bg)) > 0.15 ? club.colors.secondary : t.hi;
  const jersey = `data:image/svg+xml;base64,${Buffer.from(jerseySvg(club, 360, undefined, "resumen")).toString("base64")}`;
  const eff = r.effectiveness === null ? "—" : `${Math.round(r.effectiveness)}%`;
  const goals = r.goalsSeenFor + r.goalsSeenAgainst;

  const list = (title: string, rows: string[]) => (
    <div style={{ display: "flex", flexDirection: "column", width: 440 }}>
      <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: soft, marginBottom: 10 }}>{title}</div>
      {rows.length === 0 ? (
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: soft }}>Sin datos este año</div>
      ) : (
        rows.map((row, i) => (
          <div key={i} style={{ display: "flex", alignItems: "baseline", marginTop: 6 }}>
            <div style={{ display: "flex", width: 44, fontFamily: DISPLAY, fontSize: 40, fontWeight: 700, color: soft }}>{String(i + 1)}</div>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>{row}</div>
          </div>
        ))
      )}
    </div>
  );

  const stat = (label: string, value: string, sub?: string) => (
    <div style={{ display: "flex", flexDirection: "column", width: 440 }}>
      <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: soft }}>{label}</div>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: value.length > 12 ? 58 : 92, fontWeight: 700, lineHeight: 1.05, textTransform: "uppercase" }}>{value}</div>
      {sub ? <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: soft }}>{sub}</div> : null}
    </div>
  );

  const scorers = r.topScorers.map((s) => short(s.player, 18));
  const rivals = r.topRivals.map((x) => short(x.name, 18));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: bg, color: ink, fontFamily: BODY, fontWeight: 500, padding: "80px 80px 60px" }}>
        {/* Arte: un cuadro con franjas del club, la camiseta y el año. */}
        <div style={{ display: "flex", position: "relative", width: 720, height: 720, borderRadius: 18, overflow: "hidden", background: t.bgDeep, boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }}>
          <div style={{ position: "absolute", left: -200, top: 120, width: 1200, height: 130, background: second, transform: "rotate(-24deg)" }} />
          <div style={{ position: "absolute", left: -200, top: 330, width: 1200, height: 70, background: t.hi, transform: "rotate(-24deg)" }} />
          <div style={{ position: "absolute", left: -200, top: 470, width: 1200, height: 30, background: alpha("#ffffff", 0.85), transform: "rotate(-24deg)" }} />
          <div style={{ position: "absolute", right: -120, top: -120, width: 420, height: 420, borderRadius: 999, border: `30px solid ${alpha("#ffffff", 0.12)}` }} />
          <div style={{ position: "absolute", left: 0, top: 0, width: 720, height: 720, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={jersey} width={400} height={400} alt="" />
          </div>
          <div style={{ position: "absolute", left: 36, top: 28, display: "flex", fontFamily: DISPLAY, fontSize: 64, fontWeight: 700, color: "#ffffff", letterSpacing: 2 }}>{`#${r.year}WRAPPED`}</div>
          <div style={{ position: "absolute", left: 36, bottom: 28, display: "flex", background: "#ffffff", color: "#111111", fontFamily: DISPLAY, fontSize: 44, fontWeight: 700, padding: "4px 22px", borderRadius: 10 }}>{`@${short(username, 20)}`}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 70 }}>
          {list("Tus goleadores", scorers)}
          {list("Tus rivales", rivals)}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 56 }}>
          {stat("Veces a la galería", String(r.played), `${r.record.won}G ${r.record.drawn}E ${r.record.lost}P`)}
          {stat("Mufómetro", eff, r.effectiveness === null ? undefined : r.effectiveness >= 60 ? "Cábala" : r.effectiveness < 40 ? "Yeta" : "Neutro")}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 40 }}>
          {stat("Te dicen", short(r.title.label, 22))}
          {alma
            ? stat("Alma gemela", `${alma.shared} juntos`, `${alma.pct}% de tus partidos`)
            : stat("Goles vistos", String(goals), `${r.goalsSeenFor} a favor · ${r.goalsSeenAgainst} en contra`)}
        </div>

        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 46, fontWeight: 700, letterSpacing: 1 }}>GALUCHASTATS</div>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: soft }}>{site.replace(/^https?:\/\//, "")}</div>
        </div>
      </div>
    ),
    { ...SUMMARY_SIZE, fonts },
  );
}
