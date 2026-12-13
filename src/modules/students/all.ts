import { createClient } from "@/lib/supabase/server";

export type StudentRow = {
  id: string; student_code: string; first_name: string; last_name: string;
  grades: { name: string } | null; student_photos: unknown;
};

export async function allActiveStudents() {
  const db = await createClient();
  const rows: StudentRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("students")
      .select("id, student_code, first_name, last_name, grades(name), student_photos(student_id)")
      .eq("active", true).order("last_name").order("id").range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as unknown as StudentRow[]));
    if (data.length < 1000) return rows;
  }
}

export const hasPhoto = (s: StudentRow) => (Array.isArray(s.student_photos) ? s.student_photos.length > 0 : !!s.student_photos);
