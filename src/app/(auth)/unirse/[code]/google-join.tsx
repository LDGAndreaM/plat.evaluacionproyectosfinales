"use client";

import { useState } from "react";
import { PrivacyConsent } from "@/components/brand/privacy-consent";
import { PRIVACY_VERSION } from "@/lib/legal";
import { GoogleButton } from "../../google-button";

/** Entrar o registrarse con Google directo desde la invitación (rol estudiante). */
export function GoogleJoin({ next }: { next: string }) {
  const [accepted, setAccepted] = useState(false);
  return (
    <div className="space-y-3">
      <PrivacyConsent checked={accepted} onChange={setAccepted} name="privacy_google" />
      <GoogleButton label="Continuar con Google" role="student" next={next} acceptPrivacy={PRIVACY_VERSION} disabled={!accepted} />
      <p className="text-center text-xs text-slate-500">Usa tu correo institucional de Google: entrarás al grupo sin crear contraseña.</p>
    </div>
  );
}
