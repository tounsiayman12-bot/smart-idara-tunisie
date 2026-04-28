import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth-context";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page introuvable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Smart Idara — Certification des démarches administratives" },
      {
        name: "description",
        content:
          "Smart Idara aide les cabinets comptables tunisiens à certifier les démarches administratives de leurs coursiers grâce à des logs horodatés et signés.",
      },
      { name: "author", content: "Smart Idara" },
      { property: "og:title", content: "Smart Idara — Certification des démarches administratives" },
      {
        property: "og:description",
        content: "Plateforme de certification des démarches administratives en Tunisie.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:title", content: "Smart Idara — Certification des démarches administratives" },
      { name: "description", content: "Smart Idara is a B2B SaaS dashboard for Tunisian accounting firms to manage administrative logs." },
      { property: "og:description", content: "Smart Idara is a B2B SaaS dashboard for Tunisian accounting firms to manage administrative logs." },
      { name: "twitter:description", content: "Smart Idara is a B2B SaaS dashboard for Tunisian accounting firms to manage administrative logs." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/efb0a2d2-fa39-4882-9eaa-9b914c2c5e88/id-preview-940b341a--3d4ee64a-6cee-42f4-818a-f7c63d825cb9.lovable.app-1776462924250.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/efb0a2d2-fa39-4882-9eaa-9b914c2c5e88/id-preview-940b341a--3d4ee64a-6cee-42f4-818a-f7c63d825cb9.lovable.app-1776462924250.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <AuthProvider>
      <Outlet />
      <Toaster richColors position="top-right" />
    </AuthProvider>
  );
}
