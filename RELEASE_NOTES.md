# CIRQUVO v1.3.0 — 99% Deployment-Ready Release

**Value, before waste.**  
**A company from ALLMORROW.**

This release closes the remaining source-level deployment gaps. No live provider secrets are embedded in the package; credentials, provider approval, DNS, final legal approval and controlled live verification remain the external 1%.

## Added in v1.3.0

- Reproducible npm lockfile and `npm ci` release path.
- Critical automated tests for payment signatures, scoring behavior, rescue-window behavior and reference uniqueness.
- Supplier-managed, Paystack-verified bank/Mobile Money payout destinations.
- Provider transfer initiation from approved completed settlements.
- Signed Paystack transfer success/failure/reversal processing.
- Provider-confirmed paid status that finance users cannot fabricate manually.
- Expanded pre-launch commercial terms and privacy disclosures.
- Honest illustrative labeling for homepage matching examples.
- Third migration for payout-account security and settlement transfer references.

## Resolved in this release

- Inbound WhatsApp listing intake with verified webhook handling and linked-user draft creation.
- Paystack and Flutterwave webhook verification, idempotency, callback verification and reconciliation fallback.
- Organization- and role-scoped authorization across marketplace, offers, orders, logistics and administration.
- Enterprise-member supplier authorization aligned with the atomic offer-acceptance database path.
- Atomic offer acceptance with partial-fill support and race protection.
- Order cancellation safeguards around active/settled payment states.
- Settlement ledger and finance/admin controls.
- Logistics quotes, assignment, shipment state transitions and movement proof.
- Private signed media/proof upload and download flows.
- Matching recomputation and expiry handling for listings, offers and matches.
- PostgreSQL/PostGIS launch migrations and RLS/security policies.
- Provider adapters for payments, WhatsApp, SMS, email and Mapbox.
- PWA, health endpoint, Sentry hooks, Docker/Vercel deployment assets and environment validation.
- Bootstrap 5 plus the CIRQUVO visual system, responsive workspace navigation and ALLMORROW parent-company identity.
- FastAPI intelligence service with deterministic fallback scoring.

## Deployment boundary

Add your live values to `apps/web/.env.local` or the hosting provider's secret manager, apply the Supabase migrations, configure provider dashboards/webhooks and run `npm run verify:release` in the target environment.

The source archive intentionally contains no production credentials.
