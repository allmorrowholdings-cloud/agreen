# CIRQUVO — Deployment & Launch Readiness

**Version:** v1.3.0  
**Brand:** CIRQUVO — *Value, before waste.*  
**Parent company:** ALLMORROW

This document records what is already implemented in the CIRQUVO v1.3.0 deployment package, what still requires production configuration, and what must be completed before public commercial launch.

> **Current status:** **99% technically deployment-ready for a controlled production launch.** The remaining 1% is intentionally external to source control: production credentials, provider/business approvals, DNS, counsel-approved policies and controlled live end-to-end verification.

---

## 1. Completed in the current build

### Brand, public website and UI
- [x] CIRQUVO unified masterbrand.
- [x] “Value, before waste.” positioning.
- [x] ALLMORROW parent-company identity across homepage, authentication, workspace, trace pages and footer.
- [x] Supplied ALLMORROW logo integrated.
- [x] Premium CIRQUVO visual system.
- [x] Bootstrap 5.3.8 integrated.
- [x] Custom CIRQUVO CSS texture and component styling.
- [x] Deep Forest / Ink / Bone / Electric Lime / Clay design language.
- [x] Responsive desktop, tablet and mobile layouts.
- [x] Mobile workspace navigation.
- [x] Public homepage.
- [x] About page.
- [x] Contact page and contact form/API.
- [x] Marketplace.
- [x] Public resource-detail pages.
- [x] Terms page.
- [x] Privacy page.
- [x] Offline page.
- [x] 404 and global error screens.
- [x] CIRQUVO logo/mark assets.
- [x] PWA manifest.
- [x] Service worker.

### Authentication
- [x] Email/password sign-up.
- [x] Email/password sign-in.
- [x] Email confirmation flow.
- [x] Forgot-password flow.
- [x] Reset-password flow.
- [x] Supabase session handling.
- [x] Google OAuth integration path.
- [x] Authentication callback.
- [x] Protected workspace routing.
- [x] Sign-out.
- [x] Open-redirect protection.

### User and organization system
- [x] User profiles.
- [x] Organization creation/onboarding.
- [x] Organization profile editing.
- [x] Supplier organizations.
- [x] Buyer organizations.
- [x] Logistics organizations.
- [x] Enterprise/member roles.
- [x] Organization-member relationships.
- [x] Organization invitations/member administration.
- [x] Operator role.
- [x] Finance role.
- [x] Platform-admin role.
- [x] Role-based workspace navigation.
- [x] Organization verification workflow.
- [x] User notification preferences.
- [x] Phone/WhatsApp linking.
- [x] Preferred-language setting.

### CIRQUVO Rescue
- [x] Rescue listing creation.
- [x] Draft listings.
- [x] Publish.
- [x] Edit.
- [x] Cancel.
- [x] Republish.
- [x] Resource category.
- [x] Subcategory/variety.
- [x] Quantity/unit.
- [x] Price.
- [x] Condition/specification.
- [x] Harvest/availability data.
- [x] Location.
- [x] GPS capture.
- [x] Photos.
- [x] Signed storage uploads.
- [x] Rescue urgency information.
- [x] Rescue Window intelligence support.

### CIRQUVO Exchange
- [x] Exchange listing creation.
- [x] Agricultural by-products.
- [x] Reusable materials.
- [x] Commercial/industrial surplus foundation.
- [x] Specifications.
- [x] Quantity and pricing.
- [x] Location.
- [x] Media.
- [x] Marketplace publishing.

### Marketplace
- [x] Public resource feed.
- [x] Search.
- [x] Rescue/Exchange filtering.
- [x] Category filters.
- [x] Location-aware filtering.
- [x] “Near me” functionality.
- [x] Resource detail pages.
- [x] Organization information.
- [x] Offer flow.

### Buyer demand
- [x] Demand profiles.
- [x] Recurring buyer requirements.
- [x] Quantity requirements.
- [x] Geography.
- [x] Price criteria.
- [x] Resource category demand.
- [x] Matching against available supply.

### Matching and intelligence
- [x] Dedicated FastAPI intelligence service.
- [x] `/rescue-window` endpoint.
- [x] `/match-score` endpoint.
- [x] Health endpoint.
- [x] API-key protection.
- [x] Allowed-origin configuration.
- [x] Deterministic fallback when the external intelligence service is unavailable.
- [x] Explainable matching.
- [x] Distance consideration.
- [x] Buyer demand scoring.
- [x] Quantity fit.
- [x] Price fit.
- [x] Urgency logic.
- [x] Match recomputation.
- [x] Match expiry.
- [x] Listing expiry.
- [x] Offer expiry.
- [x] Background matching cron.

