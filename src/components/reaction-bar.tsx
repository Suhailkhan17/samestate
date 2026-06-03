import { useMemo } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { REACTIONS } from "@/lib/samestate-constants";
import type { Reaction, ReactionType } from "@/integrations/supabase/db-types";

export function ReactionBar({
  storyId, reactions, currentUserId, onChange,
}: {
  storyId: string;
  reactions: Reaction[];
  currentUserId: string;
  onChange: () => void;
}) {
  const counts = useMemo(() => {
    const m = new Map<ReactionType, { count: number; mine: boolean }>();
    REACTIONS.forEach((r) => m.set(r.value, { count: 0, mine: false }));
    reactions.forEach((r) => {
      const c = m.get(r.reaction_type)!;
      c.count++;
      if (r.user_id === currentUserId) c.mine = true;
    });
    return m;
  }, [reactions, currentUserId]);

  const toggle = async (type: ReactionType) => {
    const c = counts.get(type)!;
    if (c.mine) {
      const { error } = await supabase.from("reactions").delete()
        .match({ story_id: storyId, user_id: currentUserId, reaction_type: type });
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("reactions").insert({
        story_id: storyId, user_id: currentUserId, reaction_type: type,
      });
      if (error) return toast.error(error.message);
    }
    onChange();
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {REACTIONS.map((r) => {
        const c = counts.get(r.value)!;
        return (
          <button key={r.value} onClick={() => void toggle(r.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              c.mine
                ? "border-primary bg-primary/15 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-accent/40"
            }`}>
            {r.label}{c.count > 0 && <span className="ml-1.5 opacity-70">{c.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
