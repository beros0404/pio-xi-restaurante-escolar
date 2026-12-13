"use server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validate, type Existing, type RawRow } from "@/modules/imports/validate";

async function check(rows: RawRow[]) {
  await requireUser("admin");
  if (rows.length > 2000) throw new Error("Demasiadas filas");
  const db = await createClient();
  const grades = await db.from("grades").select("id, name").eq("active", true);
  if (grades.error) throw grades.error;
  const students: Existing[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await db.from("students").select("id, student_code, first_name, last_name, grade_id").order("id").range(from, from + 999);
    if (page.error) throw page.error;
    students.push(...page.data);
    if (page.data.length < 1000) break;
  }
  return { db, results: validate(rows, grades.data, students) };
}

export async function preview(rows: RawRow[]) {
  return (await check(rows)).results;
}

export async function importRows(rows: RawRow[], filename: string) {
  const me = await requireUser("admin");
  const { db, results } = await check(rows);
  const news = results.flatMap((r) => (r.kind === "new" ? [{ active: true, ...r.data }] : []));
  let created = 0, updated = 0, failed = results.filter((r) => r.kind === "error").length;
  for (let i = 0; i < news.length; i += 200) {
    const batch = news.slice(i, i + 200);
    const { error } = await db.from("students").insert(batch);
    if (error) failed += batch.length;
    else created += batch.length;
  }
  for (const r of results) {
    if (r.kind !== "update") continue;
    const { error } = await db.from("students").update(r.data).eq("id", r.id);
    if (error) failed++;
    else updated++;
  }
  const skipped = results.filter((r) => r.kind === "skip").length;
  const log = await db.from("import_batches").insert({
    filename: filename.slice(0, 200), total_rows: rows.length, imported_rows: created,
    updated_rows: updated, error_rows: failed, created_by: me.id,
  });
  return { created, updated, skipped, failed, logged: !log.error };
}
