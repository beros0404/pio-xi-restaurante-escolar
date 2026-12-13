import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

export default async function Dashboard() {
  const me = await requireUser("admin");
  const db = await createClient();
  const count = (active: boolean) => db.from("students").select("*", { count: "exact", head: true }).eq("active", active);
  const [on, off] = await Promise.all([count(true), count(false)]);
  return (
    <main>
      <h1 className="text-2xl font-bold">Panel administrativo</h1>
      <p className="mt-2">{me.full_name}</p>
      <p className="mt-4">Estudiantes activos: <b>{on.count ?? 0}</b></p>
      <p>Estudiantes inactivos: <b>{off.count ?? 0}</b></p>
      <form action={signOut}><button className="mt-4 underline">Cerrar sesión</button></form>
    </main>
  );
}
