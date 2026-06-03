import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SameState — connect through emotional similarity" },
      { name: "description", content: "Find people who feel what you feel. No likes. No followers. Just understanding." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between max-w-6xl mx-auto w-full">
        <Link to="/" className="font-display text-xl tracking-tight">SameState</Link>
        <div className="flex gap-2">
          <Link to="/auth"><Button variant="ghost">Sign in</Button></Link>
          <Link to="/auth" search={{ mode: "signup" }}><Button>Join</Button></Link>
        </div>
      </header>

      <section className="flex-1 max-w-3xl mx-auto px-6 pt-20 pb-32 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground mb-6">
          A quieter kind of social
        </p>
        <h1 className="font-display text-5xl md:text-7xl leading-[1.05] mb-6">
          Find people who feel<br />the way you feel.
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10">
          SameState matches you with others in the same emotional state — bored, stuck, burned out,
          searching. No followers. No likes. Just people who get it.
        </p>
        <Link to="/auth" search={{ mode: "signup" }}>
          <Button size="lg" className="px-8">Start anonymously</Button>
        </Link>
        <p className="text-xs text-muted-foreground mt-4">Takes 60 seconds. No profile photo required.</p>
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-6">
        {[
          { t: "No vanity metrics", d: "No likes, no followers, no streaks. Nothing to perform." },
          { t: "Emotional matching", d: "We pair you by how you feel, not what you do." },
          { t: "Private by default", d: "Anonymous handles. One-to-one chat only." },
        ].map((c) => (
          <div key={c.t} className="rounded-2xl border border-border bg-card p-6">
            <h3 className="font-display text-lg mb-2">{c.t}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{c.d}</p>
          </div>
        ))}
      </section>

      <footer className="py-8 text-center text-xs text-muted-foreground">
        SameState · built for connection, not attention
      </footer>
    </main>
  );
}
