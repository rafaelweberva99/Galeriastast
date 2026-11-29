import Link from "next/link";
import { getDb } from "@/lib/db/client.ts";
import { resetTokenValid } from "@/lib/repo/passwordReset.ts";
import { NuevaClaveForm } from "./NuevaClaveForm.tsx";

export const metadata = { title: "Contraseña nueva · GaluchaStats", robots: { index: false }, referrer: "no-referrer" };

export default async function RestablecerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ok = await resetTokenValid(await getDb(), token);
  return (
    <div className="card auth-card" style={{ maxWidth: 480, margin: "0 auto" }}>
      <h1>Elige tu contraseña nueva</h1>
      {ok ? (
        <NuevaClaveForm token={token} />
      ) : (
        <div className="stack" style={{ gap: 12 }}>
          <p className="notice error">Este enlace ya no sirve: se usó o pasó 1 hora.</p>
          <Link className="btn" href="/recuperar">
            Pedir un enlace nuevo
          </Link>
        </div>
      )}
    </div>
  );
}
