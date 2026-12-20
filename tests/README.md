# Reader journeys

Use Node 24. From the project root, install dependencies, run the static checks and start an optimized server.

```sh
npm ci
npm run check
node --test tests/unit.mjs
npm run build
npm start
```

Run the browser suite from another terminal in that same directory.

```sh
npx playwright install chromium
npx playwright test
node tests/capture.mjs
```

- The server defaults to http://localhost:3000. Set `BASE_URL` for a different local port.
- Set `CHROMIUM_PATH` to an existing Chromium binary to override browser discovery.
- Set `SCREENSHOT_DIR` to choose a capture folder. The default is `../proof`. Existing screenshots with matching names will be replaced.
- The capture script records both full pages and the first viewport. Its mid-turn frame is timing-dependent. Inspect the opening manually when GPU speed varies.
- The hero test requires WebGL2. A separate journey disables it and requests reduced motion.
- Checkout tests place fictional cash-on-delivery orders in the browser-local workspace, check totals, localized digits, stock changes, tracking and the PDF invoice. `concurrency.spec.ts` submits from two tabs and the origin guard. Server tests send deliberately invalid data to the demo command route. No test sends email or WhatsApp or starts a payment.

## Mobile audit

With Chrome installed and the production server running, repeat the audit for both languages.

```sh
npx lighthouse@13.9.0 http://localhost:3000/ar --only-categories=performance,accessibility,best-practices,seo --output=html --output-path=../audit-ar.html
npx lighthouse@13.9.0 http://localhost:3000/en --only-categories=performance,accessibility,best-practices,seo --output=html --output-path=../audit-en.html
```

Lighthouse uses simulated throttling by default. GPU drivers and thermal conditions affect WebGL results. Compare multiple runs on the same machine. For INP collect real interaction data after a separately authorized deployment.

## Manual checks

- In iOS Safari and Android Chrome, try a diagonal swipe on the book, a vertical scroll and a deliberate horizontal swipe. Only the horizontal gesture should turn the selection.
- With VoiceOver or TalkBack, confirm language, author pronunciation, section order and dialog focus return.
- Use a physical keyboard to browse in both directions. Confirm active focus remains visible at 200% zoom.
- Open one child title, a long title and a dictionary. Check printed artwork, source attribution and edition metadata against the publisher's sheet.
- Review legal drafts, prices, image permissions and checkout copy with the publisher before launch.
