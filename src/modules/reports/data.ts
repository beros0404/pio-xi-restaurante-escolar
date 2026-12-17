import { createClient } from "@/lib/supabase/server";
import { gradeLabel } from "@/modules/students/grade";

export type Filters = { from?: string; to?: string; grade?: string; status?: string };
type Student = { id: string; student_code: string; first_name: string; last_name: string; grade_id: number; active: boolean; grades: { name: string } };
type Entry = { id: string; student_id: string; service_date: string; registered_at: string; status: string };

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
export const time = (iso: string) => new Date(iso).toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit" });

// Supabase entrega máximo 1000 filas por consulta
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data as T[]));
    if ((data as T[]).length < 1000) return rows;
  }
}

export async function report(f: Filters) {
  const db = await createClient();
  const date = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : today());
  const from = date(f.from), to = date(f.to);
  const [students, attendance] = await Promise.all([
    all<Student>((a, b) => db.from("students").select("id, student_code, first_name, last_name, grade_id, active, grades(name)").order("last_name").order("id").range(a, b)),
    all<Entry>((a, b) => db.from("attendance").select("id, student_id, service_date, registered_at, status")
      .in("status", ["confirmed", "needs_review"]).gte("service_date", from).lte("service_date", to).order("registered_at").order("id").range(a, b)),
  ]);
  const chosen = students.filter((s) =>
    (!f.grade || s.grade_id === Number(f.grade)) && (!f.status || s.active === (f.status === "activo")));
  const byId = new Map(chosen.map((s) => [s.id, s]));
  const info = (s: Student) => ({ code: s.student_code, name: `${s.last_name} ${s.first_name}`, grade: gradeLabel(s.grades.name) });
  const rows = attendance.flatMap((a) => {
    const s = byId.get(a.student_id);
    return s ? [{ ...info(s), date: a.service_date, time: time(a.registered_at), status: a.status }] : [];
  });
  const entries = rows.filter((r) => r.status === "confirmed");
  const came = new Set(attendance.filter((a) => a.status === "confirmed").map((a) => a.student_id));
  const byGrade = new Map<string, number>();
  for (const e of entries) byGrade.set(e.grade, (byGrade.get(e.grade) ?? 0) + 1);
  return {
    from, to, entries, byGrade: [...byGrade],
    review: rows.filter((r) => r.status === "needs_review"),
    without: chosen.filter((s) => s.active && !came.has(s.id)).map(info),
  };
}
