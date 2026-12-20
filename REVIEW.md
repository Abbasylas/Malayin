# Publisher review build

A private, zero-cost review of Dar El Ilm Lilmalayin. Every purchase, customer, notification and administrator change is a **simulation** stored in the current browser only.

## What reviewers can do

1. Browse in Arabic or English, open and switch the featured books.
2. Add books to the cart, check out as a guest or with the demo customer account, choose Beirut (USD 3) or other Lebanon (USD 5) delivery, cash on delivery (simulated), accept the draft policies and place an order.
3. See the confirmation, download the bilingual PDF invoice and follow the tracking timeline.
4. Sign in to the administration page (`/ar/admin` or `/en/admin`) in the same browser to advance order statuses, resolve cancellation and return requests, edit prices, stock and copy, and reset the demo.

## Credentials

| Role | How |
| --- | --- |
| Administrator | One shared user name (`DEMO_ADMIN_USER`, default `malayin`) and password (`DEMO_ADMIN_PASSWORD`) from environment variables (preview scope). Sent privately; never committed. |
| Customer | The demo account is shown on the account page. Registration accepts fictional details only. |
| Private preview link | Vercel Deployment Protection. Distinct from the administrator password. |

Local development defaults: user `malayin`, password `review-local` (only when `VERCEL` is unset).

## Data boundaries

- The source catalogue (1,729 titles, IDs and covers) is bundled and never modified. Demo stock, prices, content and orders are overlays in the browser workspace.
- No database, object storage, email, WhatsApp or payment provider is connected. `DATABASE_URL` is not required.
- Another browser or device starts from the seed. Incognito starts from the seed.
- Browser storage is a replaceable adapter. A future publisher database can implement the same commands in `app/demo/domain.ts`.

## Environment variables (Vercel, Preview scope)

| Name | Purpose |
| --- | --- |
| `DEMO_ADMIN_USER` | Administrator user name (optional, default `malayin`) |
| `DEMO_ADMIN_PASSWORD` | Administrator sign-in secret |
| `DEMO_SESSION_SECRET` | Random 32+ character string that signs the expiring admin cookie |

## Deploying

1. Push the `mvp/publisher-review` branch to GitHub (`Abbasylas/Malayin`). Do not merge to `main` before the review is accepted.
2. Import the repository in the user's Vercel account on the free Hobby plan (confirm it qualifies as a private, non-commercial prototype; stop before any paid plan).
3. Set Node.js 24.x, add the two variables above for Preview, and leave Deployment Protection on (Standard Protection or Vercel Authentication).
4. Share the stable branch URL privately. The footer shows the build commit.
5. Pages send `X-Robots-Tag: noindex` and `robots.txt` disallows all crawling.

## Checks

```
npm run typecheck && npm run lint && npm run check && npm test && npm run build
BASE_URL=http://localhost:PORT npx playwright test
```
