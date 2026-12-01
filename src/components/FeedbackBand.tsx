import { CONTACT_EMAIL } from "@/lib/legal.ts";

/** Franja grande, en todas las páginas, para que el hincha escriba ideas, sugerencias o fallos al correo. */
export function FeedbackBand() {
  const subject = encodeURIComponent("Sugerencia para GaluchaStats");
  const body = encodeURIComponent("Hola, te escribo porque:\n\n");
  return (
    <section className="feedback-band" aria-labelledby="feedback-title">
      <div className="container feedback-row">
        <div className="feedback-ico" aria-hidden="true">
          💡
        </div>
        <div className="feedback-text">
          <h2 id="feedback-title">¿Tienes ideas o sugerencias?</h2>
          <p>
            La página es nueva y tu opinión nos ayuda muchísimo: qué te gustó, qué falta, qué no se entiende o qué falla. Escríbenos y la
            leemos todas.
          </p>
        </div>
        <a className="btn feedback-btn" href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`}>
          Escribir a {CONTACT_EMAIL}
        </a>
      </div>
    </section>
  );
}
