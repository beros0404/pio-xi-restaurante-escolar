import { saveStudent } from "../actions";

type Student = { id: string; student_code: string; first_name: string; last_name: string; grade_id: number; active: boolean };

export function StudentForm({ grades, student }: { grades: { id: number; name: string }[]; student?: Student }) {
  const field = "rounded border border-gray-400 p-2";
  return (
    <form action={saveStudent} className="grid gap-2 sm:grid-cols-2">
      <input type="hidden" name="id" value={student?.id ?? ""} />
      <input name="student_code" required pattern="[A-Za-z0-9\-]+" placeholder="Código" aria-label="Código" defaultValue={student?.student_code} className={field} />
      <select name="grade_id" required aria-label="Grado" defaultValue={student?.grade_id ?? ""} className={field}>
        <option value="" disabled>Grado</option>
        {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      <input name="first_name" required placeholder="Nombres" aria-label="Nombres" defaultValue={student?.first_name} className={field} />
      <input name="last_name" required placeholder="Apellidos" aria-label="Apellidos" defaultValue={student?.last_name} className={field} />
      <label><input type="checkbox" name="active" defaultChecked={student?.active ?? true} /> Activo</label>
      <button className="rounded bg-blue-800 p-2 font-semibold text-white">Guardar estudiante</button>
    </form>
  );
}
