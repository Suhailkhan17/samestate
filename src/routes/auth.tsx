import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthStore } from "@/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const searchSchema = z.object({ mode: z.enum(["signin", "signup"]).default("signin") });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in · SameState" }] }),
  component: AuthPage,
});

const credsSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode } = Route.useSearch();
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const loading = useAuthStore((s) => s.loading);

  useEffect(() => {
    if (loading) return;
    if (session) {
      navigate({ to: profile?.onboarded ? "/feed" : "/onboarding", replace: true });
    }
  }, [session, profile, loading, navigate]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetMode) {
      const parsed = z.string().email().safeParse(email);
      if (!parsed.success) return toast.error("Enter a valid email");
      setBusy(true);
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Reset link sent. Check your inbox.");
      setResetMode(false);
      return;
    }
    const parsed = credsSchema.safeParse({ email, password });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}/onboarding` },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Welcome. Check your email to confirm (or continue if confirmation is off).");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
    }
  };

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="block text-center font-display text-2xl mb-8">SameState</Link>
        <div className="rounded-2xl border border-border bg-card p-7 shadow-soft">
          <h1 className="font-display text-2xl mb-1">
            {resetMode ? "Reset password" : mode === "signup" ? "Create an account" : "Welcome back"}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {resetMode ? "We'll email you a link." :
             mode === "signup" ? "Anonymous by default. No photo, no name required." :
             "Continue where you left off."}
          </p>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" required
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {!resetMode && (
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "…" : resetMode ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}
            </Button>
          </form>
          <div className="mt-5 text-sm text-center space-y-2">
            {!resetMode && mode === "signin" && (
              <button onClick={() => setResetMode(true)} className="text-muted-foreground hover:text-foreground">
                Forgot password?
              </button>
            )}
            {resetMode && (
              <button onClick={() => setResetMode(false)} className="text-muted-foreground hover:text-foreground">
                Back to sign in
              </button>
            )}
            <div className="text-muted-foreground">
              {mode === "signup" ? "Already have an account? " : "New here? "}
              <Link to="/auth" search={{ mode: mode === "signup" ? "signin" : "signup" }}
                className="text-primary hover:underline">
                {mode === "signup" ? "Sign in" : "Create one"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