### Offers
- [x] Buyer offers.
- [x] Supplier offer review.
- [x] Offer acceptance.
- [x] Atomic database acceptance.
- [x] Race-condition protection.
- [x] Partial-fill support.
- [x] Remaining listing quantities.
- [x] Protection against duplicate active orders.
- [x] Enterprise-member authorization fixed in v1.2.0.

### Orders
- [x] Order creation.
- [x] Supplier/buyer visibility.
- [x] Commercial terms.
- [x] Order status.
- [x] Payment status.
- [x] Cancellation logic.
- [x] Cancellation protection where payment is already active/settled.
- [x] Completion.
- [x] Dispute integration.
- [x] Public trace token.

### Payments
- [x] Paystack adapter.
- [x] Flutterwave adapter.
- [x] Server-side payment initialization.
- [x] Payment callback handling.
- [x] Paystack webhook.
- [x] Flutterwave webhook.
- [x] Webhook signature verification.
- [x] Webhook idempotency/replay records.
- [x] Server-side payment re-verification.
- [x] Payment reconciliation fallback.
- [x] Hourly payment reconciliation cron.
- [x] Payment provider/reference records.
- [x] Platform fee percentage configuration.
- [x] CIRQUVO does not store card details.

### CIRQUVO Move
- [x] Logistics-partner role.
- [x] Logistics quote creation.
- [x] Delivery pricing.
- [x] Estimated pickup.
- [x] ETA.
- [x] Vehicle/handling notes.
- [x] Quote acceptance.
- [x] Logistics partner assignment.
- [x] Shipment records.
- [x] Shipment-state transitions.
- [x] Pickup proof.
- [x] Delivery proof.
- [x] Assigned-logistics authorization.
- [x] Signed/private proof uploads.
- [x] Authorized proof downloads.

### CIRQUVO Trace
- [x] Public transaction verification page.
- [x] Privacy-safe public trace token.
- [x] Supplier and buyer movement record.
- [x] Transaction timeline.
- [x] Pickup timeline.
- [x] Delivery timeline.
- [x] Quantity.
- [x] Commercial value.
- [x] Payment state.
- [x] Impact record.
- [x] ALLMORROW signature.

### CIRQUVO Impact
- [x] Quantity diverted.
- [x] Commercial value recovered.
- [x] Destination category.
- [x] Impact methodology versioning.
- [x] Organization impact dashboard.
- [x] CSV impact export.
- [x] CO2e estimates can be enabled later through environment control rather than presented as validated production claims today.

### Notifications
- [x] In-app notifications.
- [x] Email adapter.
- [x] WhatsApp adapter.
- [x] SMS adapter.
- [x] Read/unread notifications.
- [x] Multi-channel delivery isolation so one provider failure does not block all notifications.

### WhatsApp intake
- [x] Meta webhook verification.
- [x] WhatsApp signed payload validation.
- [x] Inbound-message persistence.
- [x] Phone-number-to-CIRQUVO-profile matching.
- [x] Natural text such as `50 crates tomatoes, Techiman, harvested today` can create a Rescue draft.
- [x] User receives a review/publish path.
- [x] Incomplete messages receive a format prompt rather than unsafe auto-publishing.
- [x] Webhook event replay protection.

### Disputes
- [x] User dispute creation.
- [x] Reason/details.
- [x] Order association.
- [x] Operations review.
- [x] Admin dispute-resolution workflow.

### Admin / operations
- [x] Operations dashboard.
- [x] Organization verification.
- [x] Listing moderation.
- [x] Dispute management.
- [x] Operator authorization.
- [x] Admin authorization.

### Finance / settlements
- [x] Settlement table.
- [x] Settlement generated from completed paid transactions.
- [x] Supplier payout value.
- [x] Platform-fee accounting.
- [x] Ready state.
- [x] Processing state.
- [x] Paid state.
- [x] On-hold state.
- [x] Failed state.
- [x] Refunded state.
- [x] Finance/admin-only settlement operations.
- [x] Payout provider/reference recording.
- [x] Internal settlement notes.
- [x] Supplier-managed provider-verified payout destinations.
- [x] Full payout account numbers sent directly to the payment provider and never stored by CIRQUVO.
- [x] Paystack supplier transfer initiation.
- [x] Signed transfer-success, transfer-failure and reversal webhook handling.
- [x] Provider-confirmed paid status; finance users cannot manually fabricate a successful payout.

