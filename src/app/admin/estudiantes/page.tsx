import { gradeLabel } from "@/modules/students/grade";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "./form";

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string }> }) {
  const { q = "", msg } = await searchParams;
  const db = await createClient();
  const term = q.replace(/[^\p{L}\p{N} -]/gu, "").trim();
  let query = db.from("students").select("id, student_code, first_name, last_name, active, grades(name)").order("last_name").limit(50);
  if (term) query = query.or(`student_code.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
  const [{ data: students }, { data: grades }] = await Promise.all([
    query,
    db.from("grades").select("id, name").eq("active", true).order("sort_order"),
  ]);
  return (
    <main>
      <h1 className="text-2xl font-bold">Estudiantes</h1>
      {msg && <p role="status" className="my-2 font-semibold">{msg}</p>}
      {grades?.length ? <StudentForm grades={grades} /> : <p><Link href="/admin/grados" className="underline">Crea primero un grado.</Link></p>}
      <form className="my-4"><input name="q" defaultValue={q} placeholder="Buscar y presionar Enter" aria-label="Buscar" className="w-full" /></form>
      <ul className="card divide-y">
        {students?.map((s) => (
          <li key={s.id} className="py-2">
            <Link href={`/admin/estudiantes/${s.id}`} className="underline">{s.last_name}, {s.first_name}</Link>{" "}
            {s.student_code}, {gradeLabel((s.grades as unknown as { name: string } | null)?.name ?? "")}{!s.active && " (inactivo)"}
          </li>
        ))}
      </ul>
      {!students?.length && <p>No hay estudiantes para mostrar.</p>}
    </main>
  );
}
