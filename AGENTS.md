# Maintaining Dar El Ilm Lilmalayin

Read README.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, TESTING.md and resource.md before changing the site. Check node_modules/next/dist/docs for the installed framework. Keep TypeScript strict.

1. Preserve Arabic as the first locale, both document directions, selected book, filters, wishlist, bag quantities, saved locale and legacy bookmarks. Translate visible and assistive text together. Keep Arabic letter spacing natural. Leave printed artwork unchanged.
2. Maintain the original circular mark and panoramic book scene. Keep the cover large on 390px phones. Keep shopping out of the hero. Preserve swipe, keyboard focus, touch controls, motion preferences and a no-WebGL path.
3. Use semantic palette variables, editorial type and measured spacing. Avoid introducing generic card dashboards, decorative pills, neon gradients, repeated marketing blocks or arbitrary motion. Use Card and Binding consistently. Prefer CSS modules for new features.
4. Keep source IDs append-only. Preserve leading zeros and check duplicate code 08515. Quarantine demo records. No invented prices, rankings, author details or editions. Mark translations and draft policies. Document source URLs, permissions and missing data. Retain all official destinations.
5. Keep browser preferences and private database credentials separate. Validate all write payloads on the server. No payment, external messaging, destructive migration or public release without authorization.
6. Run the documented checks after changes. Inspect both languages at all eight target widths, long titles, the children’s catalogue, author search, menu focus, book selection, filter persistence, quantity edits and inquiry validation. Regenerate previews after changes. Exclude credentials, build trees, caches and installed packages from delivery.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
