import type { Metadata } from "next";
import { LoginTabs } from "./login-tabs";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  // Quien llega desde una invitación a un grupo o pide la pestaña de estudiante, la ve abierta
  const initial = sp.como === "estudiante" || sp.como === "docente" ? sp.como : next?.startsWith("/unirse") ? "estudiante" : "docente";
  return <LoginTabs next={next} initial={initial} googleError={sp.error === "google"} linkError={sp.error === "enlace"} />;
}
