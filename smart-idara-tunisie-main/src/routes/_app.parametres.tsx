import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/parametres")({
  component: ParametresPage,
});

function ParametresPage() {
  const { profile, cabinet, user, refresh } = useAuth();
  const [cabinetName, setCabinetName] = useState(cabinet?.name ?? "");
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!cabinet || !profile) return;
    setSavingProfile(true);
    const [a, b] = await Promise.all([
      supabase.from("cabinets").update({ name: cabinetName }).eq("id", cabinet.id),
      supabase.from("profiles").update({ full_name: fullName }).eq("id", profile.id),
    ]);
    setSavingProfile(false);
    if (a.error || b.error) {
      toast.error("Erreur", { description: a.error?.message ?? b.error?.message });
      return;
    }
    toast.success("Profil mis à jour");
    refresh();
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return;
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);
    if (error) {
      toast.error("Erreur", { description: error.message });
      return;
    }
    toast.success("Mot de passe mis à jour");
    setNewPassword("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Paramètres</h1>
        <p className="text-sm text-muted-foreground">
          Gérez votre cabinet et votre profil utilisateur
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cabinet</CardTitle>
          <CardDescription>
            Informations administratives de votre cabinet comptable
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cabinet-name">Nom du cabinet</Label>
              <Input
                id="cabinet-name"
                value={cabinetName}
                onChange={(e) => setCabinetName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Email du cabinet</Label>
              <Input value={cabinet?.email ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>Plan actuel</Label>
              <div>
                <Badge className="bg-accent-gold text-accent-gold-foreground capitalize">
                  {cabinet?.plan ?? "starter"}
                </Badge>
              </div>
            </div>
            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="full-name">Votre nom complet</Label>
              <Input
                id="full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sécurité</CardTitle>
          <CardDescription>
            Modifier votre mot de passe ({user?.email})
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-pw">Nouveau mot de passe</Label>
              <Input
                id="new-pw"
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 caractères"
              />
            </div>
            <Button type="submit" disabled={savingPassword || newPassword.length < 8}>
              {savingPassword ? "Mise à jour..." : "Changer le mot de passe"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
