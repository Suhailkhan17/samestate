import { Link, useLocation } from "@tanstack/react-router";
import { Home, Users, MessageCircle, User as UserIcon, Settings as SettingsIcon } from "lucide-react";

const tabs = [
  { to: "/feed", label: "Feed", icon: Home },
  { to: "/matches", label: "Matches", icon: Users },
  { to: "/chats", label: "Chats", icon: MessageCircle },
  { to: "/profile", label: "Profile", icon: UserIcon },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AppNav() {
  const { pathname } = useLocation();
  return (
    <>
      {/* Top bar — desktop */}
      <header className="hidden md:flex sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
        <div className="max-w-3xl mx-auto w-full px-6 h-14 flex items-center justify-between">
          <Link to="/feed" className="font-display text-lg">SameState</Link>
          <nav className="flex items-center gap-1">
            {tabs.map((t) => {
              const active = pathname === t.to || pathname.startsWith(t.to + "/");
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                    active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 border-t border-border bg-background/95 backdrop-blur">
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = pathname === t.to || pathname.startsWith(t.to + "/");
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex flex-col items-center gap-1 py-2.5 text-[10px] ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
