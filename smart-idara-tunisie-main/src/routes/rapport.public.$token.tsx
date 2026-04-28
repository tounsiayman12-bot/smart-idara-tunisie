import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { LogoWithText } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ShieldCheck, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/rapport/public/$token")({
  component: PublicReportPage,
});

interface PublicLog {
  timestamp: string;
  administration: string;
  status: "certifie" | "en_attente" | "litige";
  cev_hash: string | null;
  coursiers: { name: string } | null;
}

function PublicReportPage() {
  const { token } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    cabinetName: string;
    month: number;
    year: number;
    logs: PublicLog[];
  } | null>(null);

  useEffect(() => {
    (async () => {
      const { data: tok, error: tErr } = await supabase
        .from("report_share_tokens")
        .select("cabinet_id, month, year, cabinets(name)")
        .eq("token", token)
        .maybeSingle();

      if (tErr || !tok) {
        setError("Lien invalide ou expiré");
        setLoading(false);
        return;
      }

      const start = new Date(tok.year, tok.month - 1, 1);
      const end = new Date(tok.year, tok.month, 1);
      const { data: logs } = await supabase
        .from("logs")
        .select("timestamp, administration, status, cev_hash, coursiers(name)")
        .eq("cabinet_id", tok.cabinet_id)
        .gte("timestamp", start.toISOString())
        .lt("timestamp", end.toISOString())
        .order("timestamp", { ascending: false });

      setData({
        cabinetName:
          (tok.cabinets as unknown as { name: string } | null)?.name ?? "Cabinet",
        month: tok.month,
        year: tok.year,
        logs: (logs as unknown as PublicLog[]) ?? [],
      });
      setLoading(false);
    })();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="mx-auto max-w-4xl space-y-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <h1 className="text-lg font-semibold">Lien invalide</h1>
            <p className="text-sm text-muted-foreground">
              {error ?? "Ce rapport n'est plus disponible."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const monthLabel = format(new Date(data.year, data.month - 1, 1), "MMMM yyyy", {
    locale: fr,
  });
  const certified = data.logs.filter((l) => l.status === "certifie").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-gradient-to-br from-primary to-[oklch(0.28_0.07_260)]">
        <div className="container mx-auto flex items-center justify-between px-4 py-6">
          <div className="text-primary-foreground">
            <LogoWithText className="text-primary-foreground [&_*]:text-primary-foreground" />
          </div>
          <div className="text-right text-primary-foreground">
            <div className="text-xs uppercase tracking-wider opacity-75">Rapport public</div>
            <div className="text-sm font-medium">{monthLabel}</div>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold">{data.cabinetName}</h1>
          <p className="text-sm text-muted-foreground">
            Démarches administratives certifiées · {monthLabel}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatBox label="Total démarches" value={data.logs.length} />
          <StatBox label="Certifiés ANCE" value={certified} tone="success" />
          <StatBox
            label="Taux de certification"
            value={
              data.logs.length
                ? `${Math.round((certified / data.logs.length) * 100)}%`
                : "—"
            }
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-success" />
              Détail des démarches
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Administration</TableHead>
                    <TableHead>Coursier</TableHead>
                    <TableHead>CEV</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.logs.map((log, i) => (
                    <TableRow key={i}>
                      <TableCell className="whitespace-nowrap text-sm">
                        {format(new Date(log.timestamp), "dd MMM yyyy HH:mm", {
                          locale: fr,
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{log.administration}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {log.coursiers?.name ?? "—"}
                      </TableCell>
                      <TableCell>
                        {log.cev_hash ? (
                          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                            {log.cev_hash.slice(0, 8)}…
                          </code>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={log.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Rapport généré par Smart Idara · LegalTech tunisien
        </p>
      </main>
    </div>
  );
}

function StatBox({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: number | string;
  tone?: "primary" | "success";
}) {
  const cls = tone === "success" ? "text-success" : "text-primary";
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className={`mt-1 text-3xl font-bold tabular-nums ${cls}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
