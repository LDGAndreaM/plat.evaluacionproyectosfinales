"use client";

import { CheckCircle2, ExternalLink, GraduationCap, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { importClassroomWork, linkClassroomCourse, syncClassroomSubmissions } from "@/app/(organizador)/aula/classroom-actions";
import {
  classroomConfigured,
  getClassroomToken,
  listCourseWork,
  listMyCourses,
  listStudents,
  listSubmissions,
  prepareClassroom,
} from "@/lib/classroom/client";
import { toImportedWork, toSyncRows, type GcCourse, type GcCourseWork } from "@/lib/classroom/map";
import { dueLabel } from "@/lib/aula/attendance";
import { cn } from "@/lib/utils";

export interface LinkedCourse {
  id: string;
  name: string;
  url: string | null;
}

const NOT_CONFIGURED =
  "La conexión con Classroom aún no está activada: falta NEXT_PUBLIC_GOOGLE_CLIENT_ID en Vercel y los pasos de Google Cloud de la guía.";

function usePrepare() {
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!classroomConfigured()) return;
    prepareClassroom().catch((e: Error) => setError(e.message));
  }, []);
  return error;
}

const WORK_TYPE: Record<string, string> = {
  ASSIGNMENT: "Tarea",
  SHORT_ANSWER_QUESTION: "Pregunta",
  MULTIPLE_CHOICE_QUESTION: "Pregunta",
};

