import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function Dashboard() {
  const me = await requireUser("admin");
  const db = await createClient();
  const count = (active: boolean) => db.from("students").select("*", { count: "exact", head: true }).eq("active", active);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
  const [on, off, entries] = await Promise.all([
    count(true),
    count(false),
    db.from("attendance").select("*", { count: "exact", head: true }).eq("service_date", today).eq("status", "confirmed"),
  ]);
  return (
    <main>
      <h1 className="text-2xl font-bold">Hola, {me.full_name}</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {[["Ingresos de hoy", entries.count], ["Estudiantes activos", on.count], ["Estudiantes inactivos", off.count]].map(([label, n]) => (
          <p key={label} className="card">{label}<b className="block text-4xl text-brand">{n ?? 0}</b></p>
        ))}
      </div>
    </main>
  );
}
