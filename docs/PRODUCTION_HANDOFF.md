# CIRQUVO Production Handoff

## Goal
After the code is deployed, the only external work should be creating/configuring the provider accounts and placing their real values in the environment. Application routes and adapters are already present.

## Supabase
1. Create/select the production Supabase project.
2. Copy URL, publishable key, service-role key and direct/pooler database URL into the environment.
3. Run `npm run db:migrate` once against the production database.
4. Set the Supabase Site URL to the production CIRQUVO HTTPS URL.
5. Add `/auth/callback` to allowed redirect URLs.
6. Configure Google OAuth only if `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true`.
7. Configure authentication password/MFA policies in Supabase.

## Paystack
Set `PAYMENT_PROVIDER=paystack` when Paystack is primary. Add secret/public keys. Set the Paystack webhook in its dashboard to:

`https://YOUR_DOMAIN/api/webhooks/paystack`

You may leave `PAYSTACK_CALLBACK_URL` blank and CIRQUVO will generate `https://YOUR_DOMAIN/payments/callback?...` from `NEXT_PUBLIC_APP_URL`, or set it to the callback base URL. CIRQUVO appends the provider and order ID itself.

## Flutterwave
Add secret/public keys and a strong webhook secret hash. Set the webhook to:

`https://YOUR_DOMAIN/api/webhooks/flutterwave`

CIRQUVO validates the current HMAC `flutterwave-signature` flow and also accepts the legacy `verif-hash` secret-hash header when supplied by the provider configuration. Every successful event is re-verified against Flutterwave before the order becomes paid.

## WhatsApp Cloud API
Add access token, phone-number ID, business-account ID, verify token and Meta app secret. Set the callback URL to:

`https://YOUR_DOMAIN/api/webhooks/whatsapp`

Use the same value for the dashboard verification token and `WHATSAPP_VERIFY_TOKEN`.

A signed inbound text message from a phone saved in a CIRQUVO profile is matched to that profile's workspace. A message such as:

`50 crates tomatoes, Techiman, harvested today`

creates a draft Rescue listing and returns a link to review/publish it. Incomplete messages receive a format prompt instead of publishing unsafe/ambiguous data.

## Mapbox
Set the public browser token and server access token. Server geocoding uses `MAPBOX_ACCESS_TOKEN`. Listings still accept typed locations if geocoding is temporarily unavailable.

## Email / SMS
Set Resend and Arkesel credentials. Notification delivery is multi-channel and failures are isolated with `Promise.allSettled`, so one unavailable channel does not block the in-app notification.

## Sentry
Set DSN and build/upload credentials. If omitted, the application can still run, but production alerting is strongly recommended.

## Settlement operations
Completed, paid orders create a settlement record. The supplier payout amount is calculated as resource subtotal minus the platform fee. Finance/admin users process the settlement from `/admin/settlements` and record the payout provider/reference. The application does not fabricate provider payouts; if you integrate an automated transfer API later, the same settlement ledger remains the source of truth.

## Cron jobs
Two signed cron endpoints are included:

- `/api/cron/match` refreshes active supply/demand matching.
- `/api/cron/payments` rechecks pending payment references as a webhook-failure fallback.

Both require `Authorization: Bearer <CRON_SECRET>` (Vercel cron can be configured to provide the platform cron secret pattern as appropriate for your deployment).

## Final release command

```bash
npm run verify:release
```

Do not deploy live if strict environment verification, TypeScript checking or the production build fails.
