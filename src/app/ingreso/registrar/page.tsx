import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { Register } from "./register";

export default async function Page() {
  const me = await requireUser();
  return (
    <main className="mx-auto max-w-md p-4 text-center">
      <Image src="/escudo.png" alt="" width={56} height={57} className="mx-auto mb-2" />
      <h1 className="text-2xl font-bold">Registro de ingresos</h1>
      <Register userId={me.id} />
      <p className="mt-6 text-sm">{me.full_name}</p>
      {me.role === "admin" && <Link href="/admin/dashboard" className="mr-4 underline">Panel</Link>}
      <LogoutButton />
    </main>
  );
}
