# CIRQUVO Environment Reference

Use `apps/web/.env.example` as the canonical source. Do not place live secrets in source control.

## Required core
- `NEXT_PUBLIC_APP_URL` — canonical HTTPS domain in production.
- `NEXT_PUBLIC_APP_NAME` — `CIRQUVO`.
- `PLATFORM_ADMIN_EMAILS` — comma-separated authorized platform administrators.
- `CRON_SECRET` — long random secret for internal cron endpoints.
- `SETUP_COMPLETE` — set `true` when production setup is complete.

## Supabase
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only.
- `SUPABASE_DB_URL` — migration runner only.

## Intelligence
- `INTELLIGENCE_API_URL`
- `INTELLIGENCE_API_KEY`

When omitted, the web application uses its deterministic Rescue Window and Match Score implementation.

## Mapbox
- `NEXT_PUBLIC_MAPBOX_TOKEN`
- `MAPBOX_ACCESS_TOKEN`

## Payments
- `PAYMENT_PROVIDER` — `paystack` or `flutterwave`.
- `PLATFORM_FEE_PERCENT`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_PUBLIC_KEY`
- `PAYSTACK_CALLBACK_URL` — optional callback base override.
- `FLUTTERWAVE_SECRET_KEY`
- `FLUTTERWAVE_PUBLIC_KEY`
- `FLUTTERWAVE_SECRET_HASH`
- `FLUTTERWAVE_CALLBACK_URL` — optional callback base override.

## WhatsApp
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_BUSINESS_ACCOUNT_ID`
- `WHATSAPP_API_VERSION`
- `WHATSAPP_VERIFY_TOKEN`
- `WHATSAPP_APP_SECRET`

`WHATSAPP_APP_SECRET` is used to validate signed inbound webhook payloads. `WHATSAPP_VERIFY_TOKEN` is used during webhook endpoint verification.

## SMS
- `ARKESEL_API_KEY`
- `ARKESEL_SENDER_ID`

## Email
- `RESEND_API_KEY`
- `RESEND_FROM`
- `SUPPORT_EMAIL`

## Monitoring
- `NEXT_PUBLIC_SENTRY_DSN`
- `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE`
- `SENTRY_TRACES_SAMPLE_RATE`
- `SENTRY_ORG`
- `SENTRY_PROJECT`
- `SENTRY_AUTH_TOKEN`

## Product controls
- `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH`
- `ENABLE_CO2_ESTIMATES`
- `IMPACT_METHODOLOGY_VERSION`
- `MAX_UPLOAD_MB`

## Validation
`npm run verify:env` checks core deployment values and the chosen payment provider.

`npm run verify:launch` is stricter and additionally requires the launch-critical Mapbox, WhatsApp and email configuration.
