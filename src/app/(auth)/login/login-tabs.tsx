"use client";

import { Backpack, Presentation, QrCode } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LoginForm } from "../forms";
import { GoogleButton, OrDivider } from "../google-button";

type Tab = "docente" | "estudiante";

const TABS = [
  { key: "docente" as const, label: "Soy docente", Icon: Presentation },
  { key: "estudiante" as const, label: "Soy estudiante", Icon: Backpack },
];

export function LoginTabs({ next, initial, googleError, linkError }: { next?: string; initial: Tab; googleError?: boolean; linkError?: boolean }) {
  const [tab, setTab] = useState<Tab>(initial);
  const student = tab === "estudiante";

  function choose(t: Tab) {
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set("como", t);
    window.history.replaceState(null, "", url);
  }

  const registro = `/registro?rol=${tab}${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  return (
    <>
      <div role="tablist" aria-label="Tipo de cuenta" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls="login-panel"
            onClick={() => choose(key)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              tab === key
                ? key === "estudiante"
                  ? "bg-white text-turquoise-700 shadow-sm"
                  : "bg-white text-violet-700 shadow-sm"
                : "text-slate-500 hover:text-slate-800",
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      <div id="login-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <h1 className="mb-6 text-center text-3xl font-extrabold text-violet-950">Iniciar sesión</h1>

        {googleError && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
            No se completó el inicio de sesión con Google. Inténtalo de nuevo.
          </p>
        )}
        {student && (
          <p className="mb-4 rounded-xl bg-turquoise-50 px-3 py-2.5 text-sm text-violet-950">
            Usa el <strong>correo con el que te registró tu docente</strong> (normalmente el institucional). Con Google entras sin contraseña.
          </p>
        )}
        <LoginForm next={next} linkError={linkError} />
        <OrDivider />
        <GoogleButton next={next} label={student ? "Continuar con Google" : "Google"} />
        {student && (
          <Link
            href="/unirse"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-turquoise-100 px-3 py-2.5 text-sm font-semibold text-turquoise-700 hover:bg-turquoise-50"
          >
            <QrCode className="size-4" aria-hidden /> Tengo un código de grupo
          </Link>
        )}
        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Aún no tienes cuenta?{" "}
          <Link href={registro} className="font-semibold text-violet-700 underline underline-offset-2">
            {student ? "Regístrate como estudiante" : "Regístrate como docente"}
          </Link>
        </p>
      </div>
    </>
  );
}
