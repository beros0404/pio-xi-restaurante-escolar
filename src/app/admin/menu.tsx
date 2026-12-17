"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [["dashboard", "Inicio"], ["estudiantes", "Estudiantes"], ["grados", "Grados"], ["importaciones", "Importar"], ["fotos", "Fotos"], ["reportes", "Reportes"], ["usuarios", "Usuarios"]];

export function Menu() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map(([slug, label]) => {
        const active = path.startsWith(`/admin/${slug}`);
        return (
          <Link key={slug} href={`/admin/${slug}`} aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 font-semibold whitespace-nowrap ${active ? "bg-cream text-brand-dark" : "text-white hover:bg-white/15"}`}>
            {label}
          </Link>
        );
      })}
      <Link href="/ingreso/registrar" className="rounded-lg px-3 py-2 font-semibold whitespace-nowrap text-white hover:bg-white/15">Registrar</Link>
    </nav>
  );
}
