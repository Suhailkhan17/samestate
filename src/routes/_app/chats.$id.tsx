import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { ReportMenu } from "@/components/report-menu";
import { similarityScore } from "@/lib/matching";
import type { Conversation, Message, Profile } from "@/integrations/supabase/db-types";

export const Route = createFileRoute("/_app/chats/$id")({
  head: () => ({ meta: [{ title: "Chat · SameState" }] }),
  component: ChatRoom,
});

function ChatRoom() {
  const nav = useNavigate();
  const { id } = Route.useParams();
  const me = useAuthStore((s) => s.user)!;
  const myProfile = useAuthStore((s) => s.profile);

  const [conv, setConv] = useState<Conversation | null>(null);
  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // load conv + other profile + messages
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: c, error } = await supabase.from("conversations").select("*").eq("id", id).maybeSingle();
      if (cancelled) return;
      if (error || !c) { toast.error("Conversation not found"); nav({ to: "/chats" }); return; }
      setConv(c as Conversation);
      const otherId = (c as Conversation).user_a === me.id ? (c as Conversation).user_b : (c as Conversation).user_a;
      const { data: p } = await supabase.from("profiles").select("*").eq("user_id", otherId).maybeSingle();
      if (!cancelled) setOther(p as Profile | null);
      const { data: msgs } = await supabase.from("messages").select("*").eq("conversation_id", id).order("created_at");
      if (!cancelled) setMessages((msgs ?? []) as Message[]);

      // mark incoming as read
      await supabase.from("messages").update({ read_at: new Date().toISOString() })
        .eq("conversation_id", id).neq("sender_id", me.id).is("read_at", null);
    })();
    return () => { cancelled = true; };
  }, [id, me.id, nav]);

  // realtime subscription
  useEffect(() => {
    const ch = supabase.channel(`conv:${id}`, { config: { presence: { key: me.id } } })
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        async (payload) => {
          const m = payload.new as Message;
          setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, m]);
          if (m.sender_id !== me.id) {
            await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
          }
        })
      .on("postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        (payload) => {
          const m = payload.new as Message;
          setMessages((prev) => prev.map((x) => x.id === m.id ? m : x));
        })
      .on("broadcast", { event: "typing" }, (payload) => {
        if (payload.payload?.user_id !== me.id) {
          setOtherTyping(true);
          setTimeout(() => setOtherTyping(false), 2500);
        }
      })
      .subscribe();
    channelRef.current = ch;
    return () => { void supabase.removeChannel(ch); };
  }, [id, me.id]);

  // autoscroll
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length, otherTyping]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    const { error } = await supabase.from("messages").insert({
      conversation_id: id, sender_id: me.id, content,
    });
    if (error) toast.error(error.message);
  };

  const onTyping = (v: string) => {
    setDraft(v);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      void channelRef.current?.send({ type: "broadcast", event: "typing", payload: { user_id: me.id } });
    }, 150);
  };

  const score = myProfile && other ? similarityScore(myProfile, other) : null;

  return (
    <main className="max-w-2xl mx-auto h-[calc(100vh-3.5rem)] md:h-[calc(100vh-3.5rem)] flex flex-col">
      <header className="flex items-center gap-3 px-4 md:px-6 py-3 border-b border-border">
        <Link to="/chats" className="md:hidden text-muted-foreground"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{other?.display_handle ?? "…"}</div>
          {score !== null && (
            <div className="text-[11px] text-muted-foreground">{score}% emotional similarity</div>
          )}
        </div>
        {other && <ReportMenu targetUserId={other.user_id} />}
      </header>

      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-2">
        {messages.map((m, i) => {
          const mine = m.sender_id === me.id;
          const prev = messages[i - 1];
          const showGap = !prev || prev.sender_id !== m.sender_id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"} ${showGap ? "mt-3" : ""}`}>
              <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                mine ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-secondary text-secondary-foreground rounded-bl-sm"
              }`}>
                <p className="whitespace-pre-wrap">{m.content}</p>
                {mine && (
                  <div className="text-[10px] opacity-60 text-right mt-0.5">
                    {m.read_at ? "Read" : "Sent"}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {otherTyping && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-secondary px-3.5 py-2 text-xs text-muted-foreground">
              typing…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="border-t border-border px-3 md:px-4 py-3 flex gap-2 mb-16 md:mb-0">
        <input
          value={draft}
          onChange={(e) => onTyping(e.target.value)}
          placeholder="Say something honest…"
          maxLength={4000}
          className="flex-1 rounded-full bg-input/60 border border-border px-4 py-2 text-sm focus:outline-none focus:border-primary"
        />
        <Button type="submit" size="icon" className="rounded-full shrink-0" disabled={!draft.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </main>
  );
}
