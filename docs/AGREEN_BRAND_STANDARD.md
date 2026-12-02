# aGreen brand standard

aGreen is a native Allmorrow product. Its principal tagline is **Value, before waste.** Its public address is **https://www.allmorrow.com/aGreen**. This standard governs the public website, installed PWA and Android APK from Batch 01 onward.

## Corporate identity

Use the Allmorrow corporate website as the source for typography, design tokens, spacing, buttons, visual hierarchy and universal navigation. Use aWork and aRed as primary references for integrating those assets into a product. In the sibling checkouts, aWork’s `app/components/header.tsx` shows the parent favicon paired with the product name. Both aWork’s `app/components/allmorrow-footer.tsx` and aRed’s `apps/web/components/allmorrow-footer.tsx` show the universal footer and cross-product destinations.

- Reuse the actual parent assets and styles. Pair the approved universal Allmorrow favicon with the name **aGreen** using the established product wordmark architecture. A separate aGreen logo system is outside the standard.
- Use black, white, silver and neutral greys throughout. Retire CIRQUVO forest green, turquoise, banana, coral and mint, including in controls, icons and interaction states. Communicate status through text and consistent SVG icons so it remains legible in monochrome. Use SVGs for interface icons and reserve emoji for user content.
- Follow the parent’s editorial hierarchy and spacing rhythm. Avoid generic SaaS templates, excessive gradients, heavy shadows, oversized cards and decorative clutter.

## Public website

Integrate the actual universal Allmorrow header and footer with their styles, responsive behavior and cross-product links. Preserve the public address and the casing of aGreen in navigation. Use “Value, before waste.” as the principal tagline.

Give each page a clear reading order, intentional whitespace, refined parent typography and responsive imagery. Ground copy in working capabilities such as listing perishable surplus or reusable materials, making offers and coordinating movement. Verify the corresponding product flow before publishing a claim. Every link, menu, button and form must perform its stated action.

## Installed PWA and Android APK

Use a dedicated application shell in installed mode. Omit the full corporate website header and footer. Carry the parent typography, wordmark and monochrome controls into a restrained, native-feeling workspace.

- Default to light mode on first use. Provide fully supported dark mode and restore the user’s selected theme on relaunch. Ensure text, icons, controls and focus indicators remain legible in both themes.
- Provide dedicated mobile bottom navigation and adapt the workspace for tablet and desktop. Respect safe-area insets and keep controls reachable by touch. Support hardware Back through the current flow and deep links to their intended screens.
- Build responsive marketplace, listing, order, offer, logistics and account screens. Use loading skeletons that reflect the pending content, empty states that explain what can happen next, clear errors and accessible keyboard, focus, pressed and disabled states.
- Explain offline availability at the point of use. If an action requires a connection, preserve an accurate transaction state and give the user a way to resume when online.
- Isolate aGreen’s app scope, service worker and storage from sibling products on the shared origin. Cache only explicitly public resources. Never cache sensitive financial or authenticated user data. Scope cache cleanup to aGreen-owned keys.

## Acceptance in subsequent batches

For each affected surface, verify the requirements through its normal entry points. Record the reference implementation used and the result of the relevant checks in the batch verification notes.

| Surface | Acceptance check |
| --- | --- |
| Public website | Open the public aGreen route at narrow and wide widths. Compare typography, wordmark, controls, header and footer with the corporate implementation. Follow cross-product links and complete each changed interaction. |
| Installed application | Launch the PWA and APK. Check the app shell, mobile navigation and safe areas. Open a deep link, use hardware Back on Android, switch themes and relaunch. Exercise the changed screen at mobile, tablet and desktop widths where supported. |
| Workflow states | Exercise loading, empty, error and offline paths. Check touch and keyboard access and confirm that each outcome is understandable in light and dark mode. |
| Isolation and privacy | Inspect worker scope, cache entries and storage ownership after public and signed-in use. Verify that private responses cannot be replayed offline and that aGreen cache cleanup leaves sibling products intact. |

Prioritize working flows, usability, performance, visual refinement and consistency with aWork and aRed in each implementation decision.
