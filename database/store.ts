import { pgTable, varchar, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type Title = { i: number; code: string; title: string; quantity: number };
const common = () => ({
  locale: varchar("locale", { length: 2 }).notNull(),
  created: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
const readers = pgTable("reading_list_requests", {
  email: varchar("email", { length: 254 }).primaryKey(),
  ...common(),
});
const inquiries = pgTable("book_inquiries", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 254 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  titles: jsonb("titles").$type<Title[]>().notNull(),
  ...common(),
});

let pool: Pool | undefined;
export async function record(request: {
  locale: string;
  email: string;
  details?: { name: string; city: string; titles: Title[] };
}) {
  if (!process.env.DATABASE_URL) return "draft";
  pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 4000,
    statement_timeout: 4000,
  });
  const db = drizzle(pool);
  const { locale, email, details } = request;
  if (details) await db.insert(inquiries).values({ locale, email, ...details });
  else await db.insert(readers).values({ email, locale }).onConflictDoNothing();
  return "saved";
}
