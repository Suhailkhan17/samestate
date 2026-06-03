import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { similarityScore } from "@/lib/matching";
import { causeLabel, emotionLabel, stageLabel } from "@/lib/samestate-constants";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/integrations/supabase/db-types";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/matches")({
  head: () => ({ meta: [{ title: "Matches · SameState" }] }),
  component: MatchesPage,
});

function MatchesPage() {
  const nav = useNavigate();
  const me = useAuthStore((s) => s.profile);
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["matches", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles").select("*")
        .neq("user_id", me!.user_id).eq("onboarded", true).limit(200);
      if (error) throw error;
      return data as Profile[];
    },
  });

  const scored = (profiles ?? [])
    .map((p) => ({ p, score: similarityScore(me!, p) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);

  const openChat = async (other: Profile) => {
    if (!me) return;
    const [a, b] = [me.user_id, other.user_id].sort();
    const { data: existing } = await supabase
      .from("conversations").select("id").eq("user_a", a).eq("user_b", b).maybeSingle();
    let id = existing?.id;
    if (!id) {
      const { data, error } = await supabase
        .from("conversations").insert({ user_a: a, user_b: b }).select("id").single();
      if (error) return toast.error(error.message);
      id = data.id;
    }
    nav({ to: "/chats/$id", params: { id: id! } });
  };

  if (!me) return null;

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-6 pb-28">
      <h1 className="font-display text-2xl mb-1">People in the same state</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Ranked by emotional similarity, life stage, and shared causes.
      </p>
      {isLoading && <p className="text-sm text-muted-foreground">Finding people…</p>}
      <ul className="space-y-3">
        {scored.map(({ p, score }) => (
          <li key={p.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <div className="font-medium">{p.display_handle}</div>
                <div className="text-xs text-muted-foreground">
                  {emotionLabel(p.emotional_state)} · {stageLabel(p.life_stage)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl text-primary">{score}%</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">similar</div>
              </div>
            </div>
            {p.bio && <p className="text-sm text-foreground/80 italic mb-3">"{p.bio}"</p>}
            {p.causes?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {p.causes.slice(0, 4).map((c) => (
                  <span key={c} className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                    {causeLabel(c)}
                  </span>
                ))}
              </div>
            )}
            <Button size="sm" variant="secondary" onClick={() => void openChat(p)}>
              Start a conversation
            </Button>
          </li>
        ))}
        {!isLoading && scored.length === 0 && (
          <p className="text-sm text-muted-foreground">No one else has joined yet. Check back soon.</p>
        )}
      </ul>
    </main>
  );
}
