# دار العلم للملايين · Dar El Ilm Lilmalayin

A bilingual Next.js bookstore with a Beirut waterfront illustration, a three-dimensional catalogue and an inquiry checkout. The default language is Arabic. English is available through the header and /en. This is a private development build for publisher review.

## Start locally

Use Node.js 24 and npm. From the directory containing package.json run

```sh
npm ci
npm run dev
```

Open http://localhost:3000/ar or http://localhost:3000/en. For a local-only bind add `-- -H 127.0.0.1` to the server command and open the corresponding loopback address. Development and production servers must use separate build directories or run one at a time.

## Try a reader journey

1. Open Al-Mawrid using the cover or the button. Move through eight publications using the arrows, keyboard or a horizontal swipe. Follow the open spread to its title page.
2. Search for 5281006066064. Save the result and switch language. Open the wishlist from the toolbar or the mobile menu.
3. Add a copy, review quantities, then prepare an inquiry. Prices are a historical guide. Stock, edition, delivery and final amount require publisher confirmation.
4. Without a database the server validates the request and returns draft status. A separate link lets the reader review a WhatsApp draft. Sending is the reader’s decision. Newsletter entries require database storage.

## Verification and production build

```sh
npm run check
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

Use a second terminal for browser checks described in TESTING.md. See DATABASE.md for the PostgreSQL migration, environment variables and draft behavior. No provider keys are necessary for a local preview.

## Shareable review files

- Run `npm run preview` to create a self-contained sibling HTML file. Open it in a modern browser with JavaScript enabled. Mobile file viewers may block scripts. The file bundles local artwork, the catalogue and React. It uses hash navigation, local drafts and an external archive link. It cannot write to PostgreSQL.
- Install a Playwright Chromium browser with `npx playwright install chromium`. With the production server running, use `npm run capture` to recreate screenshots and `npm run demo` to render a silent walkthrough with FFmpeg. The movie advances the actual WebGL animation frame by frame and holds selected screens for readability. It is unsuitable for timing benchmarks.
- Set BASE_URL and CHROMIUM_PATH to override defaults. The tools write to the parent directory and replace matching filenames.

## Deployment checklist for an authorized release

Use a Next.js-compatible Node host with Node 24. Install from the lockfile with npm ci, run npm run build, start npm start and set PORT as required. A server runtime is needed for localized routing and the inquiry API. Static export will omit these capabilities. Provision PostgreSQL and run the migration once before accepting requests. Configure DATABASE_URL in the host's private environment. Never put it in public variables or source control.

Confirm the publisher's domain, social links and WhatsApp number. Review rights to the logo, illustration, original covers and historical PDF. Obtain approved current stock, prices, language data, author portraits, biographies and authorized sample pages before claiming availability or publishing them. Have a bilingual editor check the inherited machine-assisted translations. Obtain approved legal text and a consent, retention and deletion process. Configure security headers, TLS, request limits, rate limiting, monitoring and backups. A mail service, fulfillment system and payment provider are separate integrations. No payment credentials or public deployment are included.

## Catalogue maintenance

The supplied source contains 1,730 registry entries, including a legacy demo at index 8 excluded from the shop. Eight genuine title records have supplied front scans. Other listings use typographic nameplates. Preserve the original scans. No back covers, author portraits or sample rights were assumed. The latest shelf uses dated records within the supplied 2025 lists. The bestselling shelf is historical.

Update sources/general.csv and sources/children.csv from the authorized publisher sheets, preserving headers, leading zeroes and codes. Keep sources/ids.json append-only. In a working copy install PyMuPDF, run python import_catalogue.py, review the generated data and supply missing translation pairs. Inspect duplicate code 08515 and compare older PDF fields to current editions. Run npm run check and the browser checks again. Update the editorial selections manually after data review. For a new cover, supply the original and generate its companion .webp thumbnail. The optimization script handles root JPEG files. For nested paths, create the WebP alongside its JPEG.

See DESIGN.md, ARCHITECTURE.md, AGENTS.md, TESTING.md and resource.md for visual rules, implementation, verification and provenance.
