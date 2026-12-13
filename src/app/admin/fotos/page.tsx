import { allActiveStudents, hasPhoto } from "@/modules/students/all";
import { BulkPhotos } from "./bulk";

export default async function Photos() {
  const students = await allActiveStudents();
  const missing = students.filter((s) => !hasPhoto(s)).length;
  return (
    <main>
      <h1 className="text-2xl font-bold">Fotografías</h1>
      <p>Nombra cada archivo con el código del estudiante, por ejemplo <b>100001.jpg</b>.</p>
      <p className="my-2">Activos sin foto: <b>{missing}</b> de {students.length}. <a href="/admin/fotos/listado" download className="underline">Descargar listado con códigos</a></p>
      <BulkPhotos students={students.map((s) => ({ id: s.id, code: s.student_code, name: `${s.last_name} ${s.first_name}`, has: hasPhoto(s) }))} />
    </main>
  );
}
