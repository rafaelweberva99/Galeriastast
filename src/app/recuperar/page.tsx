import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth.ts";
import { RecuperarForm } from "./RecuperarForm.tsx";

export const metadata = { title: "Recuperar contraseña · GaluchaStats", robots: { index: false } };

export default async function RecuperarPage() {
  if (await currentUser()) redirect("/perfil");
  return (
    <div className="card auth-card" style={{ maxWidth: 480, margin: "0 auto" }}>
      <h1>¿Olvidaste tu contraseña?</h1>
      <RecuperarForm />
    </div>
  );
}
