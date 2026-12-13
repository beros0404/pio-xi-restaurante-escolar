import { gradeCode } from "../students/grade.ts";
export type RawRow = { line: number; codigo: string; nombres: string; apellidos: string; grado: string; activo: string };
export type Existing = { id: string; student_code: string; first_name: string; last_name: string; grade_id: number };
type Data = { first_name: string; last_name: string; grade_id: number; active?: boolean };
export type Result = { line: number; name: string } & (
  | { kind: "new"; data: Data }
  | { kind: "update"; id: string; data: Data }
  | { kind: "skip" | "error"; reason: string }
);

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();

export function validate(rows: RawRow[], grades: { id: number; name: string }[], students: Existing[]): Result[] {
  const gradeIds = new Map(grades.map((g) => [norm(g.name).replace(/ /g, ""), g.id]));
  for (const g of grades) {
    const code = gradeCode(g.name);
    if (code) gradeIds.set(code, g.id).set(String(Number(code)), g.id); // Excel quita los ceros iniciales
  }
  const byCode = new Map(students.map((s) => [s.student_code, s]));
  const key = (first: string, last: string, grade: number) => `${norm(first)}|${norm(last)}|${grade}`;
  const names = new Set(students.map((s) => key(s.first_name, s.last_name, s.grade_id)));
  const codes = new Set<string>();

  return rows.map((r): Result => {
    const base = { line: r.line, name: `${r.apellidos} ${r.nombres}`.trim() };
    const fail = (reason: string) => ({ ...base, kind: "error" as const, reason });
    const grade_id = gradeIds.get(norm(r.grado).replace(/ /g, ""));
    const active = norm(r.activo);
    if (!r.nombres || !r.apellidos) return fail("Faltan nombres o apellidos");
    if (!grade_id) return fail(`Grado no válido: "${r.grado}"`);
    if (!["", "si", "no"].includes(active)) return fail('En "activo" escribe SI o NO');
    const data: Data = { first_name: r.nombres, last_name: r.apellidos, grade_id };
    if (active) data.active = active === "si";

    if (r.codigo) {
      const found = byCode.get(r.codigo);
      if (!found) return fail("El código no existe. Déjalo vacío si es un estudiante nuevo");
      if (codes.has(r.codigo)) return fail("Código repetido en el archivo");
      codes.add(r.codigo);
      return { ...base, kind: "update", id: found.id, data };
    }
    const k = key(r.nombres, r.apellidos, grade_id);
    if (names.has(k)) return { ...base, kind: "skip", reason: "Ya hay uno con ese nombre en ese grado" };
    names.add(k);
    return { ...base, kind: "new", data };
  });
}
