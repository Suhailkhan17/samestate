import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EMOTIONAL_STATES } from "@/lib/samestate-constants";
import type { EmotionalState } from "@/integrations/supabase/db-types";

const schema = z.object({
  title: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(2000),
});

export function StoryComposer() {
  const nav = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const loading = useAuthStore((s) => s.loading);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState<EmotionalState[]>(profile?.emotional_state ? [profile.emotional_state] : []);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile?.emotional_state) return;
    setTags((current) => (current.length === 0 ? [profile.emotional_state] : current));
  }, [profile?.emotional_state]);

  const toggle = (tag: EmotionalState) => {
    setTags((current) =>
      current.includes(tag) ? current.filter((value) => value !== tag) : [...current, tag],
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in again.");
      nav({ to: "/auth", replace: true });
      return;
    }

    const parsed = schema.safeParse({ title, content });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    if (tags.length === 0) {
      toast.error("Pick at least one emotional tag");
      return;
    }

    setBusy(true);
    const { error } = await supabase.from("stories").insert({
      user_id: user.id,
      title: parsed.data.title,
      content: parsed.data.content,
      emotional_tags: tags,
    });
    setBusy(false);

    if (error) {
      console.error("[stories.insert]", error);
      toast.error(error.message || "Could not share. Check your database policies.", {
        duration: 8000,
      });
      return;
    }

    toast.success("Shared.");
    nav({ to: "/feed" });
  };

  if (loading || !user) {
    return (
      <main className="max-w-xl mx-auto px-4 md:px-6 py-8 pb-28">
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Loading your story composer…
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-4 md:px-6 py-8 pb-28">
      <h1 className="font-display text-2xl mb-1">Share something</h1>
      <p className="text-sm text-muted-foreground mb-6">Anonymous by default. Just your handle.</p>
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="A name for this feeling"
          />
          <div className="text-xs text-muted-foreground text-right">{title.length}/100</div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="content">Story</Label>
          <Textarea
            id="content"
            value={content}
            maxLength={2000}
            rows={9}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What’s been on your mind?"
          />
          <div className="text-xs text-muted-foreground text-right">{content.length}/2000</div>
        </div>
        <div className="space-y-1.5">
          <Label>Emotional tags</Label>
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONAL_STATES.map((state) => {
              const active = tags.includes(state.value);
              return (
                <button
                  type="button"
                  key={state.value}
                  onClick={() => toggle(state.value)}
                  className={`px-3 py-1 rounded-full text-xs border ${
                    active ? "border-primary bg-primary/10" : "border-border text-muted-foreground"
                  }`}
                >
                  {state.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => nav({ to: "/feed" })}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Sharing…" : "Share"}</Button>
        </div>
      </form>
    </main>
  );
}