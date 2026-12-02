# aGreen Batch 02 implementation

## Outcome

The existing Next.js application now uses the Allmorrow identity across its public, authentication and workspace surfaces. The production build ran locally with the dedicated mount enabled. The supplied project is a source directory without Git metadata. Git could not resolve a repository root, branch, status or remote at baseline. The change inventory below compares application source and assets to a pre-edit snapshot. No commit or push occurred.

## Design and integration

| Source | Implementation |
| --- | --- |
| Corporate release, public/styles.css | Inter, Helvetica Neue, Segoe UI and Arial stack, #070707 ink, #fafafa white and #bcbcbc silver, 89% / 88rem content measure, .45rem button corners, 3rem minimum button height, .75rem / 1.5rem padding and .18s interaction timing. Light surfaces invert the primary action. Operational components use adaptive neutral tokens. |
| Corporate release, public/allmorrow-navigation-b01.js | The same navigation source is present in the aWork and aRed checkouts. The vendored web component retains the parent menu, keyboard interactions, search and install directory. Corporate links resolve to www.allmorrow.com on a separate product host. The parent logo is served locally. |
| Corporate release, public/aGreen/index.html | Reused the universal footer markup and its scoped rules from public/styles.css. Its product-home link follows the current aGreen mount. |
| Corporate release, public/favicon-rounded.png and allmorrow-app icons | Product mark, favicon, touch and manifest icons use parent artwork. The wordmark pairs the icon with the product name as in aWork. |

The homepage retains **Value, before waste.** and links to Exchange, Rescue and Trade Waste. Auth and onboarding retain their existing forms and Supabase operations in centered layouts. Error, empty, skeleton, form, table, focus and reduced-motion states use the shared styling. Marketplace unavailability has its own error state. Contact submission preserves its form reference across the asynchronous response.

## Routes and application shell

- Public surfaces include home, marketplace and listing detail, about, contact, privacy, terms, trace, offline and missing records. Metadata, forms and the product navigation use the new name.
- Authentication includes sign-in, registration, password recovery/reset, callback, entry and organization onboarding. Workspace and operations screens retain their existing route structure. The request layer keeps the requested protected destination through sign-in.
- In standalone display mode, a compact product bar and a dedicated navigation rail or mobile bar provide Home, Explore, List, Orders and Account. A native dialog exposes secondary modules, including Exchange, Rescue, Trade Waste, Offers, Logistics and Notifications. Theme selection persists under `agreen.theme`. Mobile navigation uses safe-area insets.
- Existing Next links and router methods handle internal navigation. Raw browser requests, downloads, selected redirects, icons and callbacks use the application mount. Set `NEXT_PUBLIC_AGREEN_MOUNT=true` at build and start for the dedicated mount. Leaving it unset retains the existing root-hosted configuration. The production host and OAuth redirect allowlist still need verification at deployment.
- Mounted browser, server and proxy clients share an aGreen-specific Supabase cookie name and path. The existing root-hosted mode retains its original session configuration.
- Payment, offer, listing, logistics and organization operations continue using the existing service and database code. The snapshot comparison found no changes to database table names, RPC names, provider API host strings or status-equality predicates in existing TypeScript files.

## Worker and installation

The manifest identifies `/aGreen/` as its scope and opens `/aGreen/dashboard`. Registration requires both the mounted build and explicit `NEXT_PUBLIC_ENABLE_AGREEN_WORKER=true`. It is off by default. The worker precaches a single static offline document without credentials. It does not write navigation, API, authenticated or payment responses into Cache Storage. Scoped cleanup removes only obsolete aGreen public caches. A previous root installation receiving this worker retires its own legacy cache and registration. Development no longer unregisters workers across the origin. API responses receive private, no-store headers.

## Verification

| Check | Baseline | Batch 02 result |
| --- | --- | --- |
| TypeScript | Two errors reading email_confirmed_at on the workspace user type | Passed after aligning the declared type with the Supabase user field |
| Production build | Compilation succeeded, then typechecking failed | Passed with the aGreen mount. Generated 78 static pages. Route manifest basePath verified as /aGreen |
| Automated tests | Four passed outside the Windows sandbox. Inside, the tsx runner failed during OS user lookup | Seven passed, including matching, rescue urgency, webhook signatures, payment references and three worker isolation/privacy tests |
| Lint | No configured lint command | No lint result available |
| Chromium viewport sweep | No baseline visual suite supplied | Seven routes at 320, 375, 390, 430, 768, 1024, 1440 and 1920 pixels. All 56 combinations passed the document-overflow, loaded-image and rendered legacy-text checks |
| Browser behavior | | Verified theme persistence after reload, modal dismissal with Escape, corporate search destination, mobile product menu, install-directory link, recovery mismatch feedback, contact success/reset with a local mock, and sign-in error recovery with an intercepted auth request |
| Installed foundation | | Emulated standalone mode across all eight widths. Verified five primary destinations, hidden corporate chrome and viewport containment |
| Route and privacy probes | | Anonymous dashboard, Trade Waste and new-listing requests redirected to scoped sign-in with their requested destinations. Manifest, worker, offline HTML and app icon returned 200. Anonymous account export returned 401 with private, no-store |

