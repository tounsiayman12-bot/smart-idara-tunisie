import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";

type Status = "certifie" | "en_attente" | "litige";

const config: Record<Status, { label: string; className: string; Icon: typeof CheckCircle2 }> = {
  certifie: {
    label: "Certifié",
    className: "bg-success/15 text-success border-success/30 hover:bg-success/20",
    Icon: CheckCircle2,
  },
  en_attente: {
    label: "En attente",
    className: "bg-warning/15 text-warning-foreground border-warning/40 hover:bg-warning/20",
    Icon: Clock,
  },
  litige: {
    label: "Litige",
    className: "bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20",
    Icon: AlertTriangle,
  },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, className, Icon } = config[status];
  return (
    <Badge variant="outline" className={`gap-1 font-medium ${className}`}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}
