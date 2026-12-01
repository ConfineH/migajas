"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  signInWithEmail,
  type EmailAuthState,
} from "@/app/login/actions";
import { AuthFormField, inputClassName } from "@/components/auth/AuthFormField";

interface EmailAuthFormProps {
  nextPath: string;
}

const initialState: EmailAuthState = {};

export function EmailAuthForm({ nextPath }: EmailAuthFormProps) {
  const [state, action, pending] = useActionState(signInWithEmail, initialState);

  return (
    <div className="space-y-4 text-left">
      {state.error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.error}
        </p>
      ) : null}

      {state.message ? (
        <p
          role="status"
          className="callout-sage text-sm text-foreground"
        >
          {state.message}
        </p>
      ) : null}

      <form action={action} className="space-y-3">
        <input type="hidden" name="next" value={nextPath} />
        <AuthFormField
          id="auth-email"
          label="Correo electrónico"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
        />
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="auth-password" className="text-sm font-medium text-foreground">
              Contraseña
            </label>
            <Link
              href="/login/forgot-password"
              className="text-xs font-medium text-sage-strong underline-offset-2 hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            className={inputClassName}
            placeholder="Mínimo 6 caracteres"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="btn-terracotta inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 py-3 text-base font-medium transition-all duration-200 hover:brightness-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {pending ? "Procesando…" : "Entrar con correo"}
        </button>
      </form>
    </div>
  );
}