### Privacy/account controls
- [x] Account settings.
- [x] Notification consent.
- [x] Personal-data export endpoint.
- [x] Account-delete endpoint.
- [x] Access controls around organization data.
- [x] Separation of private transaction data from public trace data.

### Database
- [x] PostgreSQL architecture.
- [x] PostGIS.
- [x] Production migrations.
- [x] Launch-hardening migration.
- [x] Profiles.
- [x] Organizations.
- [x] Organization members.
- [x] Resource listings.
- [x] Listing media.
- [x] Demand profiles.
- [x] Matches.
- [x] Offers.
- [x] Orders.
- [x] Logistics quotes.
- [x] Shipments.
- [x] Payments.
- [x] Impact records.
- [x] Disputes.
- [x] Notifications.
- [x] Audit events.
- [x] Contact requests.
- [x] Webhook events.
- [x] Inbound WhatsApp messages.
- [x] Settlements.
- [x] Atomic offer-acceptance database function.

### Security implemented in code
- [x] Row Level Security policies.
- [x] Organization-scoped access.
- [x] Role authorization.
- [x] Finance-specific authorization.
- [x] Server authorization for sensitive mutations.
- [x] Same-origin checks for browser mutation requests.
- [x] Webhook signatures.
- [x] Webhook idempotency.
- [x] Private proof storage.
- [x] Signed upload/download URLs.
- [x] Server-only provider credentials.
- [x] Audit events.
- [x] HSTS header.
- [x] `X-Content-Type-Options`.
- [x] `X-Frame-Options`.
- [x] Referrer Policy.
- [x] Permissions Policy.
- [x] Cross-Origin-Opener-Policy.
- [x] Upload-size control.
- [x] Restricted-material architecture.

### Monitoring / operations
- [x] Sentry integration points.
- [x] Client/server instrumentation.
- [x] `/api/health`.
- [x] Structured release verification scripts.
- [x] Signed matching cron.
- [x] Signed payment reconciliation cron.

### Deployment
- [x] Next.js standalone production output configured.
- [x] Dockerfile for web.
- [x] Dockerfile for intelligence service.
- [x] Docker Compose.
- [x] Vercel configuration.
- [x] Render configuration for intelligence service.
- [x] Vercel cron configuration.
- [x] `.env.example`.
- [x] Separate intelligence `.env.example`.
- [x] Migration runner.
- [x] Environment verifier.
- [x] Production handoff document.
- [x] Deployment checklist.
- [x] Release notes.

---

## 2. Pending before deployment

These are not missing platform features. They require your live infrastructure/accounts.

### Production environment values
- [ ] Set `NEXT_PUBLIC_APP_URL`.
- [ ] Set `PLATFORM_ADMIN_EMAILS`.
- [ ] Set a strong `CRON_SECRET`.
- [ ] Add Supabase URL.
- [ ] Add Supabase publishable key.
- [ ] Add Supabase service-role key.
- [ ] Add production database URL.
- [ ] Add Mapbox browser token.
- [ ] Add Mapbox server token.
- [ ] Add Paystack live credentials and/or Flutterwave live credentials.
- [ ] Add WhatsApp access token.
- [ ] Add WhatsApp phone-number ID.
- [ ] Add WhatsApp business-account ID.
- [ ] Add WhatsApp verification token.
- [ ] Add Meta app secret.
- [ ] Add Resend API key.
- [ ] Add sender/support email settings.
- [ ] Add Arkesel or other SMS credentials if SMS is enabled.
- [ ] Add Sentry settings.
- [ ] Add intelligence service URL and shared API key.

---

## 3. Supabase production setup

- [ ] Create or select the production Supabase project.
- [ ] Add the real Supabase credentials to the production environment.
- [ ] Run `npm run db:migrate`.
- [ ] Confirm PostGIS is enabled.
- [ ] Confirm the `listing-media` bucket exists.
- [ ] Confirm the `transaction-proof` bucket exists.
- [ ] Set the production CIRQUVO Site URL.
- [ ] Add `/auth/callback` to allowed redirects.
- [ ] Configure Google OAuth if enabled.
- [ ] Configure an appropriate password policy.
- [ ] Enable MFA for admin, finance and operator accounts.

---

## 4. Provider dashboard configuration

### Paystack
- [ ] Point the webhook to `https://YOURDOMAIN/api/webhooks/paystack`.
- [ ] Confirm the live secret/public keys are used only in the correct server/client contexts.

### Flutterwave
- [ ] Point the webhook to `https://YOURDOMAIN/api/webhooks/flutterwave`.
- [ ] Confirm the live secret/public keys are used only in the correct server/client contexts.

