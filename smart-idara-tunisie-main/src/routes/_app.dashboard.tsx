import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { LogDetailModal, type LogDetail } from "@/components/LogDetailModal";
import { SeedDemoData } from "@/components/SeedDemoData";
import {
  FileCheck,
  ClipboardList,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export const Route = createFileRoute("/_app/dashboard")({
  component: DashboardPage,
});

interface Stats {
  monthCount: number;
  certified: number;
  litiges: number;
  penaltiesAvoided: number;
}

function DashboardPage() {
  const { cabinet } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [logs, setLogs] = useState<LogDetail[] | null>(null);
  const [coursiersCount, setCoursiersCount] = useState(0);
  const [selected, setSelected] = useState<LogDetail | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!cabinet) return;
    let cancelled = false;
    (async () => {
      setStats(null);
      setLogs(null);
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [{ data: monthLogs }, { data: recentLogs }, { count: cCount }] =
        await Promise.all([
          supabase
            .from("logs")
            .select("id, status")
            .eq("cabinet_id", cabinet.id)
            .gte("timestamp", startOfMonth.toISOString()),
          supabase
            .from("logs")
            .select(
              "id, administration, timestamp, gps_lat, gps_lng, status, cev_hash, pdf_url, coursiers(name)",
            )
            .eq("cabinet_id", cabinet.id)
            .order("timestamp", { ascending: false })
            .limit(8),
          supabase
            .from("coursiers")
            .select("id", { count: "exact", head: true })
            .eq("cabinet_id", cabinet.id),
        ]);

      if (cancelled) return;
      const certified = monthLogs?.filter((l) => l.status === "certifie").length ?? 0;
      const litiges = monthLogs?.filter((l) => l.status === "litige").length ?? 0;
      setStats({
        monthCount: monthLogs?.length ?? 0,
        certified,
        litiges,
        penaltiesAvoided: certified * 250, // estimated 250 DT per certified procedure
      });
      setLogs((recentLogs as unknown as LogDetail[]) ?? []);
      setCoursiersCount(cCount ?? 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [cabinet, refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tableau de bord</h1>
          <p className="text-sm text-muted-foreground">
            Vue d'ensemble des démarches administratives certifiées de votre cabinet
          </p>
        </div>
      </div>

      <SeedDemoData onSeeded={refresh} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={ClipboardList}
          label="Démarches ce mois"
          value={stats?.monthCount}
          tone="primary"
        />
        <MetricCard
          icon={ShieldCheck}
          label="Logs certifiés"
          value={stats?.certified}
          tone="success"
        />
        <MetricCard
          icon={FileCheck}
          label="Pénalités évitées (DT)"
          value={stats?.penaltiesAvoided}
          tone="gold"
        />
        <MetricCard
          icon={AlertTriangle}
          label="Dossiers litiges"
          value={stats?.litiges}
          tone="destructive"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Logs récents</CardTitle>
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link to="/logs">
              Voir tous <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {logs === null ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <EmptyState coursiersCount={coursiersCount} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Administration</TableHead>
                    <TableHead>Coursier</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer"
                      onClick={() => setSelected(log)}
                    >
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(log.timestamp), "dd MMM yyyy", { locale: fr })}
                      </TableCell>
                      <TableCell className="font-medium">{log.administration}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {log.coursiers?.name ?? "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={log.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(log);
                          }}
                        >
                          Détails
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <LogDetailModal
        log={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onChanged={refresh}
      />
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof FileCheck;
  label: string;
  value: number | undefined;
  tone: "primary" | "success" | "gold" | "destructive";
}) {
  const toneClasses: Record<typeof tone, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    gold: "bg-accent-gold/15 text-accent-gold",
    destructive: "bg-destructive/10 text-destructive",
  };
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-center gap-4 p-5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            {label}
          </div>
          {value === undefined ? (
            <Skeleton className="mt-1 h-7 w-16" />
          ) : (
            <div className="mt-0.5 text-2xl font-bold tabular-nums">
              {value.toLocaleString("fr-FR")}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ coursiersCount }: { coursiersCount: number }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <ClipboardList className="h-6 w-6 text-muted-foreground" />
      </div>
      <div>
        <h3 className="font-semibold">Aucun log pour le moment</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {coursiersCount === 0
            ? "Commencez par ajouter vos coursiers."
            : "Vos coursiers n'ont pas encore enregistré de démarche."}
        </p>
      </div>
      <Button asChild className="gap-2">
        <Link to="/coursiers">
          <Users className="h-4 w-4" />
          {coursiersCount === 0 ? "Ajouter un coursier" : "Gérer les coursiers"}
        </Link>
      </Button>
    </div>
  );
}
