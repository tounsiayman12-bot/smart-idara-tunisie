import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMobileCtx } from "./_m";
import { StatusBadge } from "@/components/StatusBadge";
import { MapPin, Wifi, Plus, Building2, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Database } from "@/integrations/supabase/types";

type LogStatus = Database["public"]["Enums"]["log_status"];

export const Route = createFileRoute("/_m/accueil")({
  component: CoursierHome,
});

interface Administration {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface RecentLog {
  id: string;
  administration: string;
  timestamp: string;
  status: LogStatus;
}

type GpsState = "checking" | "active" | "weak" | "denied";

function CoursierHome() {
  const { coursier, cabinetId } = useMobileCtx();
  const [admins, setAdmins] = useState<Administration[] | null>(null);
  const [selectedAdmin, setSelectedAdmin] = useState<string | null>(() =>
    typeof window !== "undefined"
      ? localStorage.getItem(`smart_idara_target_admin_${coursier.id}`)
      : null,
  );
  const [recent, setRecent] = useState<RecentLog[] | null>(null);
  const [gps, setGps] = useState<GpsState>("checking");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("administrations")
        .select("id, name, address, city, latitude, longitude")
        .order("name");
      setAdmins(data ?? []);
    })();

    (async () => {
      const { data } = await supabase
        .from("logs")
        .select("id, administration, timestamp, status")
        .eq("cabinet_id", cabinetId)
        .eq("coursier_id", coursier.id)
        .order("timestamp", { ascending: false })
        .limit(5);
      setRecent(data ?? []);
    })();

    if (!("geolocation" in navigator)) {
      setGps("denied");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => setGps(pos.coords.accuracy < 50 ? "active" : "weak"),
      () => setGps("denied"),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [cabinetId, coursier.id]);

  const target = admins?.find((a) => a.id === selectedAdmin) ?? null;

  const setTarget = (id: string) => {
    localStorage.setItem(`smart_idara_target_admin_${coursier.id}`, id);
    setSelectedAdmin(id);
  };

  return (
    <div className="space-y-5">
      {/* Status pill */}
      <div className="flex items-center justify-between px-4 pt-4">
        <div className="text-sm">
          <div className="font-semibold">Bonjour {coursier.name.split(" ")[0]} 👋</div>
          <div className="text-xs text-muted-foreground">Mission du jour</div>
        </div>
        <GpsIndicator state={gps} />
      </div>

      {/* Active assignment */}
      <div className="px-4">
        {target ? (
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="bg-[image:var(--gradient-primary)] px-5 py-4 text-primary-foreground">
              <div className="text-[11px] uppercase tracking-wider opacity-80">
                Démarche en cours
              </div>
              <div className="mt-1 text-lg font-bold leading-tight">{target.name}</div>
              <div className="mt-1 flex items-center gap-1.5 text-xs opacity-90">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {target.address ?? "Adresse non disponible"}
                  {target.city ? `, ${target.city}` : ""}
                </span>
              </div>
            </div>
            <div className="px-4 py-4">
              <Link
                to="/m/nouveau"
                search={{ admin: target.id }}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[color:var(--accent-gold)] px-4 text-base font-bold text-[color:var(--accent-gold-foreground)] shadow-md transition-transform active:scale-[0.98]"
              >
                <Navigation className="h-5 w-5" />
                Je suis arrivé au guichet
              </Link>
              <button
                onClick={() => setSelectedAdmin(null)}
                className="mt-3 w-full text-center text-xs text-muted-foreground"
              >
                Changer d'administration
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="text-sm font-semibold">Quelle administration visitez-vous ?</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Sélectionnez votre destination pour activer le suivi.
            </p>
            <div className="mt-4 max-h-[40vh] space-y-2 overflow-y-auto">
              {admins === null
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
                  ))
                : admins.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setTarget(a.id)}
                      className="flex w-full items-center gap-3 rounded-xl border bg-background px-3 py-3 text-left transition-colors active:bg-accent"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{a.name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {a.city ?? "—"}
                        </div>
                      </div>
                    </button>
                  ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent logs */}
      <section className="px-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Mes derniers logs</h2>
          <Link to="/m/historique" className="text-xs font-medium text-primary">
            Voir tout
          </Link>
        </div>
        <div className="rounded-2xl border bg-card divide-y">
          {recent === null ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse" />
            ))
          ) : recent.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Aucun log pour le moment.
            </div>
          ) : (
            recent.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{l.administration}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(l.timestamp).toLocaleString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
                <StatusBadge status={l.status} />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Floating new log */}
      <div className="px-4">
        <Button asChild variant="outline" className="h-12 w-full rounded-xl">
          <Link to="/m/nouveau">
            <Plus className="h-4 w-4" /> Nouveau log manuel
          </Link>
        </Button>
      </div>
    </div>
  );
}

function GpsIndicator({ state }: { state: GpsState }) {
  if (state === "active") {
    return (
      <div className="flex items-center gap-1.5 rounded-full bg-[color:var(--success)]/15 px-3 py-1.5 text-[11px] font-semibold text-[color:var(--success)]">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--success)] opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[color:var(--success)]" />
        </span>
        GPS actif
      </div>
    );
  }
  if (state === "weak" || state === "denied") {
    return (
      <div className="flex items-center gap-1.5 rounded-full bg-[color:var(--warning)]/15 px-3 py-1.5 text-[11px] font-semibold text-[color:var(--warning-foreground)]">
        <Wifi className="h-3 w-3" />
        {state === "weak" ? "GPS faible — Wi-Fi" : "GPS refusé — Wi-Fi"}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
      <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground" />
      Localisation…
    </div>
  );
}
