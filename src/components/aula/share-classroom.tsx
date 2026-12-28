"use client";

import { GraduationCap } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

type ItemType = "assignment" | "material" | "announcement" | "question";

/** Enlace para compartir en Google Classroom (Google abre su ventana para elegir la clase). */
export function classroomShareUrl(opts: { url: string; title?: string; body?: string; itemType?: ItemType }) {
  const p = new URLSearchParams({ url: opts.url });
  if (opts.title) p.set("title", opts.title.slice(0, 200));
  if (opts.body) p.set("body", opts.body.slice(0, 1500));
  if (opts.itemType) p.set("itemtype", opts.itemType);
  return `https://classroom.google.com/share?${p.toString()}`;
}

/**
 * Botón "Compartir en Classroom". `path` es la ruta dentro de EvalúaQR (p. ej. /actividades/123);
 * se completa con la dirección desde la que se usa la app.
 */
export function ShareClassroomButton({
  path,
  title,
  body,
  itemType = "assignment",
  className,
  label = "Compartir en Classroom",
}: {
  path: string;
  title?: string;
  body?: string;
  itemType?: ItemType;
  className?: string;
  label?: string;
}) {
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  function open() {
    const href = classroomShareUrl({ url: `${origin}${path}`, title, body, itemType });
    // Sin "noopener" en las opciones: así sabemos si se abrió; si el navegador la bloquea, se abre en esta pestaña
    const w = window.open(href, "classroom-share", "width=640,height=720");
    if (w) w.opener = null;
    else window.location.assign(href);
  }
  return (
    <button
      type="button"
      onClick={open}
      disabled={!origin}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60",
        className,
      )}
      title="Publicar el enlace en una clase de Google Classroom"
    >
      <GraduationCap className="size-4" aria-hidden /> {label}
    </button>
  );
}
