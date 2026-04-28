import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Share2, Copy, FileBarChart } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { exportReportPDF, type ReportLog } from "@/lib/report-pdf";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/rapports")({
  component: RapportsPage,
});

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

function RapportsPage() {
  const { cabinet } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [logs, setLogs] = useState<ReportLog[] | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!cabinet) return;
    let cancelled = false;
    setLogs(null);
    setShareUrl(null);
    (async () => {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 1);
      const { data } = await supabase
        .from("logs")
        .select("timestamp, administration, status, cev_hash, coursiers(name)")
        .eq("cabinet_id", cabinet.id)
        .gte("timestamp", start.toISOString())
        .lt("timestamp", end.toISOString())
        .order("timestamp", { ascending: false });
      if (!cancelled) setLogs((data as unknown as ReportLog[]) ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [cabinet, year, month]);

  const summary = useMemo(() => {
    if (!logs) return null;
    const certified = logs.filter((l) => l.status === "certifie").length;
    const litiges = logs.filter((l) => l.status === "litige").length;
    const adminMap: Record<string, number> = {};
    const coursierMap: Record<string, number> = {};
    logs.forEach((l) => {
      adminMap[l.administration] = (adminMap[l.administration] ?? 0) + 1;
      const cn = l.coursiers?.name;
      if (cn) coursierMap[cn] = (coursierMap[cn] ?? 0) + 1;
    });
    const top = (m: Record<string, number>) =>
      Object.entries(m)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    return {
      total: logs.length,
      certified,
      litiges,
      topAdministrations: top(adminMap),
      topCoursiers: top(coursierMap),
    };
  }, [logs]);

  const monthLabel = format(new Date(year, month, 1), "MMMM yyyy", { locale: fr });

  const onExport = () => {
    if (!cabinet || !logs || !summary) return;
    exportReportPDF({
      cabinetName: cabinet.name,
      month,
      year,
      logs,
      certified: summary.certified,
      litiges: summary.litiges,
      topAdministrations: summary.topAdministrations,
      topCoursiers: summary.topCoursiers,
    });
    toast.success("PDF exporté");
  };

  const onShare = async () => {
    if (!cabinet) return;
    setGenerating(true);
    const { data, error } = await supabase
      .from("report_share_tokens")
      .insert({ cabinet_id: cabinet.id, month: month + 1, year })
      .select("token")
      .single();
    setGenerating(false);
    if (error || !data) {
      toast.error("Erreur", { description: error?.message });
      return;
    }
    const url = `${window.location.origin}/rapport/public/${data.token}`;
    setShareUrl(url);
    toast.success("Lien partageable créé");
  };

  const copyUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    toast.success("Lien copié");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Rapport mensuel</h1>
        <p className="text-sm text-muted-foreground">
          Synthèse des démarches certifiées pour la période sélectionnée
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {format(new Date(2000, m, 1), "MMMM", { locale: fr })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map(
                  (y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="gap-2"
              onClick={onShare}
              disabled={generating || !logs?.length}
            >
              <Share2 className="h-4 w-4" /> Lien partageable
            </Button>
            <Button className="gap-2" onClick={onExport} disabled={!logs?.length}>
              <Download className="h-4 w-4" /> Exporter PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {shareUrl && (
        <Card className="border-accent-gold/40 bg-accent-gold/5">
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
            <div className="flex-1 text-sm">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">
                Lien public partageable
              </div>
              <code className="break-all text-xs">{shareUrl}</code>
            </div>
            <Button size="sm" variant="outline" onClick={copyUrl} className="gap-2">
              <Copy className="h-4 w-4" /> Copier
            </Button>
          </CardContent>
        </Card>
      )}

      {logs === null || summary === null ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <FileBarChart className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-semibold">Aucune démarche pour {monthLabel}</h3>
            <p className="text-sm text-muted-foreground">
              Sélectionnez un autre mois.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatBox label="Total démarches" value={summary.total} />
            <StatBox label="Certifiés" value={summary.certified} tone="success" />
            <StatBox label="Litiges" value={summary.litiges} tone="destructive" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <RankingCard title="Top administrations" items={summary.topAdministrations} />
            <RankingCard title="Top coursiers" items={summary.topCoursiers} />
          </div>
        </>
      )}
    </div>
  );
}

function StatBox({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: number;
  tone?: "primary" | "success" | "destructive";
}) {
  const cls = {
    primary: "text-primary",
    success: "text-success",
    destructive: "text-destructive",
  }[tone];
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className={`mt-1 text-3xl font-bold tabular-nums ${cls}`}>
          {value.toLocaleString("fr-FR")}
        </div>
      </CardContent>
    </Card>
  );
}

function RankingCard({
  title,
  items,
}: {
  title: string;
  items: Array<{ name: string; count: number }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune donnée</p>
        ) : (
          items.map((item, i) => {
            const max = items[0].count;
            const pct = (item.count / max) * 100;
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate font-medium">
                    <span className="mr-2 text-muted-foreground">#{i + 1}</span>
                    {item.name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">{item.count}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-[oklch(0.5_0.12_260)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
