import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMobileCtx } from "./_m";
import { StatusBadge } from "@/components/StatusBadge";
import { FileText } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type LogStatus = Database["public"]["Enums"]["log_status"];

export const Route = createFileRoute("/_m/historique")({
  component: HistoriquePage,
});

interface LogRow {
  id: string;
  administration: string;
  timestamp: string;
  status: LogStatus;
  note: string | null;
}

function HistoriquePage() {
  const { coursier, cabinetId } = useMobileCtx();
  const [logs, setLogs] = useState<LogRow[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("logs")
        .select("id, administration, timestamp, status, note")
        .eq("cabinet_id", cabinetId)
        .eq("coursier_id", coursier.id)
        .order("timestamp", { ascending: false })
        .limit(50);
      setLogs(data ?? []);
    })();
  }, [cabinetId, coursier.id]);

  return (
    <div className="px-4 pt-4 space-y-4">
      <div>
        <h1 className="text-xl font-bold">Mon historique</h1>
        <p className="text-sm text-muted-foreground">
          50 dernières démarches enregistrées
        </p>
      </div>
      <div className="rounded-2xl border bg-card divide-y">
        {logs === null ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse" />
          ))
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              Aucune démarche enregistrée pour l'instant.
            </p>
          </div>
        ) : (
          logs.map((l) => (
            <div key={l.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{l.administration}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(l.timestamp).toLocaleString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  {l.note && (
                    <div className="mt-1 line-clamp-2 text-xs italic text-muted-foreground">
                      « {l.note} »
                    </div>
                  )}
                </div>
                <StatusBadge status={l.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
