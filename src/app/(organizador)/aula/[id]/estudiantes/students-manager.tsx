"use client";

import {
  AlertTriangle,
  AtSign,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  CheckCircle2,
  Download,
  FileDown,
  FileUp,
  Pencil,
  Search,
  Send,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import Papa from "papaparse";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge, Card, EmptyState } from "@/components/ui/card";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { errorReport, parseRoster, ROSTER_TEMPLATE, type RosterParse } from "@/lib/aula/roster";
import { studentName, type ClassStudent } from "@/lib/aula/types";
import { downloadBlob, slugify } from "@/lib/qr";
import { cn, formatDate } from "@/lib/utils";
import type { ProfileView } from "@/lib/profile";
import { addStudent, importStudents, removeStudent, updateStudent } from "../../actions";
import { sendInvites, type InviteResult } from "../../invite-actions";

type Filter = "all" | "active" | "invited";

function csvBlob(text: string) {
  return new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
}

export function StudentsManager({
  classId,
  className,
  students,
  profiles = {},
  openImport,
  openAdd,
  mailEnabled = false,
}: {
  classId: string;
  className: string;
  students: ClassStudent[];
  profiles?: Record<string, ProfileView>;
  openImport?: boolean;
  openAdd?: boolean;
  mailEnabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [importOpen, setImportOpen] = useState(!!openImport);
  const [addOpen, setAddOpen] = useState(!!openAdd);
  const [editing, setEditing] = useState<ClassStudent | null>(null);
  const [viewing, setViewing] = useState<ClassStudent | null>(null);
  const profileOf = (s: ClassStudent) => (s.user_id ? profiles[s.user_id] : undefined);
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const notInvited = students.filter((s) => s.status === "invited" && !s.user_id && s.email && !s.invite_sent_at).length;

  function invite(ids?: string[], label?: string) {
    setNotice(null);
    start(async () => {
      const res = await sendInvites(classId, ids);
      setNotice(inviteNotice(res, label));
    });
  }

  const counts = {
    all: students.length,
    active: students.filter((s) => s.status === "active").length,
    invited: students.filter((s) => s.status === "invited").length,
  };
  const visible = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    return students.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (!q) return true;
      const hay = `${s.first_name} ${s.last_name} ${s.email ?? ""} ${s.alt_email ?? ""} ${s.student_number ?? ""} ${s.section ?? ""}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "");
      return hay.includes(q);
    });
  }, [students, query, filter]);

  function exportList() {
    const csv = Papa.unparse({
      fields: ["No.", "Apellidos", "Nombre", "Correo", "Correo personal", "Matrícula", "Grupo", "ID", "Estado", "Se unió"],
      data: students.map((s, i) => [
        i + 1,
        s.last_name,
        s.first_name,
        s.email ?? "",
        s.alt_email ?? "",
        s.student_number ?? "",
        s.section ?? "",
        s.extra_id ?? "",
        s.status === "active" ? "Activo" : "Invitado",
        s.joined_at ? formatDate(s.joined_at) : "",
      ]),
    });
    downloadBlob(`lista-${slugify(className)}.csv`, csvBlob(csv));
  }

  function confirmRemove(s: ClassStudent) {
    const msg =
      s.status === "active"
        ? `¿Quitar a ${studentName(s)} del grupo? Ya no verá este grupo en su cuenta.`
        : `¿Quitar la invitación de ${studentName(s)}?`;
    if (confirm(msg)) start(() => removeStudent(classId, s.id));
  }

  return (
    <Card className="rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar estudiantes">
          {(
            [
              ["all", "Todos"],
              ["active", "Activos"],
              ["invited", "Invitados"],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              onClick={() => setFilter(k)}
              className={cn(
                "rounded-full px-3 py-1 text-sm font-semibold",
                filter === k ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-violet-50",
              )}
            >
              {label} ({counts[k]})
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" /> Agregar
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setImportOpen(true)}>
            <Upload className="size-4" /> Importar lista
          </Button>
          {mailEnabled && notInvited > 0 && (
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() => {
                if (confirm(`¿Enviar el correo de invitación a ${notInvited} estudiante${notInvited === 1 ? "" : "s"} que aún no lo ${notInvited === 1 ? "ha" : "han"} recibido?`)) invite();
              }}
            >
              <Send className="size-4" /> {pending ? "Enviando…" : `Enviar invitaciones (${notInvited})`}
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={exportList} disabled={!students.length}>
            <Download className="size-4" /> Descargar lista
          </Button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={cn("mx-4 mt-4 flex items-start gap-2 rounded-lg px-3 py-2 text-sm", notice.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800")}
        >
          {notice.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />} {notice.text}
        </p>
      )}
      {students.length > 0 && (
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, correo o ID"
              aria-label="Buscar estudiante"
              className="pl-9"
            />
          </div>
        </div>
      )}

      {students.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Users className="size-10" />}
            title="Aún no hay estudiantes"
            description="Importa tu lista en CSV, agrégalos uno por uno o comparte el código del grupo."
            action={
              <Button onClick={() => setImportOpen(true)}>
                <Upload className="size-4" /> Importar lista
              </Button>
            }
          />
        </div>
      ) : visible.length === 0 ? (
        <p className="p-6 text-center text-sm text-slate-500">Ningún estudiante coincide con la búsqueda.</p>
      ) : (
        <>
          {/* Tabla (pantallas medianas en adelante) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">#</th>
                  <th className="px-4 py-2.5 font-semibold">Estudiante</th>
                  <th className="px-4 py-2.5 font-semibold">Correo</th>
                  <th className="px-4 py-2.5 font-semibold">ID</th>
                  <th className="px-4 py-2.5 font-semibold">Grupo</th>
                  <th className="px-4 py-2.5 font-semibold">Estado</th>
                  <th className="px-4 py-2.5">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((s, i) => (
                  <tr key={s.id} className="hover:bg-violet-50/40">
                    <td className="px-4 py-2.5 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-2.5">
                      <button type="button" onClick={() => setViewing(s)} className="flex items-center gap-3 text-left" title="Ver perfil">
                        <Avatar url={profileOf(s)?.avatar_url} name={studentName(s)} className="size-9 text-xs" />
                        <span className="font-medium text-slate-900 hover:text-violet-700 hover:underline">
                          {s.last_name}
                          {s.last_name && ", "}
                          {s.first_name}
                        </span>
                      </button>
                    </td>
                    <td className="max-w-56 truncate px-4 py-2.5 text-slate-600">{s.email}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.student_number}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.section}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge s={s} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <RowActions
                        onEdit={() => setEditing(s)}
                        onRemove={() => confirmRemove(s)}
                        onInvite={mailEnabled && canInvite(s) ? () => invite([s.id], studentName(s)) : undefined}
                        invited={!!s.invite_sent_at}
                        disabled={pending}
                        name={studentName(s)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Tarjetas (celular) */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {visible.map((s) => (
              <li key={s.id} className="flex items-start gap-3 p-4">
                <button type="button" onClick={() => setViewing(s)} aria-label={`Ver perfil de ${studentName(s)}`}>
                  <Avatar url={profileOf(s)?.avatar_url} name={studentName(s)} />
                </button>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => setViewing(s)} className="text-left font-medium text-slate-900">
                    {studentName(s)}
                  </button>
                  <div className="truncate text-sm text-slate-500">{s.email}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <StatusBadge s={s} />
                    {s.student_number && <span>Mat. {s.student_number}</span>}
                    {s.section && <span>Grupo {s.section}</span>}
                  </div>
                </div>
                <RowActions
                  onEdit={() => setEditing(s)}
                  onRemove={() => confirmRemove(s)}
                  onInvite={mailEnabled && canInvite(s) ? () => invite([s.id], studentName(s)) : undefined}
                  invited={!!s.invite_sent_at}
                  disabled={pending}
                  name={studentName(s)}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Perfil del estudiante">
        {viewing && <StudentProfile s={viewing} p={profileOf(viewing)} />}
      </Modal>
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Agregar estudiante">
        {addOpen && <StudentForm classId={classId} mailEnabled={mailEnabled} onDone={() => setAddOpen(false)} />}
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Editar estudiante">
        {editing && <StudentForm key={editing.id} classId={classId} student={editing} onDone={() => setEditing(null)} />}
      </Modal>
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Importar lista de estudiantes" size="xl">
        {importOpen && (
          <ImportWizard
            classId={classId}
            className={className}
            existingEmails={students.flatMap((s) => [s.email ?? "", s.alt_email ?? ""]).filter(Boolean)}
            mailEnabled={mailEnabled}
            onClose={() => setImportOpen(false)}
          />
        )}
      </Modal>
    </Card>
  );
}

function StudentProfile({ s, p }: { s: ClassStudent; p?: ProfileView }) {
  const wa = p?.phone?.replace(/[^0-9]/g, "");
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar url={p?.avatar_url} name={studentName(s)} className="size-20 text-xl ring-4 ring-lavender" />
        <div className="min-w-0">
          <div className="text-lg font-bold text-slate-900">{studentName(s)}</div>
          <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500">
            <StatusBadge s={s} />
            {s.student_number && <span>ID {s.student_number}</span>}
            {s.section && <span>Grupo {s.section}</span>}
          </div>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <Info icon={Mail} label="Correo" value={s.email} href={s.email ? `mailto:${s.email}` : undefined} />
        {s.alt_email && <Info icon={Mail} label="Correo personal" value={s.alt_email} href={`mailto:${s.alt_email}`} />}
        <Info icon={AtSign} label="Correo de contacto" value={p?.contact_email} href={p?.contact_email ? `mailto:${p.contact_email}` : undefined} />
        <Info icon={Phone} label="Teléfono" value={p?.phone} href={p?.phone ? `tel:${p.phone}` : undefined} />
        <Info icon={GraduationCap} label="Carrera o programa" value={p?.program} />
      </dl>
      {wa && wa.length >= 10 && (
        <a
          href={`https://wa.me/${wa.length === 10 ? "52" + wa : wa}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-[#1f9d55] px-3 py-2 text-sm font-semibold text-white hover:bg-[#18804a]"
        >
          <MessageCircle className="size-4" /> Escribir por WhatsApp
        </a>
      )}
      {p?.about && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sobre mí</div>
          <p className="mt-1 whitespace-pre-line text-slate-700">{p.about}</p>
        </div>
      )}
      {!s.user_id && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Aún no entra con su cuenta. Cuando lo haga, verás aquí su foto y datos de contacto.
        </p>
      )}
      {s.user_id && !p && <p className="text-sm text-slate-500">Todavía no completa su perfil.</p>}
    </div>
  );
}

