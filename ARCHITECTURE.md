# Application map

## Requests and rendering

Next.js App Router uses app/[locale]/layout.tsx to put the correct language and direction on the document. The optional catch-all page validates the locale, route and record on the server. It generates localized metadata and preloads the responsive waterfront for home. The root redirect reads the language cookie, with Arabic as the default. The same segment supplies loading, failure and missing-page boundaries.

Store.tsx owns the client shell, hero, menus, language switcher, shelves and footer. Shared.tsx provides the listing presentation and cart and wishlist context. The shell renders initial HTML on the server. Browser-only preferences load after hydration. This project intentionally ships a local catalogue snapshot to support instant bilingual filtering and the offline edition. That adds to JavaScript transfer cost. For a significantly larger collection, move indexing, paging and facet counts to a server search endpoint and keep the shareable preview as a separate export.

## Data and navigation

- data.ts builds a stable index from sources/catalogue.json. Source codes may repeat across editions. Numeric route indices refer to the append-only registry. Editorial pairs use Arabic at position zero and English at one. Missing publication facts remain unavailable.
- Catalog.tsx is split from the initial shell. It builds normalized bilingual search keys, subject and author directories and filters. The URL stores the query, facets, sort, pagination and presentation. The native history API keeps changes local to the current listing. Hero parameters volume and spread preserve selection across locales. Legacy hash bookmarks are translated by the shell.
- Commerce.tsx renders products, checkout, the bag, wishlist and newsletter. The public API validates input, resolves the authoritative book codes and refuses demo entries. database/store.ts defines the Drizzle schema. PostgreSQL stores inquiry snapshots and unique newsletter signups. There is no customer login or cross-device synchronization.
- Editorial.tsx holds the bilingual timeline, news, official references and draft policies. resource.md records the sources.

## Book scene

Volume.tsx provides a layered still, an HTML hit target, a WebGL2 capability check and an error boundary. The Three.js renderer is dynamically imported through React Three Fiber. VolumeScene.tsx uses a demand-driven render loop and limits pixel ratio to 1.9. Each leaf has 44 longitudinal strips and eight rows. A varying tangent angle preserves strip lengths, delays the fore-edge and bends the corner. The block redistributes between boards as the cover turns. A perspective camera and a scaled, recentered group keep the opening inside the viewport. Directional and ambient light shade the boards. The soft shadows are texture projections. VolumeTextures.ts generates binding, paper, endpaper and catalogue surfaces from local images, fonts and localized text. This is an authored paper model without a rigid-body solver.

## Assets and tools

The desktop illustration is served from public/beirut.webp. The compact waterfront and thumbnail files are created by tools/optimize.mjs. tools/poster.mjs captures the first pose in WebGL from the running server. Run it only when the opening model changes. Original scans stay intact for zoom and WebGL. The preview bundler in tools/preview.mjs uses esbuild and PostCSS with local adapters for images, routes, links and draft forms. The HTML has no Next.js server dependency.

## Imprint and carousel

The route loading boundary paints the publisher imprint or a static waterfront pose while the homepage streams. The homepage renders its cinematic layer in HTML. A small inline script sets the session marker and activates the bounded CSS reveal before hydration. Use ?loading=1 to replay. Pointer or keyboard input interrupts the reveal, and reduced motion goes directly to the hero. The static preview uses the same reveal and has no database.

The carousel uses transparent WebP frames captured from VolumeScene. To refresh them, build the preview, run CHROMIUM_PATH=/path/to/chromium node tools/poses.mjs and rebuild the preview. The animated hinge still uses the live scene. Language selection updates the document direction, cookie, route and provider in place.
