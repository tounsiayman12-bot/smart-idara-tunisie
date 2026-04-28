import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoWithText } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
});

function SignupPage() {
  const [cabinetName, setCabinetName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const redirectUrl = `${window.location.origin}/dashboard`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName, cabinet_name: cabinetName },
      },
    });
    setSubmitting(false);
    if (error) {
      toast.error("Échec d'inscription", { description: error.message });
      return;
    }
    toast.success("Cabinet créé avec succès !");
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <Link to="/" className="inline-block">
            <LogoWithText />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Créer votre cabinet</h1>
            <p className="text-sm text-muted-foreground">
              Démarrez avec le plan Starter — gratuit
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cabinet">Nom du cabinet</Label>
              <Input
                id="cabinet"
                required
                value={cabinetName}
                onChange={(e) => setCabinetName(e.target.value)}
                placeholder="Cabinet Ben Salem"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName">Votre nom complet</Label>
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Mohamed Ben Salem"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email professionnel</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@cabinet.tn"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 caractères"
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Création..." : "Créer mon cabinet"}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Déjà un compte ?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
      <div className="hidden bg-gradient-to-br from-primary to-[oklch(0.28_0.07_260)] lg:flex lg:items-center lg:justify-center lg:p-10">
        <div className="max-w-md text-primary-foreground">
          <h2 className="text-3xl font-bold">Rejoignez les cabinets qui certifient leurs démarches.</h2>
          <p className="mt-4 text-primary-foreground/80">
            Configuration en moins de 2 minutes. Aucune carte bancaire requise.
          </p>
        </div>
      </div>
    </div>
  );
}
