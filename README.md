# CIRQUVO v1.3.0 — 99% Deployment-Ready Handoff

**Value, before waste.**  
**A company from ALLMORROW.**

CIRQUVO is a software-first resource intelligence and exchange network for rescuing perishable surplus, exchanging reusable materials, coordinating movement, tracing outcomes and measuring recovered value.

This package is the deployment-ready application scaffold. Provider secrets are intentionally excluded. Once the production credentials are added to `apps/web/.env.local` or your hosting provider's environment settings, the application is wired to use the real services.

## Included product surfaces

- Public premium CIRQUVO website and marketplace
- Email/password sign up, sign in, email confirmation, password reset and Google OAuth via Supabase
- Organization onboarding, roles, member invitations and verification
- CIRQUVO Rescue and CIRQUVO Exchange listing creation
- Listing media upload, draft/publish/edit/cancel lifecycle
- WhatsApp inbound listing intake: a linked user can send `50 crates tomatoes, Techiman, harvested today`; CIRQUVO stores a draft and returns a review link
- Buyer demand profiles and explainable matching
- Offers with atomic acceptance to prevent double-selling races
- Orders and server-side Paystack / Flutterwave checkout initialization
- Signed, idempotent Paystack and Flutterwave webhooks plus payment reconciliation cron fallback
- CIRQUVO Move: logistics quotes, quote selection, movement state controls and proof uploads
- CIRQUVO Trace public transaction trace pages
- CIRQUVO Impact records and CSV export
- Disputes, notifications and audit events
- Operations console for organization verification, listing moderation and dispute handling
- Supplier payout destinations, Paystack transfers and webhook-confirmed settlement states
- Privacy export/delete controls
- PWA manifest, offline screen and service worker
- Sentry hooks, health endpoint and release verification scripts
- Docker deployment assets plus Vercel and Render configuration
- FastAPI intelligence service; deterministic local scoring remains available when the service URL is omitted
- ALLMORROW parent-company identity across public and workspace surfaces

## Stack

- Next.js App Router + React + TypeScript
- Bootstrap 5 + CIRQUVO custom design system
- Supabase Auth / PostgreSQL / PostGIS / Storage
- Python FastAPI intelligence service
- Paystack / Flutterwave
- Mapbox
- WhatsApp Cloud API, Arkesel SMS, Resend email
- Sentry

## 1. Add your real environment values

```bash
cp apps/web/.env.example apps/web/.env.local
cp services/intelligence/.env.example services/intelligence/.env
```

Fill the keys in `apps/web/.env.local`. No secrets are included in the ZIP.

## 2. Install and initialize

```bash
npm ci
npm run verify:launch
npm run db:migrate
```

The migration runner applies every SQL file in `supabase/migrations/` in filename order.

## 3. Local run

```bash
npm run dev
```

Open `http://localhost:3000`.

Optional intelligence service:

```bash
cd services/intelligence
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 4. Release verification

```bash
npm run verify:release
```

This runs strict environment validation, critical automated tests, TypeScript checking and a production Next.js build.

## Production endpoints to configure

- Paystack webhook: `/api/webhooks/paystack`
- Flutterwave webhook: `/api/webhooks/flutterwave`
- WhatsApp callback: `/api/webhooks/whatsapp`
- Payment callback base: `/payments/callback`
- Health: `/api/health`
- Matching cron: `/api/cron/match`
- Payment reconciliation cron: `/api/cron/payments`

Use your live domain as the prefix, for example `https://yourdomain.com/api/webhooks/paystack`.

## Deployment choices

### Vercel + Supabase + managed FastAPI
Deploy `apps/web` as the web project. `apps/web/vercel.json` includes hourly matching and payment reconciliation cron definitions. Deploy `services/intelligence` separately using its Dockerfile or Render config, then set `INTELLIGENCE_API_URL`.

### Docker
From the repository root:

```bash
docker compose up --build -d
```

`Dockerfile.web` builds the Next.js standalone output. The included compose file runs web + intelligence while Supabase remains managed externally.

## Operational security already represented in code

- Supabase Row Level Security and organization-scoped data access
- explicit server authorization on sensitive routes
- open-redirect protection in authentication callbacks
- same-origin protection for browser mutation requests
- signed Paystack, Flutterwave and WhatsApp webhooks
- webhook replay/idempotency records
- server-side payment verification before value is released
- atomic offer acceptance to prevent competing accepted orders
- shipment state transitions and assigned-logistics enforcement
- immutable audit events for critical workflow changes
- private transaction-proof storage
- finance-specific settlement authorization
- provider credentials only from server environment variables

## Before switching on live traffic

Read `docs/PRODUCTION_HANDOFF.md`, `docs/DEPLOYMENT_CHECKLIST.md`, and `docs/DEPLOYMENT_AND_LAUNCH_READINESS.md`. The remaining work is provider/dashboard configuration, DNS, Supabase project setup and entering your live credentials. Those values cannot and should not be embedded in this source package.
