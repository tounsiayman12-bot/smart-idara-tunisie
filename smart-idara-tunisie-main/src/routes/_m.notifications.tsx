import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMobileCtx } from "./_m";
import { CheckCircle2, AlertTriangle, Clock, Bell } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type LogStatus = Database["public"]["Enums"]["log_status"];

export const Route = createFileRoute("/_m/notifications")({
  component: NotificationsPage,
});

interface Notif {
  id: string;
  administration: string;
  timestamp: string;
  status: LogStatus;
  cev_hash: string | null;
}

function NotificationsPage() {
  const { coursier, cabinetId } = useMobileCtx();
  const [notifs, setNotifs] = useState<Notif[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("logs")
        .select("id, administration, timestamp, status, cev_hash")
        .eq("cabinet_id", cabinetId)
        .eq("coursier_id", coursier.id)
        .order("timestamp", { ascending: false })
        .limit(20);
      setNotifs(data ?? []);
    })();
  }, [cabinetId, coursier.id]);

  return (
    <div className="px-4 pt-4 space-y-4">
      <div>
        <h1 className="text-xl font-bold">Notifications</h1>
        <p className="text-sm text-muted-foreground">
          Confirmations de certification ANCE
        </p>
      </div>

      {/* Featured push preview */}
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b bg-muted/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Aperçu notification push
        </div>
        <div className="flex items-start gap-3 px-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">Smart Idara</span>
              <span className="text-[10px] text-muted-foreground">à l'instant</span>
            </div>
            <div className="mt-0.5 text-sm">
              Log certifié ANCE ✓ — Recette Sfax 09:34
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Récentes
        </h2>
        <div className="rounded-2xl border bg-card divide-y">
          {notifs === null ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse" />
            ))
          ) : notifs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Bell className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Aucune notification.</p>
            </div>
          ) : (
            notifs.map((n) => <NotifRow key={n.id} n={n} />)
          )}
        </div>
      </div>
    </div>
  );
}

function NotifRow({ n }: { n: Notif }) {
  const meta = (() => {
    if (n.status === "certifie")
      return {
        icon: CheckCircle2,
        color: "var(--success)",
        title: "Log certifié ANCE ✓",
      };
    if (n.status === "litige")
      return {
        icon: AlertTriangle,
        color: "var(--destructive)",
        title: "Litige signalé",
      };
    return { icon: Clock, color: "var(--warning)", title: "En attente de certification" };
  })();
  const time = new Date(n.timestamp).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{
          backgroundColor: `color-mix(in oklab, ${meta.color} 15%, transparent)`,
          color: meta.color,
        }}
      >
        <meta.icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold">{meta.title}</span>
          <span className="shrink-0 text-[10px] text-muted-foreground">{time}</span>
        </div>
        <div className="truncate text-xs text-muted-foreground">{n.administration}</div>
        {n.cev_hash && (
          <div className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground/70">
            {n.cev_hash}
          </div>
        )}
      </div>
    </div>
  );
}
