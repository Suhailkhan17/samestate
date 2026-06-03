import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import type { Conversation, Message, Profile } from "@/integrations/supabase/db-types";

export const Route = createFileRoute("/_app/chats")({
  head: () => ({ meta: [{ title: "Chats · SameState" }] }),
  component: ChatsPage,
});

type Row = {
  conversation: Conversation;
  other: Pick<Profile, "user_id" | "display_handle">;
  lastMessage?: Message;
  unread: number;
};

function ChatsPage() {
  const me = useAuthStore((s) => s.user)!;
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["chats", me.id],
    queryFn: async (): Promise<Row[]> => {
      const { data: convs, error } = await supabase
        .from("conversations").select("*")
        .or(`user_a.eq.${me.id},user_b.eq.${me.id}`)
        .order("last_message_at", { ascending: false, nullsFirst: false });
      if (error) throw error;
      if (!convs?.length) return [];
      const otherIds = convs.map((c: Conversation) => c.user_a === me.id ? c.user_b : c.user_a);
      const convIds = convs.map((c: Conversation) => c.id);

      const [{ data: profiles }, { data: lastMsgs }, { data: unreads }] = await Promise.all([
        supabase.from("profiles").select("user_id,display_handle").in("user_id", otherIds),
        supabase.from("messages").select("*").in("conversation_id", convIds)
          .order("created_at", { ascending: false }),
        supabase.from("messages").select("conversation_id").in("conversation_id", convIds)
          .neq("sender_id", me.id).is("read_at", null),
      ]);

      const pMap = new Map((profiles ?? []).map((p) => [p.user_id as string, p as { user_id: string; display_handle: string }]));
      const lastMap = new Map<string, Message>();
      (lastMsgs ?? []).forEach((m: Message) => {
        if (!lastMap.has(m.conversation_id)) lastMap.set(m.conversation_id, m);
      });
      const unreadMap = new Map<string, number>();
      (unreads ?? []).forEach((m: { conversation_id: string }) =>
        unreadMap.set(m.conversation_id, (unreadMap.get(m.conversation_id) ?? 0) + 1));

      return convs.map((c: Conversation) => {
        const otherId = c.user_a === me.id ? c.user_b : c.user_a;
        const otherProfile = pMap.get(otherId) ?? { user_id: otherId, display_handle: "wanderer" };
        return {
          conversation: c,
          other: otherProfile,
          lastMessage: lastMap.get(c.id),
          unread: unreadMap.get(c.id) ?? 0,
        };
      });
    },
  });

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 py-6 pb-28">
      <h1 className="font-display text-2xl mb-1">Conversations</h1>
      <p className="text-sm text-muted-foreground mb-6">One-to-one. Nothing public.</p>
      {isLoading && (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
          {[0, 1, 2].map((i) => (
            <li key={i} className="p-4 animate-pulse">
              <div className="h-4 w-24 bg-muted rounded mb-2" />
              <div className="h-3 w-3/4 bg-muted/70 rounded" />
            </li>
          ))}
        </ul>
      )}
      {!isLoading && rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground text-sm">
          No conversations yet. Visit <Link to="/matches" className="text-primary underline">Matches</Link> to start one.
        </div>
      )}
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
        {rows.map((r) => (
          <li key={r.conversation.id}>
            <Link to="/chats/$id" params={{ id: r.conversation.id }}
              className="flex items-center gap-3 p-4 hover:bg-accent/40 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium truncate">{r.other.display_handle}</span>
                  {r.lastMessage && (
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {formatDistanceToNow(new Date(r.lastMessage.created_at), { addSuffix: true })}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 mt-0.5">
                  <p className="text-sm text-muted-foreground truncate">
                    {r.lastMessage?.content ?? <span className="italic">No messages yet</span>}
                  </p>
                  {r.unread > 0 && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                      {r.unread}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
