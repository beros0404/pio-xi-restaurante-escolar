import { createClient } from "@/lib/supabase/server";
import { Importer } from "./importer";

export default async function Imports() {
  const db = await createClient();
  const { data } = await db.from("import_batches").select("*").order("created_at", { ascending: false }).limit(10);
  return (
    <main>
      <h1 className="text-2xl font-bold">Importar estudiantes</h1>
      <p className="my-2"><a href="/plantilla-estudiantes.xlsx" download className="underline">Descargar plantilla</a>. Deja &quot;codigo&quot; vacío para estudiantes nuevos.</p>
      <Importer />
      <h2 className="font-bold">Historial</h2>
      {data?.map((b) => (
        <p key={b.id} className="border-b py-1 text-sm">
          {new Date(b.created_at).toLocaleString("es-CO", { timeZone: "America/Bogota" })}, {b.filename}: {b.imported_rows} nuevos, {b.updated_rows} actualizados, {b.error_rows} con error
        </p>
      ))}
    </main>
  );
}