The responsive sweep covered home, sign-in, sign-up, forgot-password, reset-password, marketplace and contact. An early run exposed an ineffective mount setting in the Windows script shell. Another exposed Contact grid overflow. Both were corrected and the full sweep repeated. Screenshots are local browser captures. The aWork reference uses its built homepage. The aRed reference uses its corporate product page and the navigation component from its application repository.

## Remaining identifiers and verification limits

- Package names, service/deployment names, historical migration files, existing media filenames and internal CSS class names retain technical identifiers. Payment provider source metadata and the fallback approved SMS sender remain compatible. New email, WhatsApp and SMS notification copy uses aGreen.
- The account-deletion endpoint also accepts its previous confirmation phrase for cached clients. The current UI displays the new phrase. A known legacy learning-card sentence is mapped at display time. Historical messages, user-authored data and provider-side templates were not rewritten.
- Authenticated onboarding, organization dashboards, live OAuth/email/SMS delivery, orders, real checkout, supplier settlement, admin permissions and live provider callbacks were not exercised end to end with a test account. Browser mocks verify UI behavior only. No database migrations, external messages or payment transactions ran.
- Physical Android Back behavior, APK signing, installation on a real device, production routing and hosted cache behavior remain unverified. Worker registration stays opt-in for the dedicated PWA batch.
- The existing Sentry disableLogger deprecation warning remains. A Git checkout and confirmed remote are required to reconcile this source with main and publish a commit.

## Screenshots

- [dark signin](batch02-screenshots/dark-signin.png)
- [home desktop](batch02-screenshots/home-desktop.png)
- [installed signin](batch02-screenshots/installed-signin.png)
- [marketplace mobile](batch02-screenshots/marketplace-mobile.png)
- [reference allmorrow](batch02-screenshots/reference-allmorrow.png)
- [reference ared](batch02-screenshots/reference-ared.png)
- [reference awork](batch02-screenshots/reference-awork.png)
- [signin mobile](batch02-screenshots/signin-mobile.png)

## Changed application files

The inventory excludes generated TypeScript and Next.js build output. This report and the screenshots above are the documentation artifacts.

