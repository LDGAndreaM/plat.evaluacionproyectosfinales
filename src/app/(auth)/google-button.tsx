"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { firebaseConfigured, getFirebaseApp } from "@/lib/firebase";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function friendlyError(code: string, message: string) {
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
  if (code === "auth/popup-blocked")
    return "El navegador no dejó abrir la ventana de Google. Presiona otra vez el botón; si sigue sin abrirse, permite las ventanas emergentes de este sitio (ícono en la barra de direcciones).";
  if (code === "auth/unauthorized-domain")
    return "Este dominio no está autorizado en Firebase. Agrégalo en Firebase → Authentication → Configuración → Dominios autorizados.";
  if (code === "auth/operation-not-allowed") return "Falta activar Google en Firebase → Authentication → Método de acceso.";
  if (/provider.*(not enabled|disabled)|unacceptable audience|audience/i.test(message))
    return "Falta activar Google en Supabase (Authentication → Sign In / Providers → Google) con el ID de cliente de Firebase.";
  if (/nonce/i.test(message)) return "En Supabase, activa “Skip nonce checks” en el proveedor de Google.";
  return message || "No se pudo iniciar sesión con Google.";
}

type FirebaseKit = Awaited<ReturnType<typeof loadFirebase>>;

async function loadFirebase() {
  const app = await getFirebaseApp();
  if (!app) throw new Error("Firebase no está configurado.");
  const { getAuth, GoogleAuthProvider, signInWithPopup, signOut } = await import("firebase/auth");
  return { auth: getAuth(app), GoogleAuthProvider, signInWithPopup, signOut };
}

/**
 * "Continuar con Google": Google muestra su ventana y Supabase crea/abre la cuenta con el token de Google
 * (así las cuentas, permisos y datos siguen en Supabase). Por defecto usa la ventana de Firebase;
 * el botón oficial de Google solo con NEXT_PUBLIC_GOOGLE_BUTTON=oficial.
 */
export function GoogleButton({
  next,
  label = "Continuar con Google",
  role,
  acceptPrivacy,
  disabled,
}: {
  /** Versión del aviso aceptado en la casilla (al registrarse). */
  acceptPrivacy?: string;
  disabled?: boolean;
  next?: string;
  label?: string;
  /** Al registrarse: rol elegido ("teacher" | "student"). Solo se aplica si la cuenta aún no tiene uno. */
  role?: "teacher" | "student";
}) {
  if (GOOGLE_CLIENT_ID) return <GoogleIdentityButton next={next} label={label} role={role} acceptPrivacy={acceptPrivacy} disabled={disabled} />;
  return <FirebaseGoogleButton next={next} label={label} role={role} acceptPrivacy={acceptPrivacy} disabled={disabled} />;
}

type ButtonProps = { acceptPrivacy?: string; disabled?: boolean; next?: string; label?: string; role?: "teacher" | "student" };

/** Abre la sesión en Supabase con el token de Google y continúa. */
async function finishGoogleSignIn(idToken: string, { next, role, acceptPrivacy }: Pick<ButtonProps, "next" | "role" | "acceptPrivacy">) {
  const supabase = createClient();
  const { error: err } = await supabase.auth.signInWithIdToken({ provider: "google", token: idToken });
  if (err) throw err;
  if (role) await supabase.rpc("set_my_role", { new_role: role });
  if (acceptPrivacy) await supabase.rpc("accept_privacy", { version: acceptPrivacy });
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/inicio";
  window.location.assign(safeNext);
}

// El botón oficial de Google queda apagado: se usa Firebase (como antes). Para activarlo, además de
// NEXT_PUBLIC_GOOGLE_CLIENT_ID hay que autorizar el origen en Google Cloud y poner NEXT_PUBLIC_GOOGLE_BUTTON=oficial.
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_BUTTON === "oficial" ? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID : undefined;

interface GsiApi {
  initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: string; use_fedcm_for_button?: boolean; itp_support?: boolean; context?: string }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts?: { id?: GsiApi } };
  }
}

