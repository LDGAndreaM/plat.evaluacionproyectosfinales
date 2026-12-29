"use server";

import { revalidatePath } from "next/cache";
import { requireTeacher } from "@/lib/auth";
import type { ImportedWork, SyncRow } from "@/lib/classroom/map";

const UUID = /^[0-9a-f-]{36}$/i;
const GC_ID = /^[0-9]{1,30}$/;
const CLASSROOM_URL = /^https:\/\/classroom\.google\.com\//;

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Vincula (o desvincula con null) el grupo con una clase de Classroom. */
export async function linkClassroomCourse(classId: string, course: { id: string; name: string; url: string | null } | null): Promise<Result> {
  const { supabase } = await requireTeacher();
  if (!UUID.test(classId)) return { ok: false, error: "Grupo no válido." };
  if (course && !GC_ID.test(course.id)) return { ok: false, error: "Clase de Classroom no válida." };
  const { error } = await supabase
    .from("classes")
    .update({
      classroom_course_id: course?.id ?? null,
      classroom_course_name: course ? String(course.name).slice(0, 200) : null,
      classroom_course_url: course?.url && CLASSROOM_URL.test(course.url) ? course.url.slice(0, 500) : null,
    })
    .eq("id", classId);
  if (error) return { ok: false, error: "No se pudo guardar la vinculación." };
  revalidatePath(`/aula/${classId}`, "layout");
  return { ok: true };
}

/** Crea o actualiza en EvalúaQR las tareas elegidas de Classroom. */
export async function importClassroomWork(classId: string, items: ImportedWork[]): Promise<Result<{ created: number; updated: number }>> {
  const { supabase } = await requireTeacher();
  if (!UUID.test(classId)) return { ok: false, error: "Grupo no válido." };
  const list = (Array.isArray(items) ? items : []).filter((w) => GC_ID.test(String(w.id))).slice(0, 200);
  if (!list.length) return { ok: false, error: "Elige al menos una tarea." };

  const { data: cls } = await supabase.from("classes").select("id, classroom_course_id").eq("id", classId).maybeSingle();
  if (!cls) return { ok: false, error: "No tienes acceso a este grupo." };
  if (!cls.classroom_course_id) return { ok: false, error: "Primero vincula el grupo con una clase de Classroom." };

  const { data: existing } = await supabase
    .from("activities")
    .select("id, classroom_coursework_id")
    .eq("class_id", classId)
    .in("classroom_coursework_id", list.map((w) => w.id));
  const have = new Map((existing ?? []).map((a) => [a.classroom_coursework_id as string, a.id as string]));

  const fields = (w: ImportedWork) => {
    const due = w.dueAt && !Number.isNaN(Date.parse(w.dueAt)) ? new Date(w.dueAt).toISOString() : null;
    return {
      title: String(w.title || "Tarea de Classroom").trim().slice(0, 200) || "Tarea de Classroom",
      instructions: w.description ? String(w.description).slice(0, 10000) : null,
      due_at: due,
      classroom_url: w.url && CLASSROOM_URL.test(w.url) ? w.url.slice(0, 500) : null,
    };
  };

  let created = 0;
  let updated = 0;
  for (const w of list) {
    const id = have.get(w.id);
    if (id) {
      const patch: Record<string, unknown> = fields(w);
      if (w.maxPoints && w.maxPoints > 0) patch.max_score = Math.min(1000, w.maxPoints);
      const { error } = await supabase.from("activities").update(patch).eq("id", id);
      if (!error) updated++;
    } else {
      const { error } = await supabase.from("activities").insert({
        class_id: classId,
        ...fields(w),
        kind: "task",
        mode: "individual",
        status: "published",
        allow_late: true,
        max_attempts: 1,
        max_score: w.maxPoints && w.maxPoints > 0 ? Math.min(1000, w.maxPoints) : 10,
        accept_text: false,
        accept_files: false,
        accept_link: false,
        submit_in: "classroom",
        classroom_coursework_id: w.id,
      });
      if (!error) created++;
    }
  }
  revalidatePath(`/aula/${classId}`, "layout");
  if (!created && !updated) return { ok: false, error: "No se pudo importar ninguna tarea." };
  return { ok: true, created, updated };
}

/** Copia las entregas de Classroom (solo enlaces) para calificarlas aquí. */
export async function syncClassroomSubmissions(
  classId: string,
  activityId: string,
  rows: SyncRow[],
): Promise<Result<{ synced: number; removed: number; unmatched: string[] }>> {
  const { supabase } = await requireTeacher();
  if (!UUID.test(classId) || !UUID.test(activityId)) return { ok: false, error: "Actividad no válida." };
  const clean = (Array.isArray(rows) ? rows : []).slice(0, 500).map((r) => ({
    email: String(r.email ?? "").slice(0, 200),
    classroom_id: String(r.classroom_id ?? "").slice(0, 100),
    turned_in: Boolean(r.turned_in),
    submitted_at: r.submitted_at && !Number.isNaN(Date.parse(r.submitted_at)) ? r.submitted_at : null,
    late: Boolean(r.late),
    attachments: (Array.isArray(r.attachments) ? r.attachments : []).slice(0, 20),
  }));
  const { data, error } = await supabase.rpc("sync_classroom_submissions", { aid: activityId, rows: clean });
  if (error) return { ok: false, error: error.message || "No se pudieron copiar las entregas." };
  const res = data as { synced: number; removed: number; unmatched: string[] };
  revalidatePath(`/aula/${classId}`, "layout");
  return { ok: true, synced: res.synced ?? 0, removed: res.removed ?? 0, unmatched: res.unmatched ?? [] };
}
