import { createClient } from "@/lib/supabase/server";
import { report, today, type Filters } from "@/modules/reports/data";
import { gradeLabel } from "@/modules/students/grade";

export default async function Reports({ searchParams }: { searchParams: Promise<Filters> }) {
  const filters = await searchParams;
  const db = await createClient();
  const [r, { data: grades }] = await Promise.all([report(filters), db.from("grades").select("id, name").eq("active", true).order("sort_order")]);
  const query = new URLSearchParams({ from: r.from, to: r.to, grade: filters.grade ?? "", status: filters.status ?? "" });
  const now = today();
  const day = new Date(`${now}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  const shortcuts = [["Hoy", now], ["Esta semana", day.toISOString().slice(0, 10)], ["Este mes", `${now.slice(0, 8)}01`]];
  const list = (title: string, rows: { code: string; name: string; grade: string; date?: string; time?: string }[]) => (
    <>
      <h2 className="font-bold">{title}: {rows.length}</h2>
      {rows.length > 0 && (
        <ul className="card max-h-80 overflow-auto text-sm">
          {rows.slice(0, 500).map((x, i) => <li key={i}>{x.name}, {x.code}, {x.grade}{x.date && `, ${x.date} ${x.time}`}</li>)}
          {rows.length > 500 && <li>El Excel trae la lista completa.</li>}
        </ul>
      )}
    </>
  );
  return (
    <main>
      <h1 className="text-2xl font-bold">Reportes</h1>
      <p className="flex gap-4">{shortcuts.map(([label, from]) => <a key={label} href={`?from=${from}&to=${now}`} className="underline">{label}</a>)}</p>
      <form key={query.toString()} className="card my-3 grid gap-2 sm:grid-cols-2">
        <label>Desde <input type="date" name="from" defaultValue={r.from} className="w-full" /></label>
        <label>Hasta <input type="date" name="to" defaultValue={r.to} className="w-full" /></label>
        <select name="grade" defaultValue={filters.grade ?? ""} aria-label="Grado">
          <option value="">Todos los grados</option>
          {grades?.map((g) => <option key={g.id} value={g.id}>{gradeLabel(g.name)}</option>)}
        </select>
        <select name="status" defaultValue={filters.status ?? ""} aria-label="Estado">
          <option value="">Activos e inactivos</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </select>
        <button className="btn">Consultar</button>
        <a href={`/admin/reportes/excel?${query}`} download className="self-center text-center underline">Descargar Excel</a>
      </form>
      {r.byGrade.length > 0 && <p className="card">{r.byGrade.map(([g, n]) => `${g}: ${n}`).join(" · ")}</p>}
      {list("Ingresos", r.entries)}
      {list("Activos sin ingresos en el período", r.without)}
      {list("Por revisar (hora dudosa)", r.review)}
    </main>
  );
}
