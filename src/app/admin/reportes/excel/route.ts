import writeXlsxFile from "write-excel-file/node";
import { requireUser } from "@/lib/auth";
import { report } from "@/modules/reports/data";

export async function GET(request: Request) {
  await requireUser("admin");
  const r = await report(Object.fromEntries(new URL(request.url).searchParams));
  const sheet = (name: string, titles: string[], rows: string[][]) => ({
    sheet: name,
    columns: titles.map((_, i) => ({ width: i === 1 ? 35 : 16 })),
    data: [titles.map((value) => ({ value, fontWeight: "bold" as const })), ...rows.map((row) => row.map((value) => ({ value })))],
  });
  const head = ["Código", "Estudiante", "Grado"];
  const entry = (e: (typeof r.entries)[number]) => [e.code, e.name, e.grade, e.date, e.time];
  const file = await writeXlsxFile([
    sheet("Ingresos", [...head, "Fecha", "Hora"], r.entries.map(entry)),
    sheet("Sin ingresos", head, r.without.map((s) => [s.code, s.name, s.grade])),
    sheet("Por revisar", [...head, "Fecha", "Hora"], r.review.map(entry)),
  ]).toBuffer();
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="ingresos_${r.from}_a_${r.to}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
