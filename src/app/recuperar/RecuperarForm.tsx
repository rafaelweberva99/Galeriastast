"use client";

import Link from "next/link";
import { useActionState } from "react";
import { pedirRecuperacion, type ResetState } from "./actions.ts";

export function RecuperarForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(pedirRecuperacion, {});
  if (state.sent) {
    return (
      <div className="stack" style={{ gap: 12 }}>
        <p className="notice success" role="status">
          Listo. Si <strong>{state.email}</strong> está registrado, te mandamos un correo con el enlace para elegir una contraseña nueva. Dura 1 hora.
        </p>
        <p className="muted small">¿No llega? Revisa spam o promociones. Puede tardar un par de minutos.</p>
        <Link className="btn btn-ghost" href="/ingresar">
          Volver a ingresar
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="form">
      <p className="muted">Escribe el correo con el que creaste tu cuenta y te mandamos un enlace para elegir una contraseña nueva.</p>
      <div className="field">
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" defaultValue={state.email} required autoComplete="email" maxLength={254} />
      </div>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn" disabled={pending}>
        {pending ? "Enviando…" : "Mandarme el enlace"}
      </button>
      <p className="muted small">
        <Link href="/ingresar">Volver a ingresar</Link>
      </p>
    </form>
  );
}
