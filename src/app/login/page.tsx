import { signIn, signOut } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const field = "mt-1 w-full rounded border border-gray-400 p-3";
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">PIO XI</h1>
      {error === "datos" && <p role="alert" className="mt-3 text-red-600">Correo o contraseña incorrectos.</p>}
      {error === "perfil" && (
        <div role="alert" className="mt-3 text-red-600">
          <p>Tu usuario no tiene un perfil activo. Habla con el administrador.</p>
          <form action={signOut}><button className="underline">Cerrar sesión</button></form>
        </div>
      )}
      <form action={signIn} className="mt-4 space-y-4">
        <label className="block">Correo
          <input name="email" type="email" required autoComplete="username" className={field} />
        </label>
        <label className="block">Contraseña
          <input name="password" type="password" required autoComplete="current-password" className={field} />
        </label>
        <button className="w-full rounded bg-blue-800 p-3 font-semibold text-white">Iniciar sesión</button>
      </form>
    </main>
  );
}