### WhatsApp / Meta
- [ ] Point the callback to `https://YOURDOMAIN/api/webhooks/whatsapp`.
- [ ] Confirm the configured verification token matches `WHATSAPP_VERIFY_TOKEN`.
- [ ] Confirm the Meta app secret is set for signed payload validation.
- [ ] Approve any templates needed for business-initiated outbound messaging.

### Email
- [ ] Verify the sending domain.
- [ ] Configure SPF.
- [ ] Configure DKIM.
- [ ] Confirm the production sender address.

### SMS
- [ ] Approve/configure the sender ID if SMS is enabled.

---

## 5. Dependency lock and release verification

The release archive includes exact dependency versions and a generated npm lockfile for reproducible deployment.

- [x] Generate and preserve `package-lock.json`.
- [ ] Run `npm ci` in the target environment.
- [ ] Run `npm run verify:release`.

`npm run verify:release` should complete successfully before launch. It performs strict environment validation, critical automated tests, TypeScript checking and a production Next.js build.

Do not launch if this command fails.

---

## 6. Mandatory production end-to-end test

Run one full transaction through the real production environment:

1. [ ] Create account.
2. [ ] Verify email.
3. [ ] Create organization.
4. [ ] Verify organization from Operations.
5. [ ] Supplier creates a Rescue listing with photos.
6. [ ] Buyer creates or matches through demand.
7. [ ] Buyer submits offer.
8. [ ] Supplier accepts offer.
9. [ ] Buyer completes payment.
10. [ ] Provider webhook updates payment.
11. [ ] Logistics quote is created.
12. [ ] Quote is accepted.
13. [ ] Pickup occurs.
14. [ ] Pickup proof is uploaded.
15. [ ] Delivery occurs.
16. [ ] Delivery proof is uploaded.
17. [ ] Order completes.
18. [ ] Impact record is generated.
19. [ ] Settlement record is generated.
20. [ ] Public Trace record works.

### Failure-path tests
- [ ] Wrong webhook signature returns `401`.
- [ ] Duplicate payment webhook does not double-credit.
- [ ] Two buyers cannot simultaneously purchase unavailable quantity.
- [ ] Buyer cannot edit supplier listing.
- [ ] Supplier cannot access another supplier's private data.
- [ ] Logistics company cannot access unrelated orders.
- [ ] Ordinary user cannot reach admin controls.
- [ ] Operator cannot use finance-only controls unless authorized.
- [ ] Cancelled order does not incorrectly settle.
- [ ] Failed payment does not release goods.
- [ ] Missed payment webhook is recovered by reconciliation cron.
- [ ] Private transaction proofs cannot be accessed anonymously.
- [ ] Account export works.
- [ ] Account deletion works.
- [ ] Password reset works.
- [ ] Google login works if enabled.
- [ ] WhatsApp draft creation works from a real Ghana number.
- [ ] Marketplace geolocation works on real mobile devices.
- [ ] PWA installs.
- [ ] Offline screen works.

---

## 7. Legal and policy work before public commercial launch

The Terms and Privacy pages exist, but they should be replaced/finalized with production legal text before public commercial trading.

- [ ] Finalize CIRQUVO Terms of Service.
- [ ] Finalize Privacy Policy.
- [ ] State the legal entity operating CIRQUVO.
- [ ] State the relationship to ALLMORROW Holdings Ltd.
- [ ] Add official support/contact address.
- [ ] Add governing jurisdiction.
- [ ] Add payment/refund rules.
- [ ] Add marketplace liability terms.
- [ ] Add food/material responsibility rules.
- [ ] Add dispute rules.
- [ ] Add logistics responsibility rules.
- [ ] Add prohibited/restricted-material policy.
- [ ] Add data-retention periods.
- [ ] Add account-deletion consequences.
- [ ] Add business/customer data-processing terms where required.

---

## 8. Food and material governance

The platform already supports restricted categories and operator review. The business must define the operating policy.

- [ ] Define allowed food categories.
- [ ] Define minimum listing information.
- [ ] Define quality declaration requirements.
- [ ] Define spoilage rules.
- [ ] Define what constitutes expired/unsafe food.
- [ ] Define what cannot be resold.
- [ ] Define who may purchase specific by-products.
- [ ] Define restricted industrial materials.
- [ ] Define hazardous-material prohibitions.
- [ ] Define evidence required in disputes.
- [ ] Define processor-verification criteria.

---

## 9. Backups, monitoring and incident preparation

