import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireUser(role?: "admin") {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("id", auth.user.id)
    .single();
  if (!profile?.active) redirect("/login?error=perfil");
  if (role && profile.role !== role) redirect("/ingreso/registrar");
  return profile;
}
