import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "../form";
import { PhotoUpload } from "./photo";
import { History } from "./history";

export default async function EditStudent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await createClient();
  const [{ data: student }, { data: grades }] = await Promise.all([
    db.from("students").select("*").eq("id", id).single(),
    db.from("grades").select("id, name").order("sort_order"),
  ]);
  if (!student) notFound();
  const { data: photo } = await db.from("student_photos").select("storage_path").eq("student_id", id).maybeSingle();
  const { data: signed } = photo
    ? await db.storage.from("student-photos").createSignedUrl(photo.storage_path, 300)
    : { data: null };
  return (
    <main>
      <h1 className="mb-3 text-2xl font-bold">Editar estudiante</h1>
      <StudentForm grades={grades ?? []} student={student} />
      <PhotoUpload studentId={student.id} url={signed?.signedUrl} />
      <History studentId={student.id} />
    </main>
  );
}