- [ ] Enable production Supabase backups.
- [ ] Test a database restore at least once.
- [ ] Connect Sentry.
- [ ] Create critical-error alerts.
- [ ] Configure uptime monitoring against `/api/health`.
- [ ] Assign a production incident contact.
- [ ] Define who may access Supabase service-role credentials.
- [ ] Protect deployment-provider accounts with MFA.
- [ ] Protect Meta, Paystack, Flutterwave, Resend and Supabase accounts with MFA.
- [ ] Rotate secrets immediately if any are exposed.

---

## 10. Business operations required before launch

CIRQUVO should launch with marketplace density, not nationwide breadth.

- [ ] Select the first geographic corridor.
- [ ] Select the first 2–3 commodities/categories.
- [ ] Recruit anchor buyers.
- [ ] Recruit initial farmers/suppliers/aggregators.
- [ ] Recruit logistics partners.
- [ ] Define verification criteria.
- [ ] Define the customer-support process.
- [ ] Assign dispute ownership.
- [ ] Assign settlement ownership.
- [ ] Set business operating hours.
- [ ] Set payment-release rules.
- [ ] Set logistics response-time expectations.
- [ ] Confirm the launch platform fee.

The current code supports an environment-controlled platform fee and can start with the present 3% default or another approved launch rate.

---

## 11. Items that do not need to delay MVP launch

These should not block a controlled launch once the production gate above passes:

- [ ] Native Android app.
- [ ] Native iOS app.
- [ ] Proprietary hardware.
- [ ] Owned logistics fleet.
- [ ] Advanced machine-learning models.
- [ ] Voice-note listing extraction.
- [ ] Additional local languages.
- [ ] Carbon-credit business.
- [ ] Automated CO2 claims.
- [ ] Blockchain.
- [ ] Nationwide launch.
- [ ] All industrial-material categories.
- [ ] Multi-country African launch.
- [ ] Fully automated material compatibility graph.

These are future roadmap items, not launch blockers.

---

## 12. Readiness summary

| Area | Status |
|---|---|
| Product architecture | Complete |
| Public website | Complete |
| CIRQUVO brand | Complete |
| ALLMORROW integration | Complete |
| Responsive UI | Complete |
| Rescue | Complete for launch MVP |
| Exchange | Complete for launch MVP |
| Marketplace | Complete for launch MVP |
| Matching | Complete for launch MVP |
| Offers/orders | Complete |
| Paystack integration | Code complete; credentials/config pending |
| Flutterwave integration | Code complete; credentials/config pending |
| WhatsApp inbound | Code complete; Meta config pending |
| Email/SMS | Code complete; provider config pending |
| Move/logistics | Complete for MVP |
| Trace | Complete |
| Impact | Complete for MVP |
| Settlements | Complete with Paystack recipient and transfer workflow |
| Admin/Operations | Complete for MVP |
| Security architecture | Implemented; production testing pending |
| Database migrations | Complete; production application pending |
| Docker/Vercel/Render | Prepared |
| Automated tests | Critical payment-signature and intelligence tests included |
| Production build verification | Must run with live-shaped target environment |
| Legal documents | Final professional/legal version pending |
| Production QA | Pending |
| DNS/domain/SSL | Pending |
| Provider dashboards | Pending |
| Marketplace launch supply/demand | Operational work pending |

---

## 13. Final launch sequence

Use this order:

1. [ ] Install dependencies.
2. [ ] Preserve `package-lock.json`.
3. [ ] Add production `.env` values.
4. [ ] Run strict environment verification.
5. [ ] Apply Supabase migrations.
6. [ ] Configure provider webhooks/callbacks.
7. [ ] Deploy web and intelligence service.
8. [ ] Configure DNS and SSL.
9. [ ] Run `npm run verify:release`.
10. [ ] Run full production end-to-end QA.
11. [ ] Complete Terms, Privacy and operational policies.
12. [ ] Configure backups, monitoring and incident alerts.
13. [ ] Onboard initial supply, buyers and logistics partners.
14. [ ] Launch the controlled MVP corridor.
15. [ ] Measure real transaction performance before adding non-essential features.

### Release position

**CIRQUVO v1.3.0 is 99% technically deployment-ready for a controlled production launch.**

The remaining launch work is:

> **add production `.env` → migrate database → configure provider dashboards → deploy → run controlled live payment/payout QA → obtain final legal approval → seed marketplace liquidity → launch.**

Once these gates pass, adding more product features should not delay launch. Real marketplace transactions should determine the next development priorities.
