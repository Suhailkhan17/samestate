import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { ReactionBar } from "@/components/reaction-bar";
import { ReportMenu } from "@/components/report-menu";
import { StoryActions } from "@/components/story-actions";
import { emotionLabel } from "@/lib/samestate-constants";
import type { Story, Reaction } from "@/integrations/supabase/db-types";
import { PenLine } from "lucide-react";

export const Route = createFileRoute("/_app/feed")({
  head: () => ({ meta: [{ title: "Feed · SameState" }] }),
  component: FeedPage,
});

type StoryWithExtras = Story & { reactions: Reaction[]; handle: string };

async function fetchFeed(currentUserId: string): Promise<StoryWithExtras[]> {
  const { data: stories, error } = await supabase
    .from("stories")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  if (!stories || stories.length === 0) return [];

  const storyIds = stories.map((s) => s.id);
  const userIds = [...new Set(stories.map((s) => s.user_id))];

  const [{ data: reactions }, { data: profiles }] = await Promise.all([
    supabase.from("reactions").select("*").in("story_id", storyIds),
    supabase.from("profiles").select("user_id,display_handle").in("user_id", userIds),
  ]);

  const handleMap = new Map((profiles ?? []).map((p) => [p.user_id, p.display_handle]));
  const reactionsByStory = new Map<string, Reaction[]>();
  (reactions ?? []).forEach((r) => {
    const arr = reactionsByStory.get(r.story_id) ?? [];
    arr.push(r as Reaction);
    reactionsByStory.set(r.story_id, arr);
  });

  return stories.map((s) => ({
    ...(s as Story),
    reactions: reactionsByStory.get(s.id) ?? [],
    handle: handleMap.get(s.user_id) ?? "wanderer",
  }));
}

function FeedPage() {
  const { pathname } = useLocation();
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const isComposerRoute = pathname === "/feed/new";
  const { data: feed = [], isLoading } = useQuery({
    queryKey: ["feed"],
    enabled: !!user && !isComposerRoute,
    queryFn: () => fetchFeed(user!.id),
  });

  if (isComposerRoute) {
    return <Outlet />;
  }

  if (!user) {
    return (
      <main className="max-w-2xl mx-auto px-4 md:px-6 py-6 pb-28">
        <p className="text-sm text-muted-foreground">Loading your feed…</p>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-6 pb-28">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl">Today</h1>
          <p className="text-sm text-muted-foreground">Stories from people in the room with you.</p>
        </div>
        <Button size="sm" asChild>
          <Link to="/share"><PenLine className="h-4 w-4 mr-1.5" />Share</Link>
        </Button>
      </div>

      {isLoading && (
        <ul className="space-y-4">
          {[0, 1, 2].map((i) => (
            <li key={i} className="rounded-2xl border border-border bg-card p-5 animate-pulse">
              <div className="h-3 w-32 bg-muted rounded mb-3" />
              <div className="h-5 w-3/4 bg-muted rounded mb-3" />
              <div className="h-3 w-full bg-muted/70 rounded mb-1.5" />
              <div className="h-3 w-5/6 bg-muted/70 rounded mb-4" />
              <div className="flex gap-1.5">
                <div className="h-5 w-16 bg-muted rounded-full" />
                <div className="h-5 w-20 bg-muted rounded-full" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {!isLoading && feed.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground mb-4">No stories yet. Be the first to share.</p>
          <Button asChild>
            <Link to="/share">Write a story</Link>
          </Button>
        </div>
      )}

      <ul className="space-y-4">
        {feed.map((story) => (
          <li key={story.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground/80">{story.handle}</span>
                {" · "}
                {formatDistanceToNow(new Date(story.created_at), { addSuffix: true })}
              </div>
              <div className="flex items-center gap-1">
                {story.user_id === user.id ? (
                  <StoryActions storyId={story.id} onDeleted={() => qc.invalidateQueries({ queryKey: ["feed"] })} />
                ) : null}
                <ReportMenu targetStoryId={story.id} targetUserId={story.user_id} />
              </div>
            </div>
            <h2 className="font-display text-lg leading-snug mb-2">{story.title}</h2>
            <p className="text-sm text-foreground/85 whitespace-pre-wrap leading-relaxed mb-4">{story.content}</p>
            {story.emotional_tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {story.emotional_tags.map((t) => (
                  <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                    {emotionLabel(t)}
                  </span>
                ))}
              </div>
            )}
            <ReactionBar
              storyId={story.id}
              reactions={story.reactions}
              currentUserId={user.id}
              onChange={() => qc.invalidateQueries({ queryKey: ["feed"] })}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
