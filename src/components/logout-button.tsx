"use client";
import { signOut } from "@/app/login/actions";
import { queue, wipe } from "@/lib/offline/store";

export function LogoutButton() {
  async function leave() {
    if (!navigator.onLine) return alert("Necesitas Internet para cerrar sesión.");
    if ((await queue()).some((p) => !p.problem)) return alert("Hay ingresos sin enviar. Abre Registrar con Internet antes de salir.");
    await wipe();
    await signOut();
  }
  return <button onClick={leave} className="underline">Cerrar sesión</button>;
}
