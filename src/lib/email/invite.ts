/** Correo de invitación a un grupo (HTML y texto). Sin dependencias del servidor para poder probarlo. */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildInvite(opts: {
  student: string;
  emails: string[];
  teacher: string;
  className: string;
  subject?: string | null;
  code: string;
  site: string;
}) {
  const first = opts.student.trim().split(/\s+/)[0] || "";
  const link = `${opts.site}/unirse/${encodeURIComponent(opts.code)}`;
  const teacher = opts.teacher.trim() || "Tu docente";
  const simple = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const subj = opts.subject?.trim();
  const group = subj && !simple(opts.className).includes(simple(subj)) ? `${opts.className} (${subj})` : opts.className;
  const mails = opts.emails.join(" o ");
  const subject = `${teacher} te invitó al grupo ${opts.className} en EvalúaQR`;

  const text = [
    `Hola${first ? ` ${first}` : ""}:`,
    ``,
    `${teacher} te agregó al grupo ${group} en EvalúaQR, donde verás avisos, actividades, asistencia y calificaciones.`,
    ``,
    `1. Entra a ${link}`,
    `2. Presiona "Continuar con Google" y elige ${mails},`,
    `   o crea tu cuenta con ese correo. Así entrarás al grupo automáticamente.`,
    ``,
    `Código del grupo: ${opts.code}`,
    ``,
    `Si no esperabas este correo, puedes ignorarlo.`,
    `EvalúaQR es una herramienta independiente creada por un docente; no es oficial de ninguna institución.`,
  ].join("\n");

  const html = `<!doctype html><html lang="es-MX"><body style="margin:0;background:#f7f5fd;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f5fd;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border-radius:16px;padding:28px">
    <tr><td>
      <img src="${opts.site}/brand/evaluaqr-logo.png" alt="EvalúaQR" width="150" style="display:block;height:auto">
      <p style="font-size:16px;color:#1e1b4b;margin:22px 0 0">Hola${first ? ` ${esc(first)}` : ""}:</p>
      <p style="font-size:15px;color:#334155;line-height:1.55;margin:10px 0 0"><strong>${esc(teacher)}</strong> te agregó al grupo <strong>${esc(group)}</strong> en EvalúaQR, donde verás avisos, actividades, asistencia y calificaciones.</p>
      <p style="margin:24px 0"><a href="${esc(link)}" style="display:inline-block;background:#6a11cb;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:10px">Unirme al grupo</a></p>
      <p style="font-size:14px;color:#334155;line-height:1.55;margin:0">Presiona <strong>Continuar con Google</strong> y elige <strong>${esc(mails)}</strong> (o crea tu cuenta con ese correo): así entrarás al grupo automáticamente, sin crear contraseña.</p>
      <p style="font-size:14px;color:#334155;margin:16px 0 0">Código del grupo: <strong style="font-family:monospace;font-size:17px;letter-spacing:.12em;color:#6a11cb">${esc(opts.code)}</strong></p>
      <p style="font-size:12px;color:#94a3b8;line-height:1.5;margin-top:28px">Si no esperabas este correo, puedes ignorarlo.<br>EvalúaQR es una herramienta independiente creada por un docente; no es oficial de ninguna institución.</p>
    </td></tr>
  </table></td></tr></table></body></html>`;

  return { subject, html, text };
}
