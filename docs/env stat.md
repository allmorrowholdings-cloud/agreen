# CIRQUVO — `.env.local` Configuration Status

_Last updated: 22 August 2026_

---

## ✅ Configured

| Block | Status | Notes |
|---|---|---|
| **Core application** | Done | `CRON_SECRET` generated, `SETUP_COMPLETE=true`. `NEXT_PUBLIC_APP_URL` still set to `localhost:3000` — needs your real production domain before deploy. |
| **Supabase** | Done | Project URL, publishable key, secret key, and pooled DB connection string all in place. |
| **Mapbox** | Done | Default public token in use for both `NEXT_PUBLIC_MAPBOX_TOKEN` and `MAPBOX_ACCESS_TOKEN`. |
| **Paystack** | Done — **test mode only** | Test secret/public keys in. Business KYC not yet submitted, so live payments aren't possible yet. |
| **Arkesel (SMS)** | Partially done | API key generated. **Sender ID "CIRQUVO" not yet submitted for approval** — sends currently fall back to a generic sender ID. |
| **Resend (email)** | Test mode only | Using `onboarding@resend.dev` — can only send to your own Resend account email, not real users. No custom domain owns yet. |
| **Sentry** | Done | DSN, org (`cirquvo`), project (`javascript-nextjs`), and auth token all in. |
| **Product controls** | Done | `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=false` (deliberately off for now), CO2 estimates off, upload limit at 6MB. |

---

## ⏸️ Blocked / Not started

| Item | Status | What's needed |
|---|---|---|
| **WhatsApp Cloud API** | Blocked | Your personal Facebook account has an advertising access restriction preventing business portfolio creation. Either appeal at facebook.com/accountquality, or have a teammate (e.g. Phillipa) create the business portfolio + app and add you as admin. |
| **Flutterwave** | Not started | Left blank — optional secondary payment processor. Only needed if you want a second payment rail beyond Paystack. |
| **CIRQUVO intelligence service** | Not started | Left blank intentionally — built-in deterministic scoring is used as a fallback. Only needed if/when you stand up a separate scoring service. |

---

## 🚧 Must change before real launch (production checklist)

1. **`NEXT_PUBLIC_APP_URL`** — swap `localhost:3000` for your real production domain.
2. **Paystack** — submit business KYC (registration docs + bank account) and switch `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` from `sk_test_` / `pk_test_` to live keys. Confirm the webhook URL is set once you're deployed.
3. **Arkesel sender ID** — submit "CIRQUVO" for approval; without it, SMS won't show your brand name to recipients.
4. **Resend** — buy a domain and verify it in Resend (SPF/DKIM records), then update `RESEND_FROM` to use it (e.g. `notifications@cirquvo.com`). Without this, transactional emails can't reach real users.
5. **WhatsApp Cloud API** — resolve the Facebook restriction, complete business portfolio + app setup, generate a **permanent** access token (the current temporary one expires in 24h and must never go live), and complete Meta's App Review + Business Verification before real users can message you.
6. **Google Auth** (optional) — if you decide to enable it later, set up an OAuth client in Google Cloud Console and configure it under Supabase → Authentication → Providers → Google, then flip `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true`.
7. **Flutterwave** (optional) — only fill in if you decide you want it as a second processor.
8. **General** — before go-live, do a full pass replacing any remaining test/sandbox credentials with live ones across Paystack, and double-check all webhook URLs point at your production domain, not `localhost`.

---

## Quick reference — what's live/test right now

- **Live for real use:** Supabase, Mapbox, Sentry, Arkesel (SMS sending works, just with a fallback sender name)
- **Test mode only, won't reach real users yet:** Paystack (test keys), Resend (can only email yourself)
- **Not functional yet:** WhatsApp Cloud API, Flutterwave