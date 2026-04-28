
# Smart Idara — Dashboard Cabinet (MVP Web)

A French-language B2B SaaS dashboard where Tunisian accounting firms (cabinets) can monitor certified administrative procedures performed by their couriers ("coursiers") at government offices.

## Branding
- **Logo**: clean version (`669920934_1691630875302913_...png`) in header/sidebar/login
- **Colors**: Navy `#1B3A6B` (primary), Gold `#C9A84C` (accent), white surfaces, light gray backgrounds
- **Typography**: Inter / system sans-serif, professional LegalTech feel
- **Tone**: institutional, trustworthy, French copy throughout

## Authentication
- Lovable Cloud, email + password
- Cabinet manager signs up → a `cabinet` row is created and linked to their `auth.users` id
- A `profiles` table stores user → cabinet link + display name
- All data tables protected by RLS scoped to `cabinet_id`
- Routes: `/login`, `/signup`, `/forgot-password`, `/reset-password`
- Protected app routes under `_authenticated` layout

## Database (Lovable Cloud / Supabase)
- `profiles` — `id (=auth.users.id)`, `cabinet_id`, `full_name`
- `cabinets` — `id`, `name`, `email`, `plan` (`starter|pro|enterprise`), `created_at`
- `coursiers` — `id`, `cabinet_id`, `name`, `phone`, `active`
- `logs` — `id`, `cabinet_id`, `coursier_id`, `administration`, `timestamp`, `gps_lat`, `gps_lng`, `status` (`certifie|en_attente|litige`), `cev_hash`, `pdf_url`
- `litiges` — `id`, `log_id`, `description`, `created_at`, `resolved`
- RLS on every table: users can only access rows where `cabinet_id` matches their profile's cabinet
- Seed script to insert demo coursiers + sample logs on first login (so dashboard isn't empty)

## App shell
- Collapsible sidebar (shadcn) with: **Dashboard**, **Logs**, **Coursiers**, **Rapports**, **Paramètres**
- Top header: logo, cabinet name, user avatar dropdown (profil, déconnexion)
- Mobile responsive: sidebar becomes off-canvas drawer; tables collapse to card lists for coursier mobile use

## Screens

### 1. Dashboard (`/`)
- 4 metric cards: **Démarches ce mois**, **Logs certifiés**, **Pénalités évitées (DT)** (computed estimate), **Dossiers litiges**
- Recent logs table: Date · Administration · Coursier · Statut (badge: green Certifié / amber En attente / red Litige) · Actions (View detail)
- Loading skeletons; empty state with "Ajouter votre premier coursier" CTA

### 2. Logs (`/logs`)
- Full filterable table (search, status filter, date range, administration filter)
- Click row → opens **Log Detail Modal**:
  - Horodatage exact, GPS coords + small static map preview, administration name, CEV status badge, CEV hash truncated
  - Timeline component: Arrivée guichet → Tentative dépôt → Résultat → Certification ANCE
  - "Télécharger PDF certifié" button (uses `pdf_url`)
  - "Signaler un litige" button (creates a `litiges` row)

### 3. Coursiers (`/coursiers`)
- Table of couriers with name, phone, active toggle, # logs this month
- "Ajouter un coursier" dialog (name, phone)
- Empty state CTA

### 4. Rapports (`/rapports`)
- Month selector
- Summary cards: total logs, certifiés, litiges, top administrations, top coursiers
- "Exporter PDF" button (client-side PDF generation with jsPDF — branded report)
- "Lien partageable" — generates a public read-only token URL `/rapport/public/:token` for cabinet's clients to view (no auth, RLS bypassed via signed token row)

### 5. Paramètres (`/parametres`)
- Cabinet info (name, email, plan)
- User profile (display name, password change)

## Empty / loading / error states
- Every list has a loading skeleton, an empty state with illustration + CTA, and an error fallback
- Toasts (sonner) for actions (création coursier, déclaration litige, export PDF…)

## Out of scope (MVP web only)
- Mobile app, real geofencing, real ANCE/TunTrust integration, OCR — the dashboard works on data as if these flows already happened (PDFs and CEV hashes are stored values; status is set manually or via seed)
