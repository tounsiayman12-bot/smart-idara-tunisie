import { createFileRoute, Outlet, useNavigate, Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { ChevronRight, Home, Plus, Bell, FileText, LogOut, User } from "lucide-react";

export const Route = createFileRoute("/_m")({
  component: MobileLayout,
});

interface Coursier {
  id: string;
  name: string;
  active: boolean;
}

const STORAGE_KEY = "smart_idara_active_coursier";

interface MobileCtx {
  coursier: Coursier;
  cabinetId: string;
  cabinetName: string;
}

let _ctx: MobileCtx | null = null;
export function useMobileCtx(): MobileCtx {
  if (!_ctx) throw new Error("useMobileCtx outside coursier layout");
  return _ctx;
}

function MobileLayout() {
  const { user, cabinet, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [coursiers, setCoursiers] = useState<Coursier[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(() =>
    typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null,
  );

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!cabinet) return;
    (async () => {
      const { data } = await supabase
        .from("coursiers")
        .select("id, name, active")
        .eq("cabinet_id", cabinet.id)
        .eq("active", true)
        .order("name");
      setCoursiers(data ?? []);
    })();
  }, [cabinet]);

  if (loading || !cabinet) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      </div>
    );
  }

  const active = coursiers?.find((c) => c.id === activeId) ?? null;

  // Picker screen
  if (!active) {
    return (
      <div className="flex min-h-screen flex-col bg-primary text-primary-foreground">
        <div className="flex items-center gap-3 px-5 py-6">
          <Logo className="h-10 w-10 rounded bg-white p-1" />
          <div className="leading-tight">
            <div className="text-base font-bold">Smart Idara</div>
            <div className="text-xs text-primary-foreground/70">{cabinet.name}</div>
          </div>
        </div>
        <div className="flex-1 rounded-t-3xl bg-background px-5 pt-7 pb-6 text-foreground">
          <h1 className="text-xl font-bold">Qui êtes-vous ?</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sélectionnez votre profil coursier pour démarrer une démarche.
          </p>
          <div className="mt-5 space-y-2">
            {coursiers === null ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
              ))
            ) : coursiers.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Aucun coursier actif. Demandez à votre cabinet d'en ajouter un.
              </div>
            ) : (
              coursiers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    localStorage.setItem(STORAGE_KEY, c.id);
                    setActiveId(c.id);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border bg-card px-4 py-4 text-left transition-colors active:bg-accent"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-gold)]/20 text-[color:var(--accent-gold-foreground)]">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-xs text-muted-foreground">Coursier actif</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
          <div className="mt-8 text-center">
            <button
              onClick={signOut}
              className="text-xs text-muted-foreground underline-offset-2 hover:underline"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </div>
    );
  }

  _ctx = { coursier: active, cabinetId: cabinet.id, cabinetName: cabinet.name };

  const switchCoursier = () => {
    localStorage.removeItem(STORAGE_KEY);
    setActiveId(null);
    navigate({ to: "/m/accueil" });
  };

  const tabs = [
    { to: "/m/accueil", label: "Accueil", icon: Home, exact: true },
    { to: "/m/nouveau", label: "Nouveau", icon: Plus, exact: false },
    { to: "/m/notifications", label: "Notifs", icon: Bell, exact: false },
    { to: "/m/historique", label: "Historique", icon: FileText, exact: false },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="bg-primary text-primary-foreground">
        <div className="flex items-center justify-between gap-3 px-4 pt-5 pb-4">
          <button
            onClick={switchCoursier}
            className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium"
          >
            <User className="h-3.5 w-3.5" />
            {active.name.split(" ")[0]}
          </button>
          <div className="flex items-center gap-2">
            <Logo className="h-7 w-7 rounded bg-white p-0.5" />
            <span className="text-sm font-bold">Smart Idara</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-white/10 hover:text-primary-foreground h-9 w-9"
            onClick={signOut}
            aria-label="Déconnexion"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 pb-24">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur safe-area-pb">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map((t) => {
            const isActive = t.exact
              ? location.pathname === t.to
              : location.pathname.startsWith(t.to);
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <t.icon className="h-5 w-5" />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
