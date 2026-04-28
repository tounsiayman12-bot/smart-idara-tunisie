import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { LogoWithText } from "@/components/Logo";
import { Shield, MapPin, FileCheck, Clock, ArrowRight, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <LogoWithText />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link to="/login">Se connecter</Link>
            </Button>
            <Button asChild className="bg-primary">
              <Link to="/signup">Créer un compte</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-[0.04]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, var(--primary) 0%, transparent 40%), radial-gradient(circle at 80% 60%, var(--accent-gold) 0%, transparent 40%)",
          }}
        />
        <div className="container mx-auto px-4 py-20 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent-gold/30 bg-accent-gold/10 px-4 py-1.5 text-xs font-medium text-foreground">
              <Shield className="h-3.5 w-3.5 text-accent-gold" />
              LegalTech tunisien · Certification ANCE
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              La preuve juridique de vos{" "}
              <span className="bg-gradient-to-r from-primary to-[oklch(0.5_0.12_260)] bg-clip-text text-transparent">
                démarches administratives
              </span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Smart Idara horodate, géolocalise et certifie chaque dépôt de dossier de vos
              coursiers auprès des administrations tunisiennes. Plus jamais de pénalité injuste.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="gap-2">
                <Link to="/signup">
                  Démarrer gratuitement <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/login">Accéder au dashboard</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-secondary/40">
        <div className="container mx-auto grid gap-6 px-4 py-16 md:grid-cols-3">
          {[
            {
              icon: MapPin,
              title: "Géolocalisation horodatée",
              desc: "Chaque dépôt est marqué GPS + timestamp signé, opposable juridiquement.",
            },
            {
              icon: FileCheck,
              title: "Certification ANCE",
              desc: "Logs scellés via Certificat Électronique de Validation reconnu par l'État.",
            },
            {
              icon: Clock,
              title: "Pénalités évitées",
              desc: "Prouvez à l'administration que le dossier a bien été déposé dans les délais.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-16">
        <div className="rounded-2xl border bg-gradient-to-br from-primary to-[oklch(0.28_0.07_260)] p-10 text-primary-foreground shadow-[var(--shadow-elegant)]">
          <div className="grid gap-6 md:grid-cols-[2fr_1fr] md:items-center">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">
                Prêt à sécuriser vos dossiers clients ?
              </h2>
              <ul className="mt-4 space-y-2 text-sm text-primary-foreground/90">
                {[
                  "Logs certifiés en temps réel",
                  "Rapports mensuels partageables",
                  "Conforme à la législation tunisienne",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-accent-gold" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end">
              <Button asChild size="lg" className="bg-accent-gold text-accent-gold-foreground hover:bg-accent-gold/90">
                <Link to="/signup">Créer mon cabinet</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Smart Idara — Tunisie
      </footer>
    </div>
  );
}
