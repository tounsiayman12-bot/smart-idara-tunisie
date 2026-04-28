import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  MapPin,
  Hash,
  Clock,
  Download,
  AlertTriangle,
  CheckCircle2,
  Building2,
  User,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type Status = "certifie" | "en_attente" | "litige";

export interface LogDetail {
  id: string;
  administration: string;
  timestamp: string;
  gps_lat: number | null;
  gps_lng: number | null;
  status: Status;
  cev_hash: string | null;
  pdf_url: string | null;
  coursiers: { name: string } | null;
}

interface Props {
  log: LogDetail | null;
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

const TIMELINE_STEPS = [
  { key: "arrivee", label: "Arrivée au guichet" },
  { key: "tentative", label: "Tentative de dépôt" },
  { key: "resultat", label: "Résultat" },
  { key: "certification", label: "Certification ANCE" },
];

export function LogDetailModal({ log, open, onClose, onChanged }: Props) {
  const [showLitige, setShowLitige] = useState(false);
  const [desc, setDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowLitige(false);
      setDesc("");
    }
  }, [open]);

  if (!log) return null;

  const completedSteps =
    log.status === "certifie" ? 4 : log.status === "litige" ? 3 : 2;

  const submitLitige = async () => {
    if (!desc.trim()) return;
    setSubmitting(true);
    const { error: insErr } = await supabase
      .from("litiges")
      .insert({ log_id: log.id, description: desc.trim() });
    if (insErr) {
      toast.error("Erreur", { description: insErr.message });
      setSubmitting(false);
      return;
    }
    await supabase.from("logs").update({ status: "litige" }).eq("id", log.id);
    toast.success("Litige déclaré");
    setSubmitting(false);
    onChanged?.();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                {log.administration}
              </DialogTitle>
              <DialogDescription>
                Détail de la démarche administrative
              </DialogDescription>
            </div>
            <StatusBadge status={log.status} />
          </div>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <InfoRow icon={Clock} label="Horodatage">
            {format(new Date(log.timestamp), "PPP 'à' HH:mm:ss", { locale: fr })}
          </InfoRow>
          <InfoRow icon={User} label="Coursier">
            {log.coursiers?.name ?? "—"}
          </InfoRow>
          <InfoRow icon={MapPin} label="Localisation GPS">
            {log.gps_lat && log.gps_lng
              ? `${log.gps_lat.toFixed(5)}, ${log.gps_lng.toFixed(5)}`
              : "—"}
          </InfoRow>
          <InfoRow icon={Hash} label="Hash CEV">
            {log.cev_hash ? (
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                {log.cev_hash.slice(0, 12)}…
              </code>
            ) : (
              "—"
            )}
          </InfoRow>
        </div>

        {log.gps_lat && log.gps_lng && (
          <div className="overflow-hidden rounded-lg border">
            <div
              className="h-32 w-full bg-cover bg-center"
              style={{
                backgroundImage: `linear-gradient(135deg, oklch(0.92 0.04 240 / 0.6), oklch(0.85 0.06 90 / 0.4)), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 100'><rect width='200' height='100' fill='%23e8eef5'/><path d='M0 60 L40 50 L80 65 L120 45 L160 55 L200 50' stroke='%231B3A6B' stroke-width='1' fill='none' opacity='0.3'/><circle cx='100' cy='50' r='6' fill='%23C9A84C'/></svg>")`,
              }}
            />
          </div>
        )}

        <div>
          <h4 className="mb-3 text-sm font-semibold">Chronologie</h4>
          <ol className="space-y-3">
            {TIMELINE_STEPS.map((step, i) => {
              const done = i < completedSteps;
              const current = i === completedSteps - 1;
              const isLitigeStep = log.status === "litige" && i === 2;
              return (
                <li key={step.key} className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      isLitigeStep
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : done
                        ? "border-success bg-success/10 text-success"
                        : "border-muted-foreground/30 bg-muted text-muted-foreground"
                    }`}
                  >
                    {isLitigeStep ? (
                      <AlertTriangle className="h-3 w-3" />
                    ) : done ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <span className="text-[10px]">{i + 1}</span>
                    )}
                  </div>
                  <div className="flex-1 pt-0.5">
                    <div
                      className={`text-sm font-medium ${
                        done ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {step.label}
                    </div>
                    {current && (
                      <div className="text-xs text-muted-foreground">
                        {log.status === "certifie"
                          ? "Validation finale par ANCE"
                          : log.status === "litige"
                          ? "Refus de l'administration — litige déclaré"
                          : "En cours de traitement"}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {showLitige && (
          <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <Label htmlFor="litige-desc" className="text-destructive">
              Décrire le litige
            </Label>
            <Textarea
              id="litige-desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ex : guichet fermé sans préavis, refus injustifié…"
              rows={3}
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {!showLitige && log.status !== "litige" && (
            <Button
              variant="outline"
              className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
              onClick={() => setShowLitige(true)}
            >
              <AlertTriangle className="h-4 w-4" />
              Signaler un litige
            </Button>
          )}
          {showLitige && (
            <Button
              onClick={submitLitige}
              disabled={!desc.trim() || submitting}
              variant="destructive"
            >
              Confirmer le litige
            </Button>
          )}
          {log.pdf_url && log.status === "certifie" && (
            <Button asChild className="gap-2">
              <a href={log.pdf_url} target="_blank" rel="noreferrer">
                <Download className="h-4 w-4" />
                Télécharger PDF certifié
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Clock;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border bg-card/50 p-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="truncate text-sm font-medium">{children}</div>
      </div>
    </div>
  );
}
