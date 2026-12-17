import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site.ts";

// Cada visita de un bot hace correr el servidor (CPU en Vercel y transferencia en Neon, ambos con tope gratis).
// Buscadores: solo las páginas públicas, sin filtros (?…) ni secciones privadas. Rastreadores de IA y de SEO: fuera.
const BLOQUEADOS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "CCBot", "ClaudeBot", "anthropic-ai", "Claude-Web", "Google-Extended", "Applebot-Extended",
  "PerplexityBot", "Bytespider", "Amazonbot", "meta-externalagent", "FacebookBot", "Diffbot", "cohere-ai", "ImagesiftBot", "Omgilibot",
  "AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "DataForSeoBot", "PetalBot", "BLEXBot", "SeekportBot", "serpstatbot", "barkrowler",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: BLOQUEADOS, disallow: "/" },
      // vistas previas al compartir un link (tarjetas e imágenes): siempre permitidas
      { userAgent: ["Twitterbot", "facebookexternalhit", "WhatsApp", "TelegramBot", "Slackbot", "Discordbot"], allow: "/" },
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/*?", "/api/", "/admin", "/perfil", "/amigos", "/importar", "/carnet", "/aceptar", "/baja", "/bienvenida",
          "/recuperar", "/restablecer/", "/comparar/", "/notas"
        ],
      },
    ],
    host: siteUrl(),
  };
}
