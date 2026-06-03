import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Deletes the authenticated user from auth.users. All public.* rows owned by
// the user cascade via ON DELETE CASCADE on user_id FKs (see schema).
export const deleteOwnAccount = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ accessToken: z.string().min(10) }).parse(input))
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const url = process.env.EXT_SUPABASE_URL ?? "https://mkoyxircvbwguajmtuse.supabase.co";
    const anon =
      process.env.EXT_SUPABASE_PUBLISHABLE_KEY ??
      "sb_publishable_ZwIQR6bvnSQeD7zQLxtqeQ_aaGODOTu";

    // Validate the bearer token to find the user
    const userClient = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${data.accessToken}` } },
    });
    const { data: u, error: uErr } = await userClient.auth.getUser();
    if (uErr || !u.user) throw new Error("Unauthorized");

    const userId = u.user.id;
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
