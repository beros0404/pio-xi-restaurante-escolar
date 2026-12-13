import "server-only";
import { createClient } from "@supabase/supabase-js";

// Usa la clave secret: llamar solo después de verificar que quien pide es admin
export const createAdminClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
