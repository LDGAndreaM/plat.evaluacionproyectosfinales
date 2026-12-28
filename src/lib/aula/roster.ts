import Papa from "papaparse";

/** Fila ya normalizada para guardar en class_students. */
export interface RosterEntry {
  first_name: string;
  last_name: string;
  email: string;
  /** Segundo correo (p. ej. el personal); también sirve para vincular la cuenta. */
  alt_email: string | null;
  student_number: string | null;
  section: string | null;
  extra_id: string | null;
}

export type RowStatus = "ok" | "error" | "duplicate" | "existing";

export interface RosterRow {
  line: number; // línea del archivo (1 = encabezados)
  entry: RosterEntry;
  status: RowStatus;
  problems: string[];
  /** Correos tal como venían en el archivo (para el reporte de errores). */
  source: { personal: string; institutional: string };
}

export interface RosterParse {
  rows: RosterRow[];
  missingColumns: string[];
  unknownColumns: string[];
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

type Column = "first_name" | "last_name" | "inst_email" | "personal_email" | "student_number" | "section" | "extra_id" | "id";

const HEADER_MAP: Record<string, Column> = {
  nombre: "first_name",
  nombres: "first_name",
  "nombre completo": "first_name",
  "nombre del alumno": "first_name",
  "nombre del estudiante": "first_name",
  alumno: "first_name",
  estudiante: "first_name",
  "first name": "first_name",
  apellido: "last_name",
  apellidos: "last_name",
  "apellido s": "last_name",
  "last name": "last_name",
  correo: "inst_email",
  "correo electronico": "inst_email",
  "correo institucional": "inst_email",
  "correo electronico institucional": "inst_email",
  "email institucional": "inst_email",
  "e mail institucional": "inst_email",
  email: "inst_email",
  "e mail": "inst_email",
  mail: "inst_email",
  "correo personal": "personal_email",
  "correo electronico personal": "personal_email",
  "email personal": "personal_email",
  "e mail personal": "personal_email",
  "correo alterno": "personal_email",
  matricula: "student_number",
  "no de control": "student_number",
  "numero de control": "student_number",
  grupo: "section",
  seccion: "section",
  id: "id",
  "id alumno": "id",
  "id del alumno": "id",
  "id externo": "extra_id",
};

export function normalizeHeader(h: string) {
  return h
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Mismo orden que la lista que entrega la escuela. */
export const ROSTER_HEADERS = ["ID", "Nombre", "Correo personal", "Correo institucional"] as const;

export const ROSTER_TEMPLATE =
  ROSTER_HEADERS.join(",") +
  "\n" +
  "00000123456,Ana Sofía López García,ana.lopez@gmail.com,ana.lopez123456@potros.itson.edu.mx\n" +
  "00000123457,Luis Ramírez Soto,luis.ramirez@hotmail.com,luis.ramirez123457@potros.itson.edu.mx\n";

const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

const LOWER_WORDS = new Set(["de", "del", "la", "las", "los", "y", "e", "van", "von", "da", "di"]);

/** "ANA SOFÍA DE LA CRUZ" → "Ana Sofía de la Cruz". Solo si viene todo en mayúsculas. */
export function tidyName(v: string) {
  if (!/[A-ZÁÉÍÓÚÑÜ]/.test(v) || v !== v.toUpperCase()) return v;
  return v
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && LOWER_WORDS.has(w) ? w : w.replace(/(^|[-'])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())))
    .join(" ");
}

/**
 * Lee la lista de alumnos (CSV o columnas pegadas desde Excel) y valida cada fila.
 * Formato de la escuela: ID, Nombre, Correo personal, Correo institucional.
 * También acepta el formato anterior (Nombre, Apellidos, Correo, Matrícula, Grupo, ID).
 * `existingEmails` son los correos que ya están en el grupo (en minúsculas).
 */
export function parseRoster(text: string, existingEmails: Iterable<string> = []): RosterParse {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const headers = parsed.meta.fields ?? [];
  const mapping = new Map<string, Column>();
  const unknownColumns: string[] = [];
  const taken = () => new Set(mapping.values());
  for (const h of headers) {
    const key = HEADER_MAP[normalizeHeader(h)];
    if (key && !taken().has(key)) mapping.set(h, key);
    else if (h) unknownColumns.push(h);
  }
  // "ID" es la matrícula, salvo que ya venga una columna de matrícula
  for (const [h, key] of mapping) {
    if (key !== "id") continue;
    const t = taken();
    if (!t.has("student_number")) mapping.set(h, "student_number");
    else if (!t.has("extra_id")) mapping.set(h, "extra_id");
    else {
      mapping.delete(h);
      unknownColumns.push(h);
    }
  }
  const found = taken();
  const missingColumns: string[] = [];
  if (!found.has("first_name")) missingColumns.push("Nombre");
  if (!found.has("inst_email") && !found.has("personal_email")) missingColumns.push("Correo institucional");

  const existing = new Set([...existingEmails].map((e) => e.toLowerCase()));
  const seenEmails = new Map<string, number>();
  const seenNumbers = new Map<string, number>();
  const rows: RosterRow[] = [];

  parsed.data.forEach((raw, i) => {
    const v: Partial<Record<Column, string>> = {};
    for (const [h, key] of mapping) v[key] = clean(raw[h]);
    const inst = (v.inst_email ?? "").toLowerCase();
    const personal = (v.personal_email ?? "").toLowerCase();
    const email = inst || personal;
    const e: RosterEntry = {
      first_name: tidyName(v.first_name ?? ""),
      last_name: tidyName(v.last_name ?? ""),
      email,
      alt_email: personal && personal !== email ? personal : null,
      student_number: v.student_number || null,
      section: v.section || null,
      extra_id: v.extra_id || null,
    };
    const line = i + 2;
    const problems: string[] = [];
    let status: RowStatus = "ok";

    if (!e.first_name) problems.push("Falta el nombre");
    if (!e.email) problems.push("Falta el correo");
    else if (!EMAIL_RE.test(e.email)) problems.push(`Correo no válido: ${e.email}`);
    if (e.alt_email && !EMAIL_RE.test(e.alt_email)) problems.push(`Correo personal no válido: ${e.alt_email}`);
    if (e.first_name.length > 80) problems.push("El nombre es muy largo (máx. 80)");
    if (e.last_name.length > 120) problems.push("Los apellidos son muy largos (máx. 120)");
    if ((e.student_number?.length ?? 0) > 40) problems.push("El ID / matrícula es muy largo (máx. 40)");
    if ((e.section?.length ?? 0) > 40) problems.push("El grupo es muy largo (máx. 40)");
    if ((e.extra_id?.length ?? 0) > 60) problems.push("El ID externo es muy largo (máx. 60)");
    if (problems.length) status = "error";

    const mails = [e.email, e.alt_email].filter((m): m is string => !!m);
    if (status === "ok") {
      const prevLine = mails.map((m) => seenEmails.get(m)).find(Boolean);
      const prevNum = e.student_number ? seenNumbers.get(e.student_number) : undefined;
      if (prevLine) {
        status = "duplicate";
        problems.push(`Correo repetido (igual que la línea ${prevLine})`);
      } else if (prevNum) {
        status = "duplicate";
        problems.push(`ID / matrícula repetido (igual que la línea ${prevNum})`);
      } else if (mails.some((m) => existing.has(m))) {
        status = "existing";
        problems.push("Ya está en el grupo");
      }
    }
    for (const m of mails) if (!seenEmails.has(m)) seenEmails.set(m, line);
    if (e.student_number && !seenNumbers.has(e.student_number)) seenNumbers.set(e.student_number, line);
    rows.push({ line, entry: e, status, problems, source: { personal, institutional: inst } });
  });

  return { rows, missingColumns, unknownColumns };
}

/** CSV con las filas que no se importarán y el motivo. */
export function errorReport(rows: RosterRow[]): string {
  const bad = rows.filter((r) => r.status !== "ok");
  return Papa.unparse({
    fields: ["Línea", "ID", "Nombre", "Correo personal", "Correo institucional", "Problema"],
    data: bad.map((r) => [
      r.line,
      r.entry.student_number ?? "",
      `${r.entry.first_name} ${r.entry.last_name}`.trim(),
      r.source.personal,
      r.source.institutional,
      r.problems.join("; "),
    ]),
  });
}
