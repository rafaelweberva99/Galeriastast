"use client";

import { useActionState } from "react";
import { cambiarClave, type ResetState } from "../../recuperar/actions.ts";

export function NuevaClaveForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(cambiarClave.bind(null, token), {});
  return (
    <form action={action} className="form">
      <div className="field">
        <label htmlFor="password">Contraseña nueva</label>
        <input id="password" name="password" type="password" required minLength={8} maxLength={256} autoComplete="new-password" />
        <span className="muted small">Mínimo 8 caracteres.</span>
      </div>
      <div className="field">
        <label htmlFor="password2">Repítela</label>
        <input id="password2" name="password2" type="password" required minLength={8} maxLength={256} autoComplete="new-password" />
      </div>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn" disabled={pending}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
      <p className="muted small">Al cambiarla, cerramos tu sesión en todos los dispositivos.</p>
    </form>
  );
}