let gsiScript: Promise<GsiApi> | null = null;
function loadGsi() {
  gsiScript ??= new Promise<GsiApi>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client?hl=es-419";
    el.async = true;
    el.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("No cargó Google")));
    el.onerror = () => {
      gsiScript = null;
      reject(new Error("No se pudo cargar el botón de Google. Revisa tu conexión."));
    };
    document.head.appendChild(el);
  });
  return gsiScript;
}

/**
 * Botón oficial de Google (Google Identity Services). La ventana la abre Google desde su propio botón,
 * así que el navegador no la bloquea. Devuelve el token de Google y Supabase crea la sesión.
 */
function GoogleIdentityButton({ next, label, role, acceptPrivacy, disabled }: ButtonProps) {
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const opts = useRef({ next, role, acceptPrivacy });
  useEffect(() => {
    opts.current = { next, role, acceptPrivacy };
  }, [next, role, acceptPrivacy]);

  useEffect(() => {
    let alive = true;
    loadGsi()
      .then((gsi) => {
        if (!alive || !box.current) return;
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID!,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          itp_support: true,
          context: "signin",
          callback: async (r) => {
            if (!r.credential) return;
            setError(null);
            setBusy(true);
            try {
              await finishGoogleSignIn(r.credential, opts.current);
            } catch (e) {
              const err = e as { code?: string; message?: string };
              setError(friendlyError(err.code ?? "", err.message ?? ""));
              setBusy(false);
            }
          },
        });
        gsi.renderButton(box.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: label && /registr/i.test(label) ? "signup_with" : "continue_with",
          logo_alignment: "center",
          locale: "es_419",
          width: Math.min(400, Math.max(200, Math.round(box.current.parentElement?.clientWidth ?? 320))),
        });
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [label]);

  return (
    <div className="space-y-2">
      <div className="relative flex min-h-11 justify-center">
        <div ref={box} className={cn("flex justify-center transition-opacity", (disabled || busy) && "pointer-events-none opacity-50")} aria-label={label} />
        {disabled && (
          <button
            type="button"
            className="absolute inset-0 cursor-not-allowed"
            aria-label="Primero acepta el aviso de privacidad"
            onClick={() => setHint(true)}
          />
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center">
            <Loader2 className="size-5 animate-spin text-slate-500" />
          </span>
        )}
      </div>
      {disabled && hint && <p className="text-center text-sm text-amber-800">Primero marca la casilla del aviso de privacidad.</p>}
      {error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Ventana de Google con Firebase (opción predeterminada). */
function FirebaseGoogleButton({ next, label = "Continuar con Google", role, acceptPrivacy, disabled }: ButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sdk = useRef<FirebaseKit | null>(null);

  // Firebase se carga antes del clic: así la ventana de Google se abre en el mismo clic
  // y el navegador no la bloquea como ventana emergente.
  useEffect(() => {
    loadFirebase().then((k) => (sdk.current = k)).catch(() => {});
  }, []);

  async function go() {
    setError(null);
    if (!firebaseConfigured()) {
      setError("El acceso con Google aún no está activado. Por ahora usa tu correo y contraseña.");
      return;
    }
    setBusy(true);
    try {
      const kit = sdk.current ?? (sdk.current = await loadFirebase());
      const { auth, GoogleAuthProvider, signInWithPopup, signOut } = kit;
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      const idToken = GoogleAuthProvider.credentialFromResult(result)?.idToken;
      await signOut(auth).catch(() => {});
      if (!idToken) throw new Error("Google no devolvió un token válido.");

      await finishGoogleSignIn(idToken, { next, role, acceptPrivacy });
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(friendlyError(err.code ?? "", err.message ?? ""));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={go}
        disabled={busy || disabled}
        className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : <GoogleLogo />}
        {label}
      </button>
      {error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function OrDivider({ text = "o continúa con" }: { text?: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-sm text-slate-500">
      <span className="h-px flex-1 bg-slate-200" /> {text} <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}
