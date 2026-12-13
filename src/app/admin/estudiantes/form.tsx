import { gradeLabel } from "@/modules/students/grade";
import { saveStudent } from "../actions";

type Student = { id: string; student_code: string; first_name: string; last_name: string; grade_id: number; active: boolean };

export function StudentForm({ grades, student }: { grades: { id: number; name: string }[]; student?: Student }) {
  return (
    <form action={saveStudent} className="card grid gap-2 sm:grid-cols-2">
      <input type="hidden" name="id" value={student?.id ?? ""} />
      <p className="p-2">{student ? `Código: ${student.student_code}` : "El código se asigna al guardar"}</p>
      <select name="grade_id" required aria-label="Grado" defaultValue={student?.grade_id ?? ""}>
        <option value="" disabled>Grado</option>
        {grades.map((g) => <option key={g.id} value={g.id}>{gradeLabel(g.name)}</option>)}
      </select>
      <input name="first_name" required placeholder="Nombres" aria-label="Nombres" defaultValue={student?.first_name} />
      <input name="last_name" required placeholder="Apellidos" aria-label="Apellidos" defaultValue={student?.last_name} />
      <label><input type="checkbox" name="active" defaultChecked={student?.active ?? true} /> Activo</label>
      <button className="btn">Guardar estudiante</button>
    </form>
  );
}
