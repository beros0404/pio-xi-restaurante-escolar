import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StudentForm } from "../form";

export default async function EditStudent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await createClient();
  const [{ data: student }, { data: grades }] = await Promise.all([
    db.from("students").select("*").eq("id", id).single(),
    db.from("grades").select("id, name").order("name"),
  ]);
  if (!student) notFound();
  return (
    <main>
      <h1 className="mb-3 text-2xl font-bold">Editar estudiante</h1>
      <StudentForm grades={grades ?? []} student={student} />
    </main>
  );
}
