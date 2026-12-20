# Verification report · 18 December 2026

Local production build using Node 24.24, Next.js 16.5.2 with Webpack, TypeScript strict mode and headless Chromium 158 with software WebGL. The test server was bound to 127.0.0.1. See tests/README.md for replication and manual follow-up.

| Command or check | Result |
| --- | --- |
| npm run typecheck | Passed |
| npm run lint | Passed for app, database, tests and tools |
| npm run check | 1,730 bilingual source entries checked for text presence, script and IDs. The storefront excludes one demo. This test does not establish editorial accuracy. |
| npm test | Four of four passed, including field rules and registry collisions |
| npm run build | Production build passed |
| npx playwright test | Twelve of twelve passed in 17.2 seconds |
| npm run capture | Twenty images captured across both languages including book movement, details, authors, catalogues and cart |
| npm run preview and node tools/check-preview.mjs | Standalone HTML passed at 1440px with WebGL and 390px with reduced motion. No external HTTP requests during tested interactions. |
| Earlier PostgreSQL prototype (superseded) | The review build no longer uses a database; see README.md and the browser-local workspace tests. |

## Journeys and visual review

The browser suite covers Arabic default and persisted English, keyboard opening and selection, mobile menu and escape, reduced motion without WebGL, ISBN search and wishlist persistence, Arabic spelling variants, sort and filter URLs, author navigation, basket quantities, checkout validation, invalid API payloads, editorial links, missing titles, swipe and locale continuity. Width checks covered both languages at 320, 360, 390, 430, 768, 1024, 1440 and 1920 pixels on home, catalogue and a long product title.

1. Reviewed the book at rest, mid-turn and open. Kept the scenic artwork unobstructed, the shadow above the stone ledge and the caption controls outside the image. Inspected simulated desktop and mobile bindings.
2. Reviewed the first production captures. Corrected English overflow at 320px, changed the mobile menu to an edge drawer and adjusted the panorama crop to reveal the Beirut architecture. Compressed the narrow waterfront, logo and shelf images and deferred the canvas on touch devices.
3. Inspected the narrow directory, news, store, empty cart, missing page and detail layouts. Increased the narrow sort field width. Refined the mobile transition from the poster to the animated book and deferred search-key work. Rebuilt and repeated automated tests.

## Lighthouse mobile

Lighthouse 13.9.0 ran three times for each localized homepage with simulated mobile throttling. Each row is a single lab run. The first pair used fresh local server processes. Subsequent audits shared one local server. The initial design before optimization scored 42 in Arabic and 40 in English for performance.

| Locale | Run | Performance | Accessibility | Best practices | SEO | LCP seconds | CLS | Blocking ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ar | 1 | 62 | 100 | 100 | 100 | 5.042 | 0.00715 | 772 |
| ar | 2 | 92 | 100 | 100 | 100 | 2.335 | 0.00804 | 308 |
| ar | 3 | 66 | 100 | 100 | 100 | 5.039 | 0.00261 | 581 |
| en | 1 | 94 | 100 | 100 | 100 | 2.334 | 0.01227 | 228 |
| en | 2 | 72 | 100 | 100 | 100 | 4.446 | 0.00864 | 515 |
| en | 3 | 82 | 100 | 100 | 100 | 2.338 | 0.00878 | 635 |

Median performance was 66 in Arabic and 82 in English. Median LCP was 5.04 seconds in Arabic and 2.34 seconds in English. The 90 performance and 2.5 second LCP goals were not consistently met. CLS stayed below 0.1. Local results varied with CPU contention. Scores are homepage lab observations. No field INP data was available. Selected Lighthouse results are in audits/.

The next performance priority is splitting the bilingual catalogue snapshot away from the home client bundle and serving paginated results. Retest on representative physical phones and measure INP only after an authorized release.

## Scope limits

No public deployment, live payments, real emails or WhatsApp messages were used. Physical iOS and Android, assistive technology, live external stores, real fulfillment and production database infrastructure remain unverified. The reduced-motion and blocked WebGL test used both settings together. A Three.js clock deprecation warning from the renderer and a Node module-format warning in the unit test did not block the run. Automated accessibility checks require complementary human review.

## Cover update

Recovered 328 single-image/code matches from the publisher’s 2018 catalogue. Checked sample imagery visually. The offline browser check verifies a recovered detail cover in both locales, a supplied scan, the unavailable-cover binding and all 328 embedded assets. Existing offline journeys passed at 1440px and 390px. Historical art is identified on details and the source manifest records page and code. Individual edition matches still require publisher review.

## Animated hero swipe

The hero track follows pointer displacement on touch and mouse, with a 340 ms settle to the next or previous title. Short drags settle back. Vertical gestures remain native scrolling. RTL reverses the direction of next and previous. Arrow and keyboard navigation use the same transition. The reduced-motion preference bypasses animated settling. The standalone checks in tools/check-swipe.mjs passed simulated touch drags in English and Arabic, in-progress track displacement, opened-book selection, desktop mouse drag and reduced motion. The existing offline preview suite passed again in both widths.

## Opening cover and checkout wrap verification

The opening cover is the only overlay (one `.cover` element) and the header behind it has the same background before and after it opens. The Playwright suite checks both, the 15-minute replay, `?loading`, and reduced motion. The checkout test checks the full-screen wrap, the skip, the reduced-motion receipt and focus. Any frame of the 3D wrap can be reproduced by setting `window.__parcelFreeze` to a time in seconds. The notes below describe the earlier opening.

## Cinematic intro verification (earlier opening)

The opening is rendered before hydration activates the interactive hero. The session marker shares replay suppression across locales and tabs, and the existing diagnostic URL can replay the animation. The 13-case browser suite passed, including the first-frame order, repeat navigation, deep-linked selection, reduced motion, swipe and all eight responsive widths in both languages. The regenerated standalone preview passed at 1440px and 390px, with animated English and Arabic touch swipes, mouse dragging, and reduced-motion selection.

A separate 390px Chromium check with 4× CPU throttling and approximately 1.6 Mbps network emulation observed no horizontal overflow. The final LCP entries were about 5.18 seconds in Arabic and 2.55 seconds in English; observed layout shift totals were approximately 0.012 in each locale. These are single local runs, not Lighthouse medians. The 2.5-second target is still unmet, particularly in Arabic, and representative physical mobile devices remain unverified.
The capture script regenerated twenty review JPEGs. Its first Arabic desktop capture reported a WebGL readiness timeout under software rendering and used the static fallback; later browser interaction tests still passed. A bounded image-decode wait prevents an offscreen lazy image from stalling the capture process.
