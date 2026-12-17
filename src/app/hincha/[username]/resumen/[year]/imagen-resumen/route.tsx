import { currentUser } from "@/lib/auth.ts";
import { clubIdentity } from "@/lib/clubTheme.ts";
import { getDb } from "@/lib/db/client.ts";
import { getUserByUsername, safeDecode } from "@/lib/repo/users.ts";
import { loadResumen } from "@/lib/resumen.ts";
import { siteUrl } from "@/lib/site.ts";
import { summaryImage } from "@/components/resumen/ImageSummary.tsx";

/** Tarjeta resumen 1080×1920 estilo Spotify Wrapped (top 5 y cifras). Pública si el carnet es público; si no, solo para su dueño. */
export async function GET(req: Request, { params }: { params: Promise<{ username: string; year: string }> }) {
  const { username, year: y } = await params;
  const year = /^\d{4}$/.test(y) ? Number(y) : null;
  const db = await getDb();
  const fan = await getUserByUsername(db, safeDecode(username));
  const viewer = fan && !fan.isPublic ? await currentUser() : null;
  if (!fan || !year || (!fan.isPublic && viewer?.id !== fan.id)) return new Response("No encontrado", { status: 404 });
  const { club, resumen, alma } = await loadResumen(db, fan, year);
  if (resumen.played === 0) return new Response(`Sin partidos en ${year}`, { status: 404 });
  const image = await summaryImage({ username: fan.username, club: clubIdentity(club), clubName: club.name, r: resumen, alma, site: siteUrl() });
  const headers = new Headers(image.headers);
  headers.set("Cache-Control", fan.isPublic ? "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800" : "private, no-store");
  if (new URL(req.url).searchParams.has("descargar")) {
    headers.set("Content-Disposition", `attachment; filename="galuchastats-${fan.username}-${year}-resumen.png"`);
  }
  return new Response(image.body, { status: 200, headers });
}
