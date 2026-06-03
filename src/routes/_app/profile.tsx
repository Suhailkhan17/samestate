import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CAUSES, EMOTIONAL_STATES, LIFE_STAGES, causeLabel, emotionLabel, stageLabel } from "@/lib/samestate-constants";
import type { Cause, EmotionalState, LifeStage } from "@/integrations/supabase/db-types";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({ meta: [{ title: "Profile · SameState" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = useAuthStore((s) => s.profile);
  const refresh = useAuthStore((s) => s.refreshProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const [editing, setEditing] = useState(false);
  const [handle, setHandle] = useState("");
  const [state, setState] = useState<EmotionalState | null>(null);
  const [stage, setStage] = useState<LifeStage | null>(null);
  const [causes, setCauses] = useState<Cause[]>([]);
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setHandle(profile.display_handle);
    setState(profile.emotional_state);
    setStage(profile.life_stage);
    setCauses(profile.causes ?? []);
    setBio(profile.bio ?? "");
  }, [profile, editing]);

  if (!profile) return null;

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("profiles").update({
      display_handle: handle.trim().slice(0, 40) || profile.display_handle,
      emotional_state: state, life_stage: stage, causes, bio: bio.slice(0, 300),
    }).eq("id", profile.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    await refresh();
    setEditing(false);
    toast.success("Updated.");
  };

  if (!editing) {
    return (
      <main className="max-w-xl mx-auto px-4 md:px-6 py-8 pb-28">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl">Your profile</h1>
          <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <Row label="Handle" value={profile.display_handle} />
          <Row label="Feeling" value={emotionLabel(profile.emotional_state)} />
          <Row label="Life stage" value={stageLabel(profile.life_stage)} />
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">Causes</div>
            <div className="flex flex-wrap gap-1.5">
              {profile.causes?.length
                ? profile.causes.map((c) => (
                    <span key={c} className="text-xs px-2 py-0.5 rounded-full bg-secondary">{causeLabel(c)}</span>
                  ))
                : <span className="text-sm text-muted-foreground">—</span>}
            </div>
          </div>
          {profile.bio && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">Bio</div>
              <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>
            </div>
          )}
        </div>
        <Button variant="ghost" className="mt-6 text-muted-foreground" onClick={() => void signOut()}>
          Sign out
        </Button>
      </main>
    );
  }

  const toggleCause = (c: Cause) =>
    setCauses((cs) => cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]);

  return (
    <main className="max-w-xl mx-auto px-4 md:px-6 py-8 pb-28 space-y-5">
      <h1 className="font-display text-2xl">Edit profile</h1>
      <div className="space-y-1.5">
        <Label htmlFor="handle">Handle</Label>
        <Input id="handle" value={handle} maxLength={40} onChange={(e) => setHandle(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Current feeling</Label>
        <div className="grid grid-cols-2 gap-2">
          {EMOTIONAL_STATES.map((s) => (
            <button key={s.value} onClick={() => setState(s.value)} type="button"
              className={`rounded-lg border p-2 text-sm ${state === s.value ? "border-primary bg-accent" : "border-border"}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Life stage</Label>
        <div className="grid grid-cols-2 gap-2">
          {LIFE_STAGES.map((s) => (
            <button key={s.value} onClick={() => setStage(s.value)} type="button"
              className={`rounded-lg border p-2 text-sm ${stage === s.value ? "border-primary bg-accent" : "border-border"}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Causes</Label>
        <div className="flex flex-wrap gap-1.5">
          {CAUSES.map((c) => {
            const on = causes.includes(c.value);
            return (
              <button type="button" key={c.value} onClick={() => toggleCause(c.value)}
                className={`px-3 py-1 rounded-full text-xs border ${on ? "border-primary bg-primary/10" : "border-border text-muted-foreground"}`}>
                {c.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" value={bio} maxLength={300} rows={4} onChange={(e) => setBio(e.target.value)} />
        <div className="text-xs text-muted-foreground text-right">{bio.length}/300</div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
        <Button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-0.5">{label}</div>
      <div className="text-sm">{value}</div>
    </div>
  );
}
