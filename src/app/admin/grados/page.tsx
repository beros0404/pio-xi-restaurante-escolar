import { createClient } from "@/lib/supabase/server";
import { addGrade, toggleGrade } from "../actions";

export default async function Grades({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const db = await createClient();
  const { data } = await db.from("grades").select("*").order("academic_year", { ascending: false }).order("sort_order");
  const field = "rounded border border-gray-400 p-2";
  return (
    <main>
      <h1 className="text-2xl font-bold">Grados</h1>
      {msg && <p role="status" className="my-2 font-semibold">{msg}</p>}
      <form action={addGrade} className="my-3 flex flex-wrap gap-2">
        <input name="name" required placeholder="Ej.: 6-1" aria-label="Grado" className={field} />
        <input name="year" type="number" required defaultValue={2027} aria-label="Año" className={field} />
        <button className="rounded bg-blue-800 p-2 text-white">Crear grado</button>
      </form>
      {data?.map((g) => (
        <form key={g.id} action={toggleGrade} className="flex justify-between border-b py-2">
          <input type="hidden" name="id" value={g.id} /><input type="hidden" name="active" value={String(g.active)} />
          <span>{g.name} ({g.academic_year}){!g.active && " inactivo"}</span>
          <button className="underline">{g.active ? "Desactivar" : "Activar"}</button>
        </form>
      ))}
    </main>
  );
}
