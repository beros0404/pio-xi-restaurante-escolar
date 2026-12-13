import Image from "next/image";
import { signIn, signOut } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="card mx-auto mt-6 max-w-sm p-6 sm:mt-16">
      <Image src="/escudo.png" alt="Escudo de la Institución Educativa Pío XI" width={130} height={134} priority className="mx-auto mb-3" />
      <h1 className="text-center text-2xl font-bold">Restaurante escolar</h1>
      {error === "datos" && <p role="alert" className="mt-3 text-red-600">Correo o contraseña incorrectos.</p>}
      {error === "perfil" && (
        <div role="alert" className="mt-3 text-red-600">
          <p>Tu usuario no tiene un perfil activo. Habla con el administrador.</p>
          <form action={signOut}><button className="underline">Cerrar sesión</button></form>
        </div>
      )}
      <form action={signIn} className="mt-4 space-y-4">
        <label className="block">Correo
          <input className="mt-1 w-full" name="email" type="email" required autoComplete="username" />
        </label>
        <label className="block">Contraseña
          <input className="mt-1 w-full" name="password" type="password" required autoComplete="current-password" />
        </label>
        <button className="btn">Iniciar sesión</button>
      </form>
    </main>
  );
}
