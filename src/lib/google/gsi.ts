"use client";

// Carga de Google Identity Services (botón de Google y permisos de Classroom).

export interface GsiIdApi {
  initialize(o: {
    client_id: string;
    callback: (r: { credential?: string }) => void;
    ux_mode?: string;
    use_fedcm_for_button?: boolean;
    itp_support?: boolean;
    context?: string;
  }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}

export interface GsiTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  scope?: string;
  error?: string;
  error_description?: string;
}

export interface GsiTokenClient {
  requestAccessToken(o?: { prompt?: string; login_hint?: string }): void;
}

export interface GsiOAuth2Api {
  initTokenClient(o: {
    client_id: string;
    scope: string;
    include_granted_scopes?: boolean;
    callback: (r: GsiTokenResponse) => void;
    error_callback?: (e: { type?: string; message?: string }) => void;
  }): GsiTokenClient;
  hasGrantedAllScopes(r: GsiTokenResponse, ...scopes: string[]): boolean;
}

interface GsiGoogle {
  accounts?: { id?: GsiIdApi; oauth2?: GsiOAuth2Api };
}

declare global {
  interface Window {
    google?: GsiGoogle;
  }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

let script: Promise<NonNullable<GsiGoogle["accounts"]>> | null = null;

export function loadGsi() {
  script ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts);
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client?hl=es-419";
    el.async = true;
    el.onload = () => (window.google?.accounts ? resolve(window.google.accounts) : reject(new Error("No cargó Google")));
    el.onerror = () => {
      script = null;
      reject(new Error("No se pudo cargar Google. Revisa tu conexión o desactiva el bloqueador de anuncios."));
    };
    document.head.appendChild(el);
  });
  return script;
}