/** "Traer tareas de Classroom": vincula el grupo (si hace falta) e importa las tareas elegidas. */
export function ClassroomImportButton({ classId, linked, importedIds }: { classId: string; linked: LinkedCourse | null; importedIds: string[] }) {
  const router = useRouter();
  const prepError = usePrepare();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [course, setCourse] = useState<LinkedCourse | null>(linked);
  const [courses, setCourses] = useState<GcCourse[] | null>(null);
  const [work, setWork] = useState<GcCourseWork[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const imported = new Set(importedIds);

  async function loadWork(t: string, c: LinkedCourse) {
    const list = (await listCourseWork(t, c.id)).filter((w) => w.state !== "DRAFT");
    setWork(list);
    setPicked(new Set(list.filter((w) => !imported.has(w.id) && (w.workType ?? "ASSIGNMENT") === "ASSIGNMENT").map((w) => w.id)));
  }

  function start(changeCourse = false) {
    setError(null);
    setDone(null);
    if (!classroomConfigured()) {
      setOpen(true);
      setError(NOT_CONFIGURED);
      return;
    }
    // La ventana de Google se pide dentro del mismo clic
    const tokenP = getClassroomToken();
    setOpen(true);
    setBusy(true);
    tokenP
      .then(async (t) => {
        setToken(t);
        if (course && !changeCourse) await loadWork(t, course);
        else {
          setWork(null);
          setCourses(await listMyCourses(t));
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  }

  async function chooseCourse(c: GcCourse) {
    if (!token) return;
    setBusy(true);
    setError(null);
    const lc = { id: c.id, name: [c.name, c.section].filter(Boolean).join(" · "), url: c.alternateLink ?? null };
    const res = await linkClassroomCourse(classId, lc);
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    setCourse(lc);
    setCourses(null);
    try {
      await loadWork(token, lc);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
    router.refresh();
  }

  async function doImport() {
    if (!work) return;
    setBusy(true);
    setError(null);
    const items = work.filter((w) => picked.has(w.id)).map(toImportedWork);
    const res = await importClassroomWork(classId, items);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setDone(
      [res.created ? `${res.created} tarea${res.created === 1 ? "" : "s"} nueva${res.created === 1 ? "" : "s"}` : "", res.updated ? `${res.updated} actualizada${res.updated === 1 ? "" : "s"}` : ""]
        .filter(Boolean)
        .join(" y ") + ".",
    );
    router.refresh();
  }

  return (
    <>
      <Button variant="secondary" className="rounded-xl" onClick={() => start()} disabled={Boolean(prepError) && classroomConfigured()} title={prepError ?? undefined}>
        <GraduationCap className="size-4 text-emerald-700" /> Traer tareas de Classroom
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Tareas de Google Classroom" size="lg">
        <div className="space-y-4">
          {course && !courses && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <span>
                Vinculado con <strong>{course.name}</strong>
                {course.url && (
                  <a href={course.url} target="_blank" rel="noreferrer noopener" className="ml-2 inline-flex items-center gap-1 text-emerald-700 hover:underline">
                    abrir <ExternalLink className="size-3.5" />
                  </a>
                )}
              </span>
              <button type="button" className="font-semibold text-emerald-800 hover:underline" onClick={() => start(true)} disabled={busy}>
                Cambiar clase
              </button>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
              {error}
            </p>
          )}
          {done && (
            <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status">
              <CheckCircle2 className="size-4" /> Listo: {done} Tus estudiantes siguen entregando en Classroom; aquí presiona “Traer entregas” en cada tarea para calificar.
            </p>
          )}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="size-4 animate-spin" /> Consultando Classroom…
            </p>
          )}

          {courses && (
            <div className="space-y-2">
              <p className="text-sm text-slate-600">Elige la clase de Classroom que corresponde a este grupo:</p>
              {courses.length === 0 && !busy && <p className="text-sm text-slate-500">No encontramos clases activas donde seas docente.</p>}
              <ul className="max-h-80 space-y-2 overflow-y-auto">
                {courses.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => chooseCourse(c)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      {c.section && <span className="block text-sm text-slate-500">{c.section}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {work && (
            <div className="space-y-3">
              {work.length === 0 ? (
                <p className="text-sm text-slate-500">Esta clase aún no tiene tareas publicadas en Classroom.</p>
              ) : (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Elige qué tareas traer. Las que ya trajiste se actualizan (título, instrucciones, fecha y puntos).</span>
                  </div>
                  <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                    {work.map((w) => {
                      const iw = toImportedWork(w);
                      return (
                        <li key={w.id}>
                          <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-slate-50">
                            <input
                              type="checkbox"
                              className="mt-1 size-5 accent-emerald-600"
                              checked={picked.has(w.id)}
                              onChange={(e) =>
                                setPicked((p) => {
                                  const n = new Set(p);
                                  if (e.target.checked) n.add(w.id);
                                  else n.delete(w.id);
                                  return n;
                                })
                              }
                            />
                            <span className="min-w-0 flex-1 text-sm">
                              <span className="font-semibold text-slate-900">{iw.title}</span>
                              <span className="mt-0.5 flex flex-wrap gap-x-3 text-slate-500">
                                <span>{WORK_TYPE[w.workType ?? "ASSIGNMENT"] ?? "Tarea"}</span>
                                <span>{iw.dueAt ? `Entrega: ${dueLabel(iw.dueAt)}` : "Sin fecha"}</span>
                                <span>{iw.maxPoints ? `${iw.maxPoints} pts` : "Sin puntos (se usarán 10)"}</span>
                                {imported.has(w.id) && <span className="font-semibold text-emerald-700">Ya importada</span>}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setOpen(false)}>
                      Cerrar
                    </Button>
                    <Button onClick={doImport} disabled={busy || picked.size === 0} className="bg-emerald-600 hover:bg-emerald-700">
                      Traer {picked.size || ""} tarea{picked.size === 1 ? "" : "s"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

/** "Traer entregas de Classroom" en una tarea importada. */
export function ClassroomSyncButton({
  classId,
  activityId,
  courseId,
  courseWorkId,
  className,
}: {
  classId: string;
  activityId: string;
  courseId: string | null;
  courseWorkId: string | null;
  className?: string;
}) {
  const router = useRouter();
  const prepError = usePrepare();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string; names?: string[] } | null>(null);

  function sync() {
    setMsg(null);
    if (!classroomConfigured()) return setMsg({ kind: "error", text: NOT_CONFIGURED });
    if (!courseId || !courseWorkId)
      return setMsg({ kind: "error", text: "Esta tarea no está vinculada con Classroom. Vuelve a traerla desde Actividades → Traer tareas de Classroom." });
    const tokenP = getClassroomToken();
    setBusy(true);
    tokenP
      .then(async (t) => {
        const [students, subs] = await Promise.all([listStudents(t, courseId), listSubmissions(t, courseId, courseWorkId)]);
        const rows = toSyncRows(subs, students);
        const res = await syncClassroomSubmissions(classId, activityId, rows);
        if (!res.ok) return setMsg({ kind: "error", text: res.error });
        const names = res.unmatched.map((e) => rows.find((r) => r.email === e)?.name ?? e);
        const delivered = rows.filter((r) => r.turned_in).length;
        setMsg({
          kind: "ok",
          text: `${delivered} de ${rows.length} entregaron en Classroom. Se copiaron ${res.synced} entrega${res.synced === 1 ? "" : "s"}${res.removed ? ` y se quitaron ${res.removed} que el estudiante retiró` : ""}.`,
          names,
        });
        router.refresh();
      })
      .catch((e: Error) => setMsg({ kind: "error", text: e.message }))
      .finally(() => setBusy(false));
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Button size="sm" onClick={sync} disabled={busy || (Boolean(prepError) && classroomConfigured())} className="bg-emerald-600 hover:bg-emerald-700" title={prepError ?? undefined}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Traer entregas de Classroom
      </Button>
      {msg && (
        <div
          className={cn("rounded-lg px-3 py-2 text-sm", msg.kind === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}
          role={msg.kind === "ok" ? "status" : "alert"}
        >
          {msg.text}
          {msg.names && msg.names.length > 0 && (
            <p className="mt-1">
              Entregaron, pero no están en tu lista de EvalúaQR (revisa que el correo coincida con el institucional o el personal): <strong>{msg.names.join(", ")}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Enlaces de lo que el estudiante subió a Classroom (se abren en Drive). */
export function ClassroomAttachments({ items }: { items: { title: string; url: string; type: string }[] }) {
  if (!items.length) return <p className="text-sm text-slate-500">Entregó en Classroom sin archivos adjuntos (marcó como entregado).</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((a, i) => (
        <a
          key={`${a.url}-${i}`}
          href={a.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:border-emerald-400"
        >
          <ExternalLink className="size-4 shrink-0 text-emerald-700" /> <span className="truncate">{a.title}</span>
        </a>
      ))}
    </div>
  );
}
