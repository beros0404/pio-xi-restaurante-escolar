"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function done(path: string, error?: { code?: string } | null): never {
  const msg = !error ? "Guardado." : error.code === "23505" ? "Ya existe un registro con ese dato." : "No se pudo guardar. Revisa los datos.";
  redirect(`${path}?msg=${encodeURIComponent(msg)}`);
}

export async function saveStudent(f: FormData) {
  await requireUser("admin");
  const db = await createClient();
  const id = text(f, "id");
  const row = {
    first_name: text(f, "first_name"),
    last_name: text(f, "last_name"),
    grade_id: Number(f.get("grade_id")),
    active: f.get("active") === "on",
  };
  if (id) {
    const { error } = await db.from("students").update(row).eq("id", id);
    done("/admin/estudiantes", error);
  }
  const { data, error } = await db.from("students").insert(row).select("id").single();
  if (error) done("/admin/estudiantes", error);
  redirect(`/admin/estudiantes/${data.id}`); // para subir la foto enseguida
}

export async function addGrade(f: FormData) {
  await requireUser("admin");
  const db = await createClient();
  const { error } = await db.from("grades").insert({ name: text(f, "name"), academic_year: Number(f.get("year")) });
  done("/admin/grados", error);
}

export async function toggleGrade(f: FormData) {
  await requireUser("admin");
  const db = await createClient();
  const { error } = await db.from("grades").update({ active: f.get("active") !== "true" }).eq("id", text(f, "id"));
  done("/admin/grados", error);
}

export async function addOperator(f: FormData) {
  await requireUser("admin");
  const auth = createAdminClient().auth.admin;
  const { data, error } = await auth.createUser({ email: text(f, "email"), password: String(f.get("password")), email_confirm: true });
  if (error || !data.user) done("/admin/usuarios", error ?? {});
  const db = await createClient();
  const res = await db.from("profiles").insert({ id: data.user.id, full_name: text(f, "full_name"), role: "operator" });
  if (res.error) await auth.deleteUser(data.user.id);
  done("/admin/usuarios", res.error);
}

export async function toggleUser(f: FormData) {
  const me = await requireUser("admin");
  const id = text(f, "id");
  if (id === me.id) done("/admin/usuarios", {});
  const db = await createClient();
  const { error } = await db.from("profiles").update({ active: f.get("active") !== "true" }).eq("id", id);
  done("/admin/usuarios", error);
}
