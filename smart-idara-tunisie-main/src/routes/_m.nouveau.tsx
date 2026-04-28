import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMobileCtx } from "./_m";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Check, X, AlertTriangle, Camera, ChevronLeft, Loader2, Building2 } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type LogStatus = Database["public"]["Enums"]["log_status"];

export const Route = createFileRoute("/_m/nouveau")({
  validateSearch: (s: Record<string, unknown>) => ({
    admin: typeof s.admin === "string" ? s.admin : undefined,
  }),
  component: NewLogFlow,
});

interface Administration {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

type Outcome = {
  key: "depot_accepte" | "reseau_panne" | "piece_manquante" | "guichet_ferme";
  label: string;
  status: LogStatus;
  failure: boolean;
  icon: typeof Check;
  tone: "success" | "warning" | "destructive";
};

const OUTCOMES: Outcome[] = [
  {
    key: "depot_accepte",
    label: "Dépôt accepté",
    status: "certifie",
    failure: false,
    icon: Check,
    tone: "success",
  },
  {
    key: "reseau_panne",
    label: "Réseau en panne",
    status: "en_attente",
    failure: true,
    icon: AlertTriangle,
    tone: "warning",
  },
  {
    key: "piece_manquante",
    label: "Pièce manquante demandée",
    status: "litige",
    failure: true,
    icon: AlertTriangle,
    tone: "warning",
  },
  {
    key: "guichet_ferme",
    label: "Guichet fermé",
    status: "litige",
    failure: true,
    icon: X,
    tone: "destructive",
  },
];

function NewLogFlow() {
  const { coursier, cabinetId } = useMobileCtx();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [step, setStep] = useState(1);
  const [admins, setAdmins] = useState<Administration[] | null>(null);
  const [adminId, setAdminId] = useState<string | undefined>(search.admin);
  const [coords, setCoords] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [coordsErr, setCoordsErr] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [ticketName, setTicketName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const target = useMemo(() => admins?.find((a) => a.id === adminId) ?? null, [admins, adminId]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("administrations")
        .select("id, name, address, city, latitude, longitude")
        .order("name");
      setAdmins(data ?? []);
    })();
  }, []);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setCoordsErr("Géolocalisation non disponible.");
      return;
    }
    const id = navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          acc: pos.coords.accuracy,
        }),
      () => setCoordsErr("Position refusée. Activez la localisation."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return () => {
      void id;
    };
  }, []);

  const submit = async () => {
    if (!target || !outcome) return;
    setSubmitting(true);
    const cev = `CEV-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;
    const fallbackLat = target.latitude;
    const fallbackLng = target.longitude;
    const { error } = await supabase.from("logs").insert({
      cabinet_id: cabinetId,
      coursier_id: coursier.id,
      administration: target.name,
      status: outcome.status,
      gps_lat: coords?.lat ?? fallbackLat,
      gps_lng: coords?.lng ?? fallbackLng,
      cev_hash: cev,
      note: note.trim() ? note.trim() : null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Erreur", { description: error.message });
      return;
    }
    toast.success("Log enregistré", {
      description: outcome.failure ? "Litige signalé au cabinet" : "Certification ANCE en cours",
    });
    localStorage.removeItem(`smart_idara_target_admin_${coursier.id}`);
    navigate({ to: "/m/accueil" });
  };

  return (
    <div className="px-4 pt-4">
      {/* Step indicator */}
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => (step > 1 ? setStep((s) => s - 1) : navigate({ to: "/m/accueil" }))}
          className="flex h-9 w-9 items-center justify-center rounded-full border bg-card"
          aria-label="Retour"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex flex-1 items-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                n <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>
        <span className="text-xs font-semibold text-muted-foreground">{step}/3</span>
      </div>

      {step === 1 && (
        <Step1
          admins={admins}
          adminId={adminId}
          setAdminId={setAdminId}
          coords={coords}
          coordsErr={coordsErr}
          target={target}
          onConfirm={() => setStep(2)}
        />
      )}

      {step === 2 && (
        <Step2
          target={target}
          outcome={outcome}
          setOutcome={(o) => {
            setOutcome(o);
            if (!o.failure) {
              // Skip to submit directly for success
              setStep(3);
            } else {
              setStep(3);
            }
          }}
        />
      )}

      {step === 3 && outcome && (
        <Step3
          outcome={outcome}
          note={note}
          setNote={setNote}
          ticketName={ticketName}
          setTicketName={setTicketName}
          submitting={submitting}
          onSubmit={submit}
        />
      )}
    </div>
  );
}

function Step1({
  admins,
  adminId,
  setAdminId,
  coords,
  coordsErr,
  target,
  onConfirm,
}: {
  admins: Administration[] | null;
  adminId: string | undefined;
  setAdminId: (id: string) => void;
  coords: { lat: number; lng: number; acc: number } | null;
  coordsErr: string | null;
  target: Administration | null;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Confirmez votre position</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Étape 1 — Localisation détectée automatiquement
        </p>
      </div>

      {/* Mini map */}
      <div className="overflow-hidden rounded-2xl border bg-card">
        <div className="relative h-44 bg-[linear-gradient(135deg,oklch(0.92_0.03_220),oklch(0.88_0.04_240))]">
          <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,oklch(0_0_0/0.08)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0_0_0/0.08)_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="relative">
              <div className="absolute -inset-6 animate-ping rounded-full bg-primary/30" />
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                <MapPin className="h-5 w-5" />
              </div>
            </div>
          </div>
          {coords && (
            <div className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-1 text-[10px] font-mono text-white">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)} · ±{Math.round(coords.acc)}m
            </div>
          )}
        </div>
        {coordsErr && (
          <div className="border-t bg-[color:var(--warning)]/10 px-4 py-2 text-xs text-[color:var(--warning-foreground)]">
            {coordsErr} La position de l'administration sera utilisée.
          </div>
        )}
      </div>

      <div>
        <label className="text-sm font-semibold">Administration visitée</label>
        <div className="mt-2 max-h-[35vh] space-y-2 overflow-y-auto">
          {admins === null ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
            ))
          ) : (
            admins.map((a) => {
              const sel = a.id === adminId;
              return (
                <button
                  key={a.id}
                  onClick={() => setAdminId(a.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border-2 px-3 py-3 text-left transition-colors ${
                    sel
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background active:bg-accent"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      sel ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{a.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {a.city ?? "—"}
                    </div>
                  </div>
                  {sel && <Check className="h-5 w-5 text-primary" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      <Button
        disabled={!target}
        onClick={onConfirm}
        className="h-14 w-full rounded-xl text-base font-bold"
      >
        Confirmer la position
      </Button>
    </div>
  );
}

function Step2({
  target,
  outcome,
  setOutcome,
}: {
  target: Administration | null;
  outcome: Outcome | null;
  setOutcome: (o: Outcome) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Résultat de la démarche</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Étape 2 — {target?.name ?? "Administration"}
        </p>
      </div>
      <div className="space-y-3">
        {OUTCOMES.map((o) => {
          const sel = outcome?.key === o.key;
          const toneColor =
            o.tone === "success"
              ? "var(--success)"
              : o.tone === "warning"
                ? "var(--warning)"
                : "var(--destructive)";
          return (
            <button
              key={o.key}
              onClick={() => setOutcome(o)}
              className={`flex min-h-[64px] w-full items-center gap-4 rounded-xl border-2 px-4 py-3 text-left transition-all active:scale-[0.99] ${
                sel ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card"
              }`}
            >
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: `color-mix(in oklab, ${toneColor} 15%, transparent)`,
                  color: `${toneColor}`,
                }}
              >
                <o.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base font-bold">{o.label}</div>
                <div className="text-xs text-muted-foreground">
                  {o.failure ? "Échec — détails à fournir" : "Démarche réussie"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Step3({
  outcome,
  note,
  setNote,
  ticketName,
  setTicketName,
  submitting,
  onSubmit,
}: {
  outcome: Outcome;
  note: string;
  setNote: (v: string) => void;
  ticketName: string | null;
  setTicketName: (v: string | null) => void;
  submitting: boolean;
  onSubmit: () => void;
}) {
  const isFailure = outcome.failure;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">
          {isFailure ? "Détails de l'incident" : "Confirmation"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Étape 3 —{" "}
          <span className="font-semibold text-foreground">{outcome.label}</span>
        </p>
      </div>

      {isFailure && (
        <div className="space-y-2">
          <label className="text-sm font-semibold">Ticket d'attente</label>
          <p className="text-xs text-muted-foreground">
            Photographiez le ticket pour preuve de passage.
          </p>
          <label
            htmlFor="ticket"
            className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition-colors ${
              ticketName
                ? "border-[color:var(--success)] bg-[color:var(--success)]/5"
                : "border-border bg-muted/30 active:bg-muted/50"
            }`}
          >
            {ticketName ? (
              <>
                <Check className="h-7 w-7 text-[color:var(--success)]" />
                <span className="text-sm font-semibold">{ticketName}</span>
                <span className="text-[11px] text-muted-foreground">Toucher pour changer</span>
              </>
            ) : (
              <>
                <Camera className="h-7 w-7 text-muted-foreground" />
                <span className="text-sm font-semibold">Prendre une photo</span>
                <span className="text-[11px] text-muted-foreground">
                  ou choisir un fichier
                </span>
              </>
            )}
          </label>
          <input
            id="ticket"
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => setTicketName(e.target.files?.[0]?.name ?? null)}
          />
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="note" className="text-sm font-semibold">
          Note {isFailure ? "(recommandé)" : "(optionnel)"}
        </label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            isFailure
              ? "Ex: Pièce manquante — extrait de naissance demandé"
              : "Ex: Reçu n°4523 délivré"
          }
          rows={4}
          className="resize-none rounded-xl text-base"
        />
      </div>

      <Button
        onClick={onSubmit}
        disabled={submitting}
        className="h-14 w-full rounded-xl text-base font-bold"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enregistrement…
          </>
        ) : (
          "Enregistrer le log"
        )}
      </Button>
    </div>
  );
}
