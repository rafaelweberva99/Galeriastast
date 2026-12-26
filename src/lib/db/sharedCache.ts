/**
 * Caché compartido entre instancias (Vercel Data Cache) para datos deportivos de solo lectura.
 * Los partidos y goles solo cambian con la carga de datos de cada deploy, así que la clave incluye el deploy:
 * cada instancia nueva ya no tiene que volver a pedirle a Neon los mismos ~1 MB por club (la transferencia de Neon es limitada).
 * Fuera de Vercel y Render (tests, desarrollo) llama directo a la base.
 */
const DEPLOY = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || process.env.RENDER_GIT_COMMIT || "local";

export async function sharedCache<T>(key: string[], fn: () => Promise<T>, revalidate = 60 * 60 * 24): Promise<T> {
  // En Render (servidor Node con `next start`) el mismo caché vive en el disco de la instancia.
  if (!process.env.VERCEL && !process.env.RENDER) return fn();
  let ran = false;
  const run = () => {
    ran = true;
    return fn();
  };
  try {
    // import dinámico: los scripts de carga (node sin Next) también importan los repos.
    const { unstable_cache } = await import("next/cache");
    return await unstable_cache(run, ["gs-data", DEPLOY, ...key], { revalidate })();
  } catch (e) {
    if (ran) throw e; // falló la consulta: no repetirla
    return fn(); // falló el caché (p. ej. fuera de un request): consulta directa
  }
}
