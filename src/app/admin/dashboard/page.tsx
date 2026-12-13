import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

export default async function Page() {
  const profile = await requireUser("admin");
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Panel administrativo</h1>
      <p className="mt-2">{profile.full_name}</p>
      <form action={signOut}><button className="mt-4 underline">Cerrar sesión</button></form>
    </main>
  );
}