function Info({ icon: Icon, label, value, href }: { icon: typeof Mail; label: string; value?: string | null; href?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-0.5 break-all text-slate-900">
        {value ? href ? <a href={href} className="text-violet-700 hover:underline">{value}</a> : value : <span className="text-slate-400">—</span>}
      </dd>
    </div>
  );
}

function StatusBadge({ s }: { s: ClassStudent }) {
  return s.status === "active" ? (
    <Badge tone="green">
      <CheckCircle2 className="size-3" /> Activo
    </Badge>
  ) : (
    <Badge
      tone="amber"
      title={
        s.invite_sent_at
          ? `Correo de invitación enviado el ${formatDate(s.invite_sent_at)}. Se activará cuando entre con su correo o con el código del grupo.`
          : "Se activará cuando entre con su correo o con el código del grupo"
      }
    >
      {s.invite_sent_at && <Mail className="size-3" />} Invitado
    </Badge>
  );
}

function canInvite(s: ClassStudent) {
  return s.status === "invited" && !s.user_id && !!s.email;
}

function inviteNotice(res: InviteResult, label?: string): { ok: boolean; text: string } {
  if (!res.ok) return { ok: false, text: res.error };
  if (!res.sent && res.skipped) return { ok: false, text: "Ya se envió hace unos minutos. Espera un poco para reenviarlo." };
  if (!res.sent) return { ok: false, text: "No hay estudiantes pendientes de invitar." };
  const parts = [label && res.sent === 1 ? `Invitación enviada a ${label}.` : `Se enviaron ${res.sent} correo${res.sent === 1 ? "" : "s"} de invitación.`];
  if (res.failed) parts.push(`${res.failed} no se pudo enviar.`);
  if (res.remaining) parts.push(`Quedan ${res.remaining} por enviar: vuelve a presionar “Enviar invitaciones”.`);
  return { ok: true, text: parts.join(" ") };
}

