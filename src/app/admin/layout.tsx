import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { Menu } from "./menu";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser("admin");
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-brand-dark p-3 md:flex md:w-60 md:flex-col md:p-4">
        <div className="mb-3 flex items-center gap-3 text-white">
          <Image src="/escudo.png" alt="" width={44} height={45} />
          <p className="font-bold">PIO XI<span className="block text-xs font-normal">Restaurante escolar</span></p>
        </div>
        <Menu />
        <form action={signOut} className="mt-3 text-sm text-white md:mt-auto">
          <span className="mr-2 md:block">{me.full_name}</span>
          <button className="underline">Cerrar sesión</button>
        </form>
      </aside>
      <div className="w-full max-w-4xl p-4 md:p-8">{children}</div>
    </div>
  );
}
