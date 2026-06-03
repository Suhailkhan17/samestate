import { createClient } from "@supabase/supabase-js";

const url = process.env.EXT_SUPABASE_URL ?? "https://mkoyxircvbwguajmtuse.supabase.co";
const serviceKey = process.env.EXT_SUPABASE_SERVICE_ROLE_KEY;

if (!serviceKey) {
  console.warn("[supabase] EXT_SUPABASE_SERVICE_ROLE_KEY missing — admin operations will fail");
}

export const supabaseAdmin = createClient(url, serviceKey ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});
