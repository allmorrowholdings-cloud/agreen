# CIRQUVO Deployment Checklist

## 1. Environment
- [ ] Copy `apps/web/.env.example` to `.env.local` or place the same values in your hosting dashboard.
- [ ] Set the live HTTPS `NEXT_PUBLIC_APP_URL`.
- [ ] Set real `PLATFORM_ADMIN_EMAILS`.
- [ ] Generate a strong `CRON_SECRET`.
- [ ] Add Supabase URL, publishable key, service role key and DB URL.
- [ ] Add Mapbox tokens.
- [ ] Select Paystack or Flutterwave and enter live credentials.
- [ ] Add WhatsApp Cloud API token, phone ID, verify token and app secret.
- [ ] Add Resend and optional Arkesel/Sentry credentials.
- [ ] Run `npm run verify:launch`.

## 2. Database
- [ ] Run `npm run db:migrate`.
- [ ] Confirm PostGIS is enabled.
- [ ] Confirm `listing-media` and `transaction-proof` buckets exist after migration.
- [ ] Test Row Level Security with separate supplier, buyer, logistics, operator and finance accounts.

## 3. Authentication
- [ ] Set Supabase Site URL and callback URL.
- [ ] Test sign-up + email confirmation.
- [ ] Test sign-in and protected-route redirect.
- [ ] Test password reset.
- [ ] Test Google OAuth if enabled.
- [ ] Turn on MFA/strong password controls for privileged accounts in Supabase.

## 4. Provider dashboards
- [ ] Paystack webhook → `/api/webhooks/paystack`.
- [ ] Flutterwave webhook → `/api/webhooks/flutterwave`.
- [ ] WhatsApp callback → `/api/webhooks/whatsapp`.
- [ ] WhatsApp verification token matches `WHATSAPP_VERIFY_TOKEN`.
- [ ] Verify email sending domain SPF/DKIM.
- [ ] Approve WhatsApp templates needed for business-initiated messages.
- [ ] Configure SMS sender ID if SMS is enabled.

## 5. Functional smoke test
- [ ] Create user and organization.
- [ ] Verify organization from Operations.
- [ ] Create Rescue listing with photos.
- [ ] Edit/publish/cancel/re-publish a listing.
- [ ] Create Exchange listing.
- [ ] Save buyer demand and run matching.
- [ ] Submit and accept an offer.
- [ ] Confirm a competing offer cannot create a second active order.
- [ ] Submit/accept logistics quote.
- [ ] Pay through the live/test payment gateway.
- [ ] Confirm signed webhook sets payment paid.
- [ ] Confirm payment reconciliation cron can recover a missed webhook.
- [ ] Upload pickup proof, advance shipment, upload delivery proof and mark delivered.
- [ ] Complete order and confirm Impact record + settlement record.
- [ ] Add and verify the supplier payout destination.
- [ ] Start settlement from `/admin/settlements` and confirm the signed provider webhook marks it paid.
- [ ] Open/resolve a dispute.
- [ ] Open public Trace URL.
- [ ] Export Impact CSV.
- [ ] Test account export/delete.
- [ ] Save a profile phone and send the WhatsApp sample listing message.
- [ ] Confirm the WhatsApp-created draft can be reviewed and published.

## 6. Security / operations
- [ ] Confirm no service-role/payment/app secrets appear in browser bundles or repository history.
- [ ] Confirm payment and WhatsApp webhook signature failures return 401.
- [ ] Confirm webhook replay events do not double-process a payment.
- [ ] Configure Sentry alerts and uptime checks against `/api/health`.
- [ ] Configure Supabase backups and test restore procedure.
- [ ] Review prohibited/restricted material categories before public launch.
- [ ] Confirm Terms, Privacy, support email and company information.

## 7. Release gate
- [ ] `npm run verify:launch`
- [ ] `npm run typecheck`
- [ ] `npm run build`
- [ ] Test responsive desktop/tablet/mobile layouts.
- [ ] Test PWA install and offline page.
- [ ] Test production domain, SSL and redirects.