function RowActions({
  onEdit,
  onRemove,
  onInvite,
  invited,
  disabled,
  name,
}: {
  onEdit: () => void;
  onRemove: () => void;
  onInvite?: () => void;
  invited?: boolean;
  disabled?: boolean;
  name: string;
}) {
  const inviteLabel = `${invited ? "Reenviar" : "Enviar"} correo de invitación a ${name}`;
  return (
    <div className="flex shrink-0 justify-end gap-1">
      {onInvite && (
        <button
          type="button"
          onClick={onInvite}
          disabled={disabled}
          className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
          aria-label={inviteLabel}
          title={inviteLabel}
        >
          <Send className="size-4" />
        </button>
      )}
      <button type="button" onClick={onEdit} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label={`Editar a ${name}`}>
        <Pencil className="size-4" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
        aria-label={`Quitar a ${name}`}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

function StudentForm({ classId, student, mailEnabled, onDone }: { classId: string; student?: ClassStudent; mailEnabled?: boolean; onDone: () => void }) {
  const [state, action] = useActionState(student ? updateStudent : addStudent, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state?.ok && student) onDone();
  }
  useEffect(() => {
    if (state?.ok && !student) formRef.current?.reset();
  }, [state, student]);
  const linked = !!student?.user_id;
  return (
    <form ref={formRef} action={action} className="space-y-4">
      <input type="hidden" name="class_id" value={classId} />
      {student && <input type="hidden" name="id" value={student.id} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Nombre(s)" htmlFor="st-first" required>
          <Input id="st-first" name="first_name" required maxLength={80} defaultValue={student?.first_name} />
        </Field>
        <Field label="Apellidos" htmlFor="st-last">
          <Input id="st-last" name="last_name" maxLength={120} defaultValue={student?.last_name} />
        </Field>
        <Field
          label="Correo"
          htmlFor="st-email"
          required={!student}
          className="sm:col-span-2"
          hint={linked ? "Ya entró con su cuenta; el correo no se puede cambiar." : "Al crear su cuenta con este correo, entrará al grupo automáticamente."}
        >
          <Input id="st-email" name="email" type="email" required={!student} disabled={linked} maxLength={200} defaultValue={student?.email ?? ""} />
        </Field>
        <Field label="Correo personal (opcional)" htmlFor="st-alt" className="sm:col-span-2" hint="Si crea su cuenta con este correo, también entrará al grupo.">
          <Input id="st-alt" name="alt_email" type="email" maxLength={200} defaultValue={student?.alt_email ?? ""} />
        </Field>
        <Field label="ID / matrícula" htmlFor="st-num">
          <Input id="st-num" name="student_number" maxLength={40} defaultValue={student?.student_number ?? ""} />
        </Field>
        <Field label="Grupo / sección" htmlFor="st-sec">
          <Input id="st-sec" name="section" maxLength={40} defaultValue={student?.section ?? ""} placeholder="7A" />
        </Field>
        <Field label="ID externo (opcional)" htmlFor="st-id" hint="Otro identificador de tu escuela.">
          <Input id="st-id" name="extra_id" maxLength={60} defaultValue={student?.extra_id ?? ""} />
        </Field>
      </div>
      {!student && mailEnabled && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="send_invite" defaultChecked className="size-4 accent-violet-600" />
          Enviarle un correo de invitación con el enlace del grupo
        </label>
      )}
      <FormMessage state={state} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          {student ? "Cancelar" : "Cerrar"}
        </Button>
        <SubmitButton>{student ? "Guardar" : "Agregar"}</SubmitButton>
      </div>
    </form>
  );
}

const STATUS_INFO = {
  ok: { label: "Lista", cls: "bg-emerald-100 text-emerald-800" },
  error: { label: "Error", cls: "bg-red-100 text-red-800" },
  duplicate: { label: "Duplicado", cls: "bg-amber-100 text-amber-800" },
  existing: { label: "Ya en el grupo", cls: "bg-slate-200 text-slate-700" },
} as const;

function ImportWizard({
  classId,
  className,
  existingEmails,
  mailEnabled,
  onClose,
}: {
  classId: string;
  className: string;
  existingEmails: string[];
  mailEnabled: boolean;
  onClose: () => void;
}) {
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<RosterParse | null>(null);
  const [done, setDone] = useState<{ inserted: number; skipped: number; invite?: { ok: boolean; text: string } } | null>(null);
  const [sendEmail, setSendEmail] = useState(mailEnabled);
  const [error, setError] = useState<string | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [pasted, setPasted] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pending, start] = useTransition();

  async function onFile(file: File | undefined) {
    setError(null);
    setDone(null);
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("El archivo es muy grande (máx. 2 MB).");
      return;
    }
    if (/\.xlsx?$/i.test(file.name)) {
      setError("Ese es un archivo de Excel. Ábrelo, selecciona las columnas (con encabezados), cópialas y pégalas en “O pega la lista copiada de Excel”, o guárdalo como “CSV UTF-8”.");
      setPasteOpen(true);
      return;
    }
    readText(await file.text(), file.name);
  }

  function readText(text: string, name: string) {
    setError(null);
    setDone(null);
    setFileName(name);
    const parsed = parseRoster(text, existingEmails);
    if (!parsed.rows.length) {
      setError("El archivo no tiene filas con estudiantes.");
      setResult(null);
      return;
    }
    setResult(parsed);
  }

  const valid = result?.rows.filter((r) => r.status === "ok") ?? [];
  const problems = result ? result.rows.length - valid.length : 0;
  const blocked = !!result?.missingColumns.length;

  function doImport() {
    if (!result) return;
    start(async () => {
      const res = await importStudents(
        classId,
        valid.map((r) => r.entry),
      );
      if (!res.ok) return setError(res.error);
      let invite: { ok: boolean; text: string } | undefined;
      if (sendEmail && res.ids.length) invite = inviteNotice(await sendInvites(classId, res.ids));
      setDone({ inserted: res.inserted, skipped: res.skipped, invite });
    });
  }

  if (done) {
    return (
      <div className="space-y-4 py-4 text-center">
        <CheckCircle2 className="mx-auto size-14 text-turquoise-600" />
        <h3 className="text-xl font-bold text-slate-900">
          {done.inserted} estudiante{done.inserted === 1 ? "" : "s"} importado{done.inserted === 1 ? "" : "s"}
        </h3>
        <p className="mx-auto max-w-md text-slate-600">
          Quedaron como <strong>invitados</strong>. Entrarán al grupo automáticamente cuando creen su cuenta (o inicien sesión) con su correo.
          {done.invite ? "" : " Comparte también el enlace o el código del grupo."}
        </p>
        {done.invite && (
          <p
            role="status"
            className={cn("mx-auto flex max-w-md items-start gap-2 rounded-lg px-3 py-2 text-left text-sm", done.invite.ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}
          >
            <Send className="mt-0.5 size-4 shrink-0" /> {done.invite.text}
          </p>
        )}
        {problems > 0 && result && (
          <Button variant="secondary" onClick={() => downloadBlob(`errores-${slugify(className)}.csv`, csvBlob(errorReport(result.rows)))}>
            <FileDown className="size-4" /> Descargar las {problems} filas no importadas
          </Button>
        )}
        <div>
          <Button onClick={onClose}>Listo</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ol className="grid gap-3 text-sm sm:grid-cols-3">
        {[
          "Usa la lista que te da la escuela: ID, Nombre, Correo personal, Correo institucional.",
          "Súbela como CSV o copia las columnas en Excel y pégalas abajo.",
          "Revisa la vista previa y confirma.",
        ].map((t, i) => (
          <li key={t} className="flex gap-2 rounded-xl bg-lavender/60 p-3 text-violet-950">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet-600 text-xs font-bold text-white">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => downloadBlob("plantilla-estudiantes.csv", csvBlob(ROSTER_TEMPLATE))}>
          <FileDown className="size-4" /> Descargar plantilla
        </Button>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-300">
          <FileUp className="size-4" /> {fileName ? "Elegir otro archivo" : "Subir archivo CSV"}
          <input type="file" accept=".csv,text/csv,.txt,.xlsx,.xls" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {fileName && <span className="truncate text-sm text-slate-500">{fileName}</span>}
      </div>
      <p className="text-xs text-slate-500">
        Columnas en el orden de la escuela: <strong>ID, Nombre, Correo personal, Correo institucional</strong>. Se usa el correo
        institucional para vincular al estudiante; si entra con el personal, también se vincula. Incluye la fila de encabezados.
      </p>
      <details className="rounded-xl border border-slate-200 p-3 text-sm" open={pasteOpen} onToggle={(e) => setPasteOpen(e.currentTarget.open)}>
        <summary className="cursor-pointer font-medium text-violet-800">O pega la lista copiada de Excel</summary>
        <textarea
          aria-label="Lista pegada desde Excel"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          rows={6}
          placeholder={"ID\tNombre\tCorreo personal\tCorreo institucional\n00000123456\tAna López García\tana@gmail.com\tana.lopez@potros.itson.edu.mx"}
          className="mt-2 w-full rounded-lg border border-slate-300 p-2 font-mono text-xs focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
        />
        <div className="mt-2 flex justify-end">
          <Button size="sm" onClick={() => readText(pasted, "Lista pegada")} disabled={!pasted.trim()}>
            Revisar lista pegada
          </Button>
        </div>
      </details>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {result && (
        <div className="space-y-3">
          {blocked && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              Faltan columnas: <strong>{result.missingColumns.join(", ")}</strong>. Revisa que la primera fila tenga los encabezados (ID, Nombre, Correo personal, Correo institucional).
            </p>
          )}
          {result.unknownColumns.length > 0 && (
            <p className="text-xs text-slate-500">Se ignorarán estas columnas: {result.unknownColumns.join(", ")}.</p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-800">{valid.length} listas para importar</span>
            {problems > 0 && <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800">{problems} con problemas</span>}
            {problems > 0 && (
              <>
                <label className="ml-auto inline-flex items-center gap-2 text-slate-600">
                  <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="accent-violet-600" />
                  Ver solo problemas
                </label>
                <Button size="sm" variant="secondary" onClick={() => downloadBlob(`errores-${slugify(className)}.csv`, csvBlob(errorReport(result.rows)))}>
                  <FileDown className="size-4" /> Reporte de errores
                </Button>
              </>
            )}
          </div>
          <div className="max-h-80 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Línea</th>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Correo institucional</th>
                  <th className="px-3 py-2">Correo personal</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows
                  .filter((r) => !onlyProblems || r.status !== "ok")
                  .map((r) => (
                    <tr key={r.line} className={r.status === "error" ? "bg-red-50/50" : undefined}>
                      <td className="px-3 py-1.5 text-slate-400">{r.line}</td>
                      <td className="px-3 py-1.5">{r.entry.student_number}</td>
                      <td className="px-3 py-1.5">{`${r.entry.first_name} ${r.entry.last_name}`.trim() || <em className="text-red-600">vacío</em>}</td>
                      <td className="max-w-48 truncate px-3 py-1.5">{r.entry.email || <em className="text-red-600">vacío</em>}</td>
                      <td className="max-w-48 truncate px-3 py-1.5 text-slate-500">{r.entry.alt_email}</td>
                      <td className="px-3 py-1.5">
                        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_INFO[r.status].cls)}>{STATUS_INFO[r.status].label}</span>
                        {r.problems.length > 0 && <div className="mt-0.5 text-xs text-slate-500">{r.problems.join("; ")}</div>}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {mailEnabled ? (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="size-4 accent-violet-600" />
              Enviar a cada estudiante un correo de invitación con el enlace y el código del grupo
            </label>
          ) : (
            <p className="text-xs text-slate-500">El envío de correos de invitación aún no está activado; comparte el enlace o el código del grupo.</p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={doImport} disabled={blocked || !valid.length || pending}>
              {pending ? (sendEmail ? "Importando y enviando…" : "Importando…") : `Importar ${valid.length} estudiante${valid.length === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
