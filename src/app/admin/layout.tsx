import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser("admin");
  return (
    <div className="mx-auto max-w-3xl p-4">
      <nav className="mb-6 flex flex-wrap gap-4 border-b pb-3 font-semibold">
        <Link href="/admin/dashboard">Inicio</Link>
        <Link href="/admin/estudiantes">Estudiantes</Link>
        <Link href="/admin/grados">Grados</Link>
        <Link href="/admin/importaciones">Importar</Link>
        <Link href="/admin/usuarios">Usuarios</Link>
      </nav>
      {children}
    </div>
  );
}
