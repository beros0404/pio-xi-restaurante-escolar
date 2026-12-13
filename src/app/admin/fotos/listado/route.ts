import { requireUser } from "@/lib/auth";
import { allActiveStudents, hasPhoto } from "@/modules/students/all";

// Las comillas evitan que un nombre rompa columnas o se ejecute como fórmula
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

export async function GET() {
  await requireUser("admin");
  const rows = (await allActiveStudents()).map((s) =>
    [s.student_code, s.last_name, s.first_name, s.grades?.name ?? "", hasPhoto(s) ? "SI" : "NO"].map(cell).join(";"));
  return new Response("\uFEFF" + ["codigo;apellidos;nombres;grado;tiene_foto", ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="estudiantes.csv"',
      "Cache-Control": "no-store",
    },
  });
}
