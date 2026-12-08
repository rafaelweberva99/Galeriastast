"use client";

import { useActionState, useEffect, useRef } from "react";
import { addFriendAction, type FriendFormState } from "@/app/amigos/actions.ts";

/** "Agregar amigo": se escribe el usuario (con o sin @). */
export function AddFriendForm() {
  const [state, action, pending] = useActionState<FriendFormState, FormData>(addFriendAction, {});
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.ok && input.current) input.current.value = "";
  }, [state]);
  return (
    <form action={action} className="stack" style={{ gap: 8 }}>
      <label htmlFor="friend-username" className="small" style={{ fontWeight: 600 }}>
        Agregar amigo
      </label>
      <div className="friend-add">
        <div className="at">
          <span aria-hidden>@</span>
          <input
            ref={input}
            id="friend-username"
            name="username"
            placeholder="usuario de tu amigo"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={40}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Enviar solicitud"}
        </button>
      </div>
      {state.error && (
        <p className="notice" role="alert" style={{ margin: 0 }}>
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="notice success" role="status" style={{ margin: 0 }}>
          {state.ok}
        </p>
      )}
    </form>
  );
}
