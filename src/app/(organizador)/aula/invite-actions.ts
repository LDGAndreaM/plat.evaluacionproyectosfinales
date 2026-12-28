"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireTeacher } from "@/lib/auth";
import { buildInvite } from "@/lib/email/invite";
import { mailConfigured, sendMail } from "@/lib/email/mailer";
import { siteUrl } from "@/lib/utils";

const MAX_PER_CALL = 150;

/** Dirección desde la que el docente usa la app (la misma que verán sus estudiantes). */
async function requestOrigin() {
  const env = siteUrl();
  if (!env.includes("localhost")) return env;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return env;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
/** No reenviar a la misma persona antes de esto (evita dobles clics y abuso). */
const RESEND_AFTER_MS = 10 * 60 * 1000;

export type InviteResult =
  | { ok: true; sent: number; failed: number; skipped: number; remaining: number }
  | { ok: false; error: string };

/**
 * Envía el correo de invitación a estudiantes invitados (que aún no entran con su cuenta).
 * `ids`: estudiantes concretos (p. ej. los recién importados o un reenvío). Sin ids: todos los que aún no lo recibieron.
 */
export async function sendInvites(classId: string, ids?: string[]): Promise<InviteResult> {
  const { supabase, userId } = await requireTeacher();
  if (!mailConfigured()) return { ok: false, error: "El envío de correos aún no está configurado en la plataforma." };

  const { data: cls } = await supabase.from("classes").select("id, name, subject, join_code, join_enabled, archived_at").eq("id", classId).maybeSingle();
  if (!cls) return { ok: false, error: "No tienes acceso a este grupo." };
  if (cls.archived_at || !cls.join_enabled) return { ok: false, error: "Activa “Permitir que se unan” en el grupo antes de enviar invitaciones." };

  let q = supabase
    .from("class_students")
    .select("id, first_name, last_name, email, alt_email, invite_sent_at")
    .eq("class_id", classId)
    .eq("status", "invited")
    .is("user_id", null)
    .not("email", "is", null);
  if (ids?.length) q = q.in("id", ids.slice(0, 1000));
  else q = q.is("invite_sent_at", null);
  const { data: rows, error } = await q;
  if (error) return { ok: false, error: "No se pudo leer la lista de estudiantes." };

  const now = Date.now();
  const eligible = (rows ?? []).filter((r) => !r.invite_sent_at || now - new Date(r.invite_sent_at).getTime() > RESEND_AFTER_MS);
  const skipped = (rows?.length ?? 0) - eligible.length;
  const batch = eligible.slice(0, MAX_PER_CALL);

  const { data: me } = await supabase.from("organizers").select("full_name, email").eq("id", userId).maybeSingle();
  const teacher = me?.full_name?.trim() || "Tu docente";
  const site = await requestOrigin();

  const sentIds: string[] = [];
  let failed = 0;
  for (const r of batch) {
    const emails = [r.email!, r.alt_email].filter((m): m is string => !!m);
    try {
      await sendMail(emails, {
        ...buildInvite({
          student: `${r.first_name} ${r.last_name}`,
          emails,
          teacher,
          className: cls.name,
          subject: cls.subject,
          code: cls.join_code,
          site,
        }),
        fromName: `${teacher} vía EvalúaQR`,
        replyTo: me?.email ?? undefined,
      });
      sentIds.push(r.id);
    } catch (e) {
      failed++;
      console.error("[invitación]", (e as Error).message);
      // Si Gmail rechaza por límite o credenciales, no seguir intentando
      if (/auth|limit|quota|421|454|535|550 5\.4\.5/i.test((e as Error).message)) break;
    }
  }
  if (sentIds.length) {
    await supabase.from("class_students").update({ invite_sent_at: new Date().toISOString() }).in("id", sentIds);
    revalidatePath(`/aula/${classId}`, "layout");
  }
  if (!sentIds.length && failed) return { ok: false, error: "No se pudieron enviar los correos. Inténtalo más tarde." };
  return { ok: true, sent: sentIds.length, failed, skipped, remaining: Math.max(0, eligible.length - batch.length) };
}
