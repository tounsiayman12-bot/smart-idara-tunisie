import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Search, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export const Route = createFileRoute("/_app/logs")({
  component: LogsPage,
});

function LogsPage() {
  const { cabinet } = useAuth();
  const [logs, setLogs] = useState<LogDetail[] | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [adminFilter, setAdminFilter] = useState<string>("all");
  const [selected, setSelected] = useState<LogDetail | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!cabinet) return;
    let cancelled = false;
    setLogs(null);
    (async () => {
      const { data } = await supabase
        .from("logs")
        .select(
          "id, administration, timestamp, gps_lat, gps_lng, status, cev_hash, pdf_url, coursiers(name)",
        )
        .eq("cabinet_id", cabinet.id)
        .order("timestamp", { ascending: false });
      if (!cancelled) setLogs((data as unknown as LogDetail[]) ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [cabinet, refreshKey]);

  const administrations = useMemo(() => {
    if (!logs) return [];
    return Array.from(new Set(logs.map((l) => l.administration))).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    if (!logs) return null;
    return logs.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (adminFilter !== "all" && l.administration !== adminFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          l.administration.toLowerCase().includes(q) ||
          (l.coursiers?.name?.toLowerCase().includes(q) ?? false) ||
          (l.cev_hash?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [logs, search, statusFilter, adminFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Logs administratifs</h1>
        <p className="text-sm text-muted-foreground">
          Historique complet des démarches enregistrées par vos coursiers
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filtres</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher…"
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="certifie">Certifié</SelectItem>
              <SelectItem value="en_attente">En attente</SelectItem>
              <SelectItem value="litige">Litige</SelectItem>
            </SelectContent>
          </Select>
          <Select value={adminFilter} onValueChange={setAdminFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Administration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les administrations</SelectItem>
              {administrations.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {filtered === null ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <FileText className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-semibold">Aucun log trouvé</h3>
              <p className="text-sm text-muted-foreground">
                Essayez de modifier vos filtres.
              </p>
            </div>
          ) : (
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
                  {filtered.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer"
                      onClick={() => setSelected(log)}
                    >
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
          )}
        </CardContent>
      </Card>

      <LogDetailModal
        log={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onChanged={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
