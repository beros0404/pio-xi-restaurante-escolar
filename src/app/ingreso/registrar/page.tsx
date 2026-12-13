import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

export default async function Page() {
  const profile = await requireUser();
  return (
    <main className="card mx-auto mt-4 max-w-md p-6 text-center">
      <Image src="/escudo.png" alt="" width={80} height={82} className="mx-auto mb-2" />
      <h1 className="text-2xl font-bold">Registro de ingresos</h1>
      <p className="mt-2">{profile.full_name}</p>
      <form action={signOut}><button className="mt-4 underline">Cerrar sesión</button></form>
    </main>
  );
}
