"use client";

import { GOOGLE_CLIENT_ID, loadGsi, type GsiTokenClient, type GsiTokenResponse } from "@/lib/google/gsi";
import type { GcCourse, GcCourseWork, GcStudent, GcSubmission } from "./map";

/** Solo lectura: clases, tareas, entregas y correos de los alumnos. */
export const CLASSROOM_SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.students.readonly",
  "https://www.googleapis.com/auth/classroom.rosters.readonly",
  "https://www.googleapis.com/auth/classroom.profile.emails",
];

export function classroomConfigured() {
  return Boolean(GOOGLE_CLIENT_ID);
}

let tokenClient: GsiTokenClient | null = null;
let cached: { token: string; exp: number } | null = null;
let waiting: { resolve: (t: string) => void; reject: (e: Error) => void } | null = null;

function onToken(r: GsiTokenResponse) {
  const w = waiting;
  waiting = null;
  if (!w) return;
  if (r.error || !r.access_token) return w.reject(new Error(r.error === "access_denied" ? "No diste permiso para leer Classroom." : r.error_description || "Google no dio permiso."));
  const oauth2 = window.google?.accounts?.oauth2;
  if (oauth2 && !oauth2.hasGrantedAllScopes(r, ...CLASSROOM_SCOPES))
    return w.reject(new Error("Faltó marcar alguno de los permisos. Vuelve a conectar y deja marcadas todas las casillas."));
  cached = { token: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 60_000 };
  w.resolve(r.access_token);
}

/** Carga Google antes del clic, para que la ventana de permisos no la bloquee el navegador. */
export async function prepareClassroom() {
  if (!GOOGLE_CLIENT_ID) throw new Error("Falta configurar NEXT_PUBLIC_GOOGLE_CLIENT_ID en Vercel.");
  if (tokenClient) return;
  const accounts = await loadGsi();
  if (!accounts.oauth2) throw new Error("No cargó Google.");
  tokenClient ??= accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: CLASSROOM_SCOPES.join(" "),
    include_granted_scopes: true,
    callback: onToken,
    error_callback: (e) => {
      const w = waiting;
      waiting = null;
      w?.reject(
        new Error(
          e.type === "popup_failed_to_open"
            ? "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes de este sitio o prueba en una ventana privada."
            : e.type === "popup_closed"
              ? "Cerraste la ventana de Google antes de terminar."
              : e.message || "No se pudo conectar con Google.",
        ),
      );
    },
  });
}

export function hasClassroomToken() {
  return Boolean(cached && cached.exp > Date.now());
}

/** Pide (o reutiliza) el permiso. Llamar directamente desde el clic del botón. */
export function getClassroomToken(): Promise<string> {
  if (cached && cached.exp > Date.now()) return Promise.resolve(cached.token);
  if (!tokenClient) return Promise.reject(new Error("Google aún está cargando. Intenta de nuevo en un segundo."));
  waiting?.reject(new Error("Se canceló la solicitud anterior."));
  const p = new Promise<string>((resolve, reject) => (waiting = { resolve, reject }));
  tokenClient.requestAccessToken();
  return p;
}

function friendly(status: number, msg: string) {
  if (status === 401) return "El permiso de Google venció. Vuelve a presionar el botón.";
  if (/has not been used|is disabled|SERVICE_DISABLED/i.test(msg))
    return "Falta activar la API de Google Classroom en Google Cloud (paso 1 de la guía).";
  if (status === 403)
    return "Google no dejó leer Classroom con esta cuenta. Si es tu cuenta de la escuela, puede que el administrador tenga bloqueadas las apps externas.";
  if (status === 404) return "No se encontró la clase o la tarea en Classroom (¿se borró o se archivó?).";
  return msg || `Error de Classroom (${status}).`;
}

async function gcList<T>(token: string, path: string, key: string, params: Record<string, string> = {}): Promise<T[]> {
  const out: T[] = [];
  let pageToken = "";
  for (let i = 0; i < 30; i++) {
    const q = new URLSearchParams({ pageSize: "100", ...params, ...(pageToken ? { pageToken } : {}) });
    const res = await fetch(`https://classroom.googleapis.com/v1/${path}?${q}`, { headers: { Authorization: `Bearer ${token}` } });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: { message?: string }; nextPageToken?: string };
    if (!res.ok) {
      if (res.status === 401) cached = null;
      throw new Error(friendly(res.status, json.error?.message ?? ""));
    }
    out.push(...((json[key] as T[]) ?? []));
    pageToken = json.nextPageToken ?? "";
    if (!pageToken) break;
  }
  return out;
}

export function listMyCourses(token: string) {
  return gcList<GcCourse>(token, "courses", "courses", { teacherId: "me", courseStates: "ACTIVE" });
}

export function listCourseWork(token: string, courseId: string) {
  return gcList<GcCourseWork>(token, `courses/${encodeURIComponent(courseId)}/courseWork`, "courseWork", {
    courseWorkStates: "PUBLISHED",
    orderBy: "updateTime desc",
  });
}

export function listStudents(token: string, courseId: string) {
  return gcList<GcStudent>(token, `courses/${encodeURIComponent(courseId)}/students`, "students");
}

export function listSubmissions(token: string, courseId: string, workId: string) {
  return gcList<GcSubmission>(
    token,
    `courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(workId)}/studentSubmissions`,
    "studentSubmissions",
  );
}
