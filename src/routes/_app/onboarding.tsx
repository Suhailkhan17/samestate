import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CAUSES, EMOTIONAL_STATES, LIFE_STAGES } from "@/lib/samestate-constants";
import type { Cause, EmotionalState, LifeStage } from "@/integrations/supabase/db-types";

export const Route = createFileRoute("/_app/onboarding")({
  head: () => ({ meta: [{ title: "Welcome · SameState" }] }),
  component: Onboarding,
});

function Onboarding() {
  const nav = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refresh = useAuthStore((s) => s.refreshProfile);

  const [step, setStep] = useState(0);
  const [state, setState] = useState<EmotionalState | null>(null);
  const [stage, setStage] = useState<LifeStage | null>(null);
  const [causes, setCauses] = useState<Cause[]>([]);
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.onboarded) nav({ to: "/feed", replace: true });
  }, [profile, nav]);

  const toggleCause = (c: Cause) =>
    setCauses((cs) => cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]);

  const submit = async () => {
    if (!user || !state || !stage) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({
      emotional_state: state, life_stage: stage, causes, bio, onboarded: true,
    }).eq("user_id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    await refresh();
    nav({ to: "/feed", replace: true });
  };

  const steps = [
    {
      title: "How are you feeling right now?",
      sub: "Pick the one that's loudest today.",
      valid: !!state,
      body: (
        <div className="grid grid-cols-2 gap-2">
          {EMOTIONAL_STATES.map((s) => (
            <button key={s.value} onClick={() => setState(s.value)}
              className={`text-left rounded-xl border p-4 transition-colors ${
                state === s.value ? "border-primary bg-accent" : "border-border hover:bg-accent/40"
              }`}>
              <div className="font-medium">{s.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.hint}</div>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "Where are you in life?",
      sub: "Roughly — no judgement.",
      valid: !!stage,
      body: (
        <div className="grid grid-cols-2 gap-2">
          {LIFE_STAGES.map((s) => (
            <button key={s.value} onClick={() => setStage(s.value)}
              className={`rounded-xl border p-3 text-sm transition-colors ${
                stage === s.value ? "border-primary bg-accent" : "border-border hover:bg-accent/40"
              }`}>
              {s.label}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "What's contributing to this?",
      sub: "Pick any that resonate.",
      valid: causes.length > 0,
      body: (
        <div className="flex flex-wrap gap-2">
          {CAUSES.map((c) => {
            const on = causes.includes(c.value);
            return (
              <button key={c.value} onClick={() => toggleCause(c.value)}
                className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                  on ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground"
                }`}>
                {c.label}
              </button>
            );
          })}
        </div>
      ),
    },
    {
      title: "A short note (optional)",
      sub: "What would you want a stranger going through the same thing to know? Max 300 characters.",
      valid: true,
      body: (
        <div>
          <Textarea value={bio} maxLength={300} rows={5}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Some days are heavier than others…" />
          <div className="text-xs text-muted-foreground mt-1 text-right">{bio.length}/300</div>
        </div>
      ),
    },
  ];

  const s = steps[step];

  return (
    <main className="max-w-xl mx-auto px-6 py-10 pb-28">
      <div className="flex gap-1.5 mb-8">
        {steps.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />
        ))}
      </div>
      <h1 className="font-display text-3xl mb-2">{s.title}</h1>
      <p className="text-muted-foreground mb-8">{s.sub}</p>
      <div className="mb-10">{s.body}</div>
      <div className="flex justify-between">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        {step < steps.length - 1 ? (
          <Button disabled={!s.valid} onClick={() => setStep(step + 1)}>Continue</Button>
        ) : (
          <Button disabled={!s.valid || busy} onClick={submit}>
            {busy ? "Saving…" : "Enter SameState"}
          </Button>
        )}
      </div>
    </main>
  );
}
