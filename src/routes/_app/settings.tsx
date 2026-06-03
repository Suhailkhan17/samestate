import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteOwnAccount } from "@/lib/account.functions";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings · SameState" }] }),
  component: SettingsPage,
});

const handleSchema = z
  .string()
  .trim()
  .min(2, "At least 2 characters")
  .max(40, "Max 40 characters")
  .regex(/^[a-zA-Z0-9_-]+$/, "Letters, numbers, _ and - only");

function SettingsPage() {
  const nav = useNavigate();
  const profile = useAuthStore((s) => s.profile);
  const refresh = useAuthStore((s) => s.refreshProfile);
  const signOut = useAuthStore((s) => s.signOut);
  

  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [savingHandle, setSavingHandle] = useState(false);
  const [savingBio, setSavingBio] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setHandle(profile.display_handle);
    setBio(profile.bio ?? "");
  }, [profile]);

  if (!profile) return null;

  const saveHandle = async () => {
    const parsed = handleSchema.safeParse(handle);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setSavingHandle(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_handle: parsed.data })
      .eq("id", profile.id);
    setSavingHandle(false);
    if (error) return toast.error(error.message);
    await refresh();
    toast.success("Handle updated.");
  };

  const saveBio = async () => {
    setSavingBio(true);
    const { error } = await supabase
      .from("profiles")
      .update({ bio: bio.slice(0, 300) })
      .eq("id", profile.id);
    setSavingBio(false);
    if (error) return toast.error(error.message);
    await refresh();
    toast.success("Bio updated.");
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Not signed in");
      // Best-effort client cleanup (RLS-scoped). The auth user delete cascades
      // the rest via FK ON DELETE CASCADE.
      await supabase.from("stories").delete().eq("user_id", profile.user_id);
      await supabase.from("reactions").delete().eq("user_id", profile.user_id);
      await deleteOwnAccount({ data: { accessToken: token } });
      await supabase.auth.signOut();
      toast.success("Your account has been deleted.");
      nav({ to: "/", replace: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete account");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-4 md:px-6 py-8 pb-28 space-y-8">
      <h1 className="font-display text-2xl">Settings</h1>

      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div>
          <h2 className="font-medium mb-1">Display handle</h2>
          <p className="text-xs text-muted-foreground mb-3">Shown anonymously next to your stories and chats.</p>
          <div className="flex gap-2">
            <Input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={40} />
            <Button onClick={saveHandle} disabled={savingHandle}>{savingHandle ? "…" : "Save"}</Button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div>
          <Label htmlFor="bio" className="font-medium">Bio</Label>
          <p className="text-xs text-muted-foreground mt-1 mb-3">Up to 300 characters.</p>
          <Textarea id="bio" rows={4} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">{bio.length}/300</span>
            <Button size="sm" onClick={saveBio} disabled={savingBio}>{savingBio ? "…" : "Save bio"}</Button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 space-y-3">
        <h2 className="font-medium">Session</h2>
        <Button variant="secondary" onClick={() => void signOut().then(() => nav({ to: "/" }))}>
          Sign out
        </Button>
      </section>

      <section className="rounded-2xl border border-destructive/40 bg-destructive/5 p-6 space-y-3">
        <h2 className="font-medium text-destructive">Delete account</h2>
        <p className="text-xs text-muted-foreground">
          Permanently removes your profile, stories, reactions, conversations and messages. This cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={deleting}>
              {deleting ? "Deleting…" : "Delete my account"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your SameState account?</AlertDialogTitle>
              <AlertDialogDescription>
                This is permanent. All your data will be removed and you'll be signed out.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Yes, delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </main>
  );
}
