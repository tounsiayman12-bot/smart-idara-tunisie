import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Users, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/coursiers")({
  component: CoursiersPage,
});

interface Coursier {
  id: string;
  name: string;
  phone: string | null;
  active: boolean;
  log_count?: number;
}

function CoursiersPage() {
  const { cabinet } = useAuth();
  const [coursiers, setCoursiers] = useState<Coursier[] | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!cabinet) return;
    let cancelled = false;
    setCoursiers(null);
    (async () => {
      const { data: cs } = await supabase
        .from("coursiers")
        .select("id, name, phone, active")
        .eq("cabinet_id", cabinet.id)
        .order("created_at", { ascending: false });

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: logs } = await supabase
        .from("logs")
        .select("coursier_id")
        .eq("cabinet_id", cabinet.id)
        .gte("timestamp", startOfMonth.toISOString());

      const counts: Record<string, number> = {};
      logs?.forEach((l) => {
        if (l.coursier_id) counts[l.coursier_id] = (counts[l.coursier_id] ?? 0) + 1;
      });
      if (!cancelled) {
        setCoursiers(
          (cs ?? []).map((c) => ({ ...c, log_count: counts[c.id] ?? 0 })),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cabinet, refreshKey]);

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!cabinet) return;
    setSubmitting(true);
    const { error } = await supabase
      .from("coursiers")
      .insert({ cabinet_id: cabinet.id, name, phone: phone || null });
    setSubmitting(false);
    if (error) {
      toast.error("Erreur", { description: error.message });
      return;
    }
    toast.success("Coursier ajouté");
    setName("");
    setPhone("");
    setOpen(false);
    setRefreshKey((k) => k + 1);
  };

  const toggleActive = async (c: Coursier) => {
    await supabase.from("coursiers").update({ active: !c.active }).eq("id", c.id);
    setCoursiers(
      (prev) => prev?.map((x) => (x.id === c.id ? { ...x, active: !c.active } : x)) ?? null,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Coursiers</h1>
          <p className="text-sm text-muted-foreground">
            Gérez les coursiers qui effectuent vos démarches administratives
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Ajouter un coursier
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={onAdd}>
              <DialogHeader>
                <DialogTitle>Nouveau coursier</DialogTitle>
                <DialogDescription>
                  Ajoutez un coursier à votre cabinet pour qu'il puisse enregistrer
                  des démarches.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="c-name">Nom complet</Label>
                  <Input
                    id="c-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mohamed Trabelsi"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="c-phone">Téléphone</Label>
                  <Input
                    id="c-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+216 22 345 678"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Annuler
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Ajout..." : "Ajouter"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {coursiers === null ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : coursiers.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Users className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold">Aucun coursier</h3>
                <p className="text-sm text-muted-foreground">
                  Ajoutez votre premier coursier pour démarrer.
                </p>
              </div>
              <Button onClick={() => setOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" /> Ajouter un coursier
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Téléphone</TableHead>
                    <TableHead>Logs ce mois</TableHead>
                    <TableHead className="text-right">Actif</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coursiers.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.phone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {c.phone}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums">{c.log_count}</TableCell>
                      <TableCell className="text-right">
                        <Switch
                          checked={c.active}
                          onCheckedChange={() => toggleActive(c)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
