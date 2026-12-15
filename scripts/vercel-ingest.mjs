/**
 * Paso de datos del build en Vercel. Para no gastar transferencia de Neon:
 *  - Solo producción recarga la base (los deploys de vista previa usan la misma base y no la tocan).
 *  - Si los datos (data/ y src/lib/ingest/) no cambiaron desde la última carga, no se recarga nada.
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`[datos] deploy ${process.env.VERCEL_ENV}: no se recarga la base.`);
  process.exit(0);
}

function walk(dir) {
  return readdirSync(dir).sort().flatMap((f) => {
    const p = path.join(dir, f);
    if (p.startsWith(path.join("data", "raw"))) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const h = createHash("sha256");
for (const f of [...walk("data"), ...walk(path.join("src", "lib", "ingest")), "scripts/ingest.ts", "data/sources.json"]) {
  h.update(f).update(readFileSync(f));
}
const fingerprint = h.digest("hex");

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
let sql = null;
if (url) {
  const { default: postgres } = await import("postgres");
  sql = postgres(url, { max: 1, prepare: false });
  try {
    const rows = await sql`SELECT sha256 FROM ingestion_runs WHERE source = 'build' AND file = 'data' ORDER BY id DESC LIMIT 1`;
    if (rows[0]?.sha256 === fingerprint) {
      console.log("[datos] sin cambios desde la última carga: no se recarga la base.");
      await sql.end();
      process.exit(0);
    }
  } catch (e) {
    console.log(`[datos] no se pudo leer la última carga (${e.message}); se recarga.`);
  }
}

execSync("npm run data:fetch && npm run data:ingest", { stdio: "inherit" });

if (sql) {
  await sql`INSERT INTO ingestion_runs (source, file, sha256, rows_read, rows_loaded) VALUES ('build', 'data', ${fingerprint}, 0, 0)`;
  await sql.end();
  console.log("[datos] carga registrada.");
}
