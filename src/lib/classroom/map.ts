// Conversión de los datos de la API de Google Classroom a lo que guarda EvalúaQR (sin red: fácil de probar).

export interface GcDate {
  year?: number;
  month?: number;
  day?: number;
}
export interface GcTime {
  hours?: number;
  minutes?: number;
}

export interface GcCourse {
  id: string;
  name: string;
  section?: string;
  alternateLink?: string;
  courseState?: string;
}

export interface GcCourseWork {
  id: string;
  title: string;
  description?: string;
  state?: string;
  workType?: string;
  alternateLink?: string;
  maxPoints?: number;
  dueDate?: GcDate;
  dueTime?: GcTime;
  creationTime?: string;
}

interface GcAttachment {
  driveFile?: { title?: string; alternateLink?: string };
  link?: { title?: string; url?: string };
  youTubeVideo?: { title?: string; alternateLink?: string };
  form?: { title?: string; formUrl?: string; responseUrl?: string };
}

export interface GcSubmission {
  id: string;
  userId: string;
  state?: string;
  late?: boolean;
  updateTime?: string;
  assignmentSubmission?: { attachments?: GcAttachment[] };
  submissionHistory?: { stateHistory?: { state?: string; stateTimestamp?: string } }[];
}

export interface GcStudent {
  userId: string;
  profile?: { emailAddress?: string; name?: { fullName?: string } };
}

/** Lo que se manda a EvalúaQR al importar una tarea. */
export interface ImportedWork {
  id: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  maxPoints: number | null;
  url: string | null;
}

/** Fila para sync_classroom_submissions. */
export interface SyncRow {
  email: string;
  name: string;
  classroom_id: string;
  turned_in: boolean;
  submitted_at: string | null;
  late: boolean;
  attachments: { title: string; url: string; type: string }[];
}

const CLASSROOM_URL = /^https:\/\/classroom\.google\.com\//;

/** Fecha de entrega (Classroom la da en UTC). Sin hora: fin del día. */
export function courseWorkDueAt(w: Pick<GcCourseWork, "dueDate" | "dueTime">): string | null {
  const d = w.dueDate;
  if (!d?.year || !d.month || !d.day) return null;
  const t = w.dueTime;
  const hasTime = t && (t.hours != null || t.minutes != null);
  const ms = Date.UTC(d.year, d.month - 1, d.day, hasTime ? (t.hours ?? 0) : 23, hasTime ? (t.minutes ?? 0) : 59);
  return new Date(ms).toISOString();
}

export function toImportedWork(w: GcCourseWork): ImportedWork {
  return {
    id: w.id,
    title: (w.title || "Tarea de Classroom").slice(0, 200),
    description: w.description?.trim() ? w.description.trim().slice(0, 10000) : null,
    dueAt: courseWorkDueAt(w),
    maxPoints: typeof w.maxPoints === "number" && w.maxPoints > 0 ? Math.min(1000, w.maxPoints) : null,
    url: w.alternateLink && CLASSROOM_URL.test(w.alternateLink) ? w.alternateLink : null,
  };
}

function attachmentOf(a: GcAttachment): { title: string; url: string; type: string } | null {
  if (a.driveFile?.alternateLink) return { title: a.driveFile.title || "Archivo de Drive", url: a.driveFile.alternateLink, type: "drive" };
  if (a.link?.url) return { title: a.link.title || a.link.url, url: a.link.url, type: "link" };
  if (a.youTubeVideo?.alternateLink) return { title: a.youTubeVideo.title || "Video de YouTube", url: a.youTubeVideo.alternateLink, type: "youtube" };
  if (a.form?.responseUrl || a.form?.formUrl)
    return { title: a.form.title || "Formulario", url: (a.form.responseUrl || a.form.formUrl)!, type: "form" };
  return null;
}

/** Entregó si está "TURNED_IN" o ya se la devolvieron ("RETURNED") después de entregarla. */
export function isTurnedIn(s: GcSubmission) {
  if (s.state === "TURNED_IN") return true;
  if (s.state === "RETURNED") return (s.submissionHistory ?? []).some((h) => h.stateHistory?.state === "TURNED_IN");
  return false;
}

function lastTurnIn(s: GcSubmission): string | null {
  const times = (s.submissionHistory ?? [])
    .map((h) => h.stateHistory)
    .filter((h) => h?.state === "TURNED_IN" && h.stateTimestamp)
    .map((h) => h!.stateTimestamp!);
  return times.sort().at(-1) ?? s.updateTime ?? null;
}

/** Une entregas y lista de alumnos (para el correo). Las que no tienen correo se omiten. */
export function toSyncRows(subs: GcSubmission[], students: GcStudent[]): SyncRow[] {
  const byId = new Map(students.map((s) => [s.userId, s]));
  const rows: SyncRow[] = [];
  for (const s of subs) {
    const st = byId.get(s.userId);
    const email = st?.profile?.emailAddress?.trim().toLowerCase();
    if (!email) continue;
    const turned = isTurnedIn(s);
    rows.push({
      email,
      name: st?.profile?.name?.fullName ?? email,
      classroom_id: s.id,
      turned_in: turned,
      submitted_at: turned ? lastTurnIn(s) : null,
      late: Boolean(s.late),
      attachments: (s.assignmentSubmission?.attachments ?? [])
        .map(attachmentOf)
        .filter((a): a is NonNullable<typeof a> => a != null && /^https:\/\//i.test(a.url))
        .slice(0, 20),
    });
  }
  return rows;
}
