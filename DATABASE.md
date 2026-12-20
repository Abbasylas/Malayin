# Inquiry storage

Local mode requires no configuration. The storefront loads its catalogue from the bundled JSON snapshot. Cart and saved titles use browser storage. The checkout prepares a draft that visitors can edit and send through WhatsApp. The app never sends a WhatsApp message. No account, payment or stock reservation is involved. The newsletter explicitly reports unavailable persistence in draft mode.

## Enable recording

Use PostgreSQL 14 or later. Create a separate database, copy .env.example to .env.local and give DATABASE_URL a private connection string. Supply that same variable to your terminal when running psql, as psql does not load .env.local by itself.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/001_requests.sql
npm run dev
```

The migration runs in a transaction. Use a migration role for schema changes and a restricted application role with INSERT access on the two tables. The Node route uses Drizzle and a small pg pool. Use a pooled URL with certificate verification for hosted PostgreSQL and keep the URL server-side.

POST /api/inquiries accepts JSON. Both kinds require locale (ar or en) and email. The newsletter kind deduplicates email addresses. The inquiry kind requires name, city and bag, a mapping from catalogue index to positive quantity up to 99 for at most 100 titles. The server resolves titles and codes from the catalogue, preserving them in JSONB even if later imports change. Prices are not accepted. A successful request returns status saved with storage enabled and draft otherwise. A failed database write returns HTTP 503. The UI keeps the basket available. Repeated inquiries create separate records.

Review requests with an authorized internal process. Before launch add edge request size and rate limits, retention and deletion procedures, approved privacy and consent copy, encrypted backups, staff access controls and double opt-in email delivery with unsubscribe handling. No mail provider, order manager or payment gateway is enabled.
