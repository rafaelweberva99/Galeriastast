import { redirect } from "next/navigation";

/** Antes era un menú de tres caminos; ahora el paso 2 es directamente la lista de partidos (/partidos), con la captura de entradas y el Excel como alternativas. */
export default function WelcomePage() {
  redirect("/partidos");
}
