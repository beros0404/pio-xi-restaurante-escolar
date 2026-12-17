import { createClient } from "@/lib/supabase/server";
import { time } from "@/modules/reports/data";

export async function History({ studentId }: { studentId: string }) {
  const db = await createClient();
  const { data, count } = await db.from("attendance").select("id, service_date, registered_at", { count: "exact" })
    .eq("student_id", studentId).eq("status", "confirmed").order("service_date", { ascending: false }).limit(1000);
  const first = await db.from("attendance").select("service_date").eq("student_id", studentId).eq("status", "confirmed").order("service_date").limit(1).maybeSingle();
  return (
    <section>
      <h2 className="font-bold">Historial: {count ?? 0} días con ingreso</h2>
      {data?.length ? (
        <>
          <p>Primero: {first.data?.service_date}. Último: {data[0].service_date}.</p>
          <ul className="card max-h-80 overflow-auto text-sm">
            {data.map((a) => <li key={a.id}>{a.service_date}, {time(a.registered_at)}</li>)}
          </ul>
        </>
      ) : <p>Sin ingresos registrados.</p>}
    </section>
  );
}