- `apps/web/app/(workspace)/city/page.tsx`
- `apps/web/app/(workspace)/collector/page.tsx`
- `apps/web/app/(workspace)/dashboard/page.tsx`
- `apps/web/app/(workspace)/demand/page.tsx`
- `apps/web/app/(workspace)/events/page.tsx`
- `apps/web/app/(workspace)/exchange/new/page.tsx`
- `apps/web/app/(workspace)/exchange/page.tsx`
- `apps/web/app/(workspace)/hubs/page.tsx`
- `apps/web/app/(workspace)/impact/page.tsx`
- `apps/web/app/(workspace)/infrastructure/page.tsx`
- `apps/web/app/(workspace)/learn/page.tsx`
- `apps/web/app/(workspace)/listings/[id]/page.tsx`
- `apps/web/app/(workspace)/matches/page.tsx`
- `apps/web/app/(workspace)/missions/page.tsx`
- `apps/web/app/(workspace)/move/[id]/page.tsx`
- `apps/web/app/(workspace)/move/page.tsx`
- `apps/web/app/(workspace)/notifications/open/route.ts`
- `apps/web/app/(workspace)/orders/[id]/page.tsx`
- `apps/web/app/(workspace)/orders/offers/[id]/page.tsx`
- `apps/web/app/(workspace)/organization/page.tsx`
- `apps/web/app/(workspace)/producer/page.tsx`
- `apps/web/app/(workspace)/rescue/new/page.tsx`
- `apps/web/app/(workspace)/rescue/page.tsx`
- `apps/web/app/(workspace)/settings/page.tsx`
- `apps/web/app/(workspace)/trace-center/page.tsx`
- `apps/web/app/(workspace)/wallet/page.tsx`
- `apps/web/app/about/page.tsx`
- `apps/web/app/admin/actions.ts`
- `apps/web/app/admin/page.tsx`
- `apps/web/app/admin/team/page.tsx`
- `apps/web/app/api/account/delete/route.ts`
- `apps/web/app/api/account/export/route.ts`
- `apps/web/app/api/admin/organizations/route.ts`
- `apps/web/app/api/admin/settlements/route.ts`
- `apps/web/app/api/admin/team/route.ts`
- `apps/web/app/api/contact/route.ts`
- `apps/web/app/api/impact/export/route.ts`
- `apps/web/app/api/listings/[id]/route.ts`
- `apps/web/app/api/onboarding/route.ts`
- `apps/web/app/api/orders/[id]/cancel/route.ts`
- `apps/web/app/api/organization/members/route.ts`
- `apps/web/app/api/payments/initialize/route.ts`
- `apps/web/app/api/webhooks/whatsapp/route.ts`
- `apps/web/app/auth/callback/route.ts`
- `apps/web/app/contact/page.tsx`
- `apps/web/app/corporate-footer.css`
- `apps/web/app/design.css`
- `apps/web/app/entry/page.tsx`
- `apps/web/app/favicon.ico`
- `apps/web/app/forgot-password/page.tsx`
- `apps/web/app/global-error.tsx`
- `apps/web/app/globals.css`
- `apps/web/app/layout.tsx`
- `apps/web/app/loading.tsx`
- `apps/web/app/manifest.ts`
- `apps/web/app/marketplace/[id]/page.tsx`
- `apps/web/app/marketplace/page.tsx`
- `apps/web/app/not-found.tsx`
- `apps/web/app/offline/page.tsx`
- `apps/web/app/onboarding/onboarding.css`
- `apps/web/app/onboarding/page.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/payments/callback/route.ts`
- `apps/web/app/privacy/page.tsx`
- `apps/web/app/reset-password/page.tsx`
- `apps/web/app/signin/page.tsx`
- `apps/web/app/signup/page.tsx`
- `apps/web/app/terms/page.tsx`
- `apps/web/app/trace/[token]/page.tsx`
- `apps/web/components/AdminShell.tsx`
- `apps/web/components/AuthPanel.tsx`
- `apps/web/components/Brand.tsx`
- `apps/web/components/EmptyState.tsx`
- `apps/web/components/Footer.tsx`
- `apps/web/components/forms/AcceptOfferButton.tsx`
- `apps/web/components/forms/AdminActions.tsx`
- `apps/web/components/forms/AuthForms.tsx`
- `apps/web/components/forms/CancelOrderButton.tsx`
- `apps/web/components/forms/CompleteOrderButton.tsx`
- `apps/web/components/forms/ContactForm.tsx`
- `apps/web/components/forms/DataControls.tsx`
- `apps/web/components/forms/DemandForm.tsx`
- `apps/web/components/forms/DisputeForm.tsx`
- `apps/web/components/forms/InviteMemberForm.tsx`
- `apps/web/components/forms/ListingActions.tsx`
- `apps/web/components/forms/ListingEditForm.tsx`
- `apps/web/components/forms/ListingForm.tsx`
- `apps/web/components/forms/LogisticsQuoteForm.tsx`
- `apps/web/components/forms/NotificationActions.tsx`
- `apps/web/components/forms/OfferForm.tsx`
- `apps/web/components/forms/OnboardingForm.tsx`
- `apps/web/components/forms/OrganizationForm.tsx`
- `apps/web/components/forms/PaymentButton.tsx`
- `apps/web/components/forms/PayoutAccountForm.tsx`
- `apps/web/components/forms/PlatformTeamAccessForm.tsx`
- `apps/web/components/forms/QuoteDecisionButton.tsx`
- `apps/web/components/forms/SettingsForm.tsx`
- `apps/web/components/forms/SettlementAction.tsx`
- `apps/web/components/forms/ShipmentUpdateForm.tsx`
- `apps/web/components/forms/SignOutButton.tsx`
- `apps/web/components/MarketplaceFilters.tsx`
- `apps/web/components/Nav.tsx`
- `apps/web/components/PwaRegister.tsx`
- `apps/web/components/WorkspaceShell.tsx`
- `apps/web/lib/app-path.ts`
- `apps/web/lib/client-uploads.ts`
- `apps/web/lib/env.ts`
- `apps/web/lib/matching.ts`
- `apps/web/lib/notify.ts`
- `apps/web/lib/persona.ts`
- `apps/web/lib/providers/payments.ts`
- `apps/web/lib/supabase/client.ts`
- `apps/web/lib/supabase/proxy.ts`
- `apps/web/lib/supabase/server.ts`
- `apps/web/lib/types.ts`
- `apps/web/next.config.ts`
- `apps/web/public/allmorrow-navigation-logo.png`
- `apps/web/public/allmorrow-navigation.js`
- `apps/web/public/apple-touch-icon.png`
- `apps/web/public/favicon.ico`
- `apps/web/public/favicon.png`
- `apps/web/public/icon-192.png`
- `apps/web/public/icon-512.png`
- `apps/web/public/icon.svg`
- `apps/web/public/offline.html`
- `apps/web/public/sw.js`
- `apps/web/tests/agreen-worker.test.ts`
- `services/intelligence/app/main.py`
