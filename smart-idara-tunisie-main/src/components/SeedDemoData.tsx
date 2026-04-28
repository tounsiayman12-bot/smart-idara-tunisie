import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2 } from "lucide-react";

const DEMO_ADMINS = [
  "Recette des Finances",
  "CNSS",
  "Direction des Impôts",
  "Municipalité de Tunis",
  "RNE",
  "Douane Tunisienne",
];

const DEMO_COURSIERS = [
  { name: "Slim Trabelsi", phone: "+216 22 345 678" },
  { name: "Amine Khelifi", phone: "+216 55 123 456" },
  { name: "Yassine Gharbi", phone: "+216 98 765 432" },
];

const STATUSES: Array<"certifie" | "en_attente" | "litige"> = [
  "certifie",
  "certifie",
  "certifie",
  "certifie",
  "en_attente",
  "litige",
];

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function hash16() {
  return Array.from({ length: 16 }, () =>
    Math.floor(Math.random() * 16).toString(16),
  ).join("");
}

/**
 * Shows a one-time CTA when the cabinet has no data yet, allowing
 * the user to populate demo coursiers + logs.
 */
export function SeedDemoData({ onSeeded }: { onSeeded: () => void }) {
  const { cabinet } = useAuth();
  const [needsSeed, setNeedsSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!cabinet) return;
    (async () => {
      const [{ count: cCount }, { count: lCount }] = await Promise.all([
        supabase.from("coursiers").select("id", { count: "exact", head: true }).eq("cabinet_id", cabinet.id),
        supabase.from("logs").select("id", { count: "exact", head: true }).eq("cabinet_id", cabinet.id),
      ]);
      if ((cCount ?? 0) === 0 && (lCount ?? 0) === 0) setNeedsSeed(true);
    })();
  }, [cabinet]);

  const seed = async () => {
    if (!cabinet) return;
    setSeeding(true);
    try {
      const { data: coursiers, error: cErr } = await supabase
        .from("coursiers")
        .insert(DEMO_COURSIERS.map((c) => ({ ...c, cabinet_id: cabinet.id })))
        .select();
      if (cErr) throw cErr;

      const now = Date.now();
      const logs = Array.from({ length: 18 }, (_, i) => {
        const status = rand(STATUSES);
        const daysAgo = Math.floor(Math.random() * 28);
        return {
          cabinet_id: cabinet.id,
          coursier_id: rand(coursiers!).id,
          administration: rand(DEMO_ADMINS),
          timestamp: new Date(now - daysAgo * 86400000 - i * 3600000).toISOString(),
          gps_lat: 36.8 + Math.random() * 0.1,
          gps_lng: 10.1 + Math.random() * 0.2,
          status,
          cev_hash: status === "certifie" ? hash16() : null,
          pdf_url: status === "certifie" ? "#" : null,
        };
      });
      const { error: lErr } = await supabase.from("logs").insert(logs);
      if (lErr) throw lErr;
      setNeedsSeed(false);
      onSeeded();
    } finally {
      setSeeding(false);
    }
  };

  if (!needsSeed) return null;
  return (
    <Card className="border-dashed border-accent-gold/40 bg-accent-gold/5">
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:text-left">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-gold/20 text-accent-gold">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold">Démarrez avec des données de démonstration</h3>
          <p className="text-sm text-muted-foreground">
            Ajoutez 3 coursiers et 18 logs réalistes pour explorer Smart Idara.
          </p>
        </div>
        <Button onClick={seed} disabled={seeding} className="gap-2">
          {seeding && <Loader2 className="h-4 w-4 animate-spin" />}
          Initialiser
        </Button>
      </CardContent>
    </Card>
  );
}
