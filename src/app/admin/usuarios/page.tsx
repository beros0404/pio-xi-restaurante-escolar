import { createClient } from "@/lib/supabase/server";
import { addOperator, toggleUser } from "../actions";

export default async function Users({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const db = await createClient();
  const { data } = await db.from("profiles").select("*").order("full_name");
  const field = "rounded border border-gray-400 p-2";
  return (
    <main>
      <h1 className="text-2xl font-bold">Usuarios</h1>
      {msg && <p role="status" className="my-2 font-semibold">{msg}</p>}
      <form action={addOperator} className="my-3 grid gap-2">
        <input name="full_name" required placeholder="Nombre" aria-label="Nombre" className={field} />
        <input name="email" type="email" required placeholder="Correo" aria-label="Correo" className={field} />
        <input name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="Contraseña (mínimo 10)" aria-label="Contraseña" className={field} />
        <button className="rounded bg-blue-800 p-2 text-white">Crear operador</button>
      </form>
      {data?.map((u) => (
        <form key={u.id} action={toggleUser} className="flex justify-between border-b py-2">
          <input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={String(u.active)} />
          <span>{u.full_name}, {u.role === "admin" ? "administrador" : "operador"}{!u.active && " (inactivo)"}</span>
          <button className="underline">{u.active ? "Desactivar" : "Activar"}</button>
        </form>
      ))}
    </main>
  );
}
