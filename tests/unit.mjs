// Run using node --test tests/unit.mjs on Node 24
import { test } from "node:test";
import assert from "node:assert/strict";
import { validEmail, validLine } from "../app/validation.ts";
import { heroReducer as R, initialHero, visualOpen } from "../app/heroMachine.ts";
import books from "../sources/catalogue.json" with { type: "json" };
import ids from "../sources/ids.json" with { type: "json" };
import editorial from "../sources/editorial.json" with { type: "json" };

test("Names and cities accept Arabic script, reject extra lines and enforce field length", () => {
  for (const s of ["عارف سليمان", "بيروت", "Émile", "A".repeat(100)])
    assert.equal(validLine(s), true);
  for (const s of [
    null,
    1,
    {},
    "",
    " a ",
    "Beirut\rNew city",
    "أحمد\nمحمد",
    "A".repeat(101),
  ])
    assert.equal(validLine(s), false);
});
test("Email accepts plus addressing and rejects malformed or oversized values", () => {
  assert.equal(validEmail("books+support@example.org"), true);
  for (const s of [
    null,
    {},
    "",
    "@.com",
    "a@@test.com",
    "reader@example",
    "has space@example.org",
    "a".repeat(255) + "@test.org",
  ])
    assert.equal(validEmail(s), false);
});
test("Publisher code 08515 resolves to two distinct editions", () => {
  const general = books[ids.indexOf("08515")];
  const youth = books[ids.indexOf("08515-junior")];
  assert.equal(general.code, youth.code);
  assert.notEqual(general.title, youth.title);
  assert.equal(youth.isbn, "9789953985152");
  assert.equal(general.generalPrice, "4.5");
  assert.equal(youth.juniorPrice, "4.5");
});
test("A missing publisher code is explicitly marked as a demonstration entry", () => {
  for (const [i] of editorial.books.entries()) {
    const entry = books[i];
    assert.equal(!entry.code, !!entry.demo);
    assert.ok(Number.isFinite(entry.price) && entry.price >= 0);
  }
});

const req = (s, action, instant) => R(s, { type: "request", action, instant });
test("Hero: committed book changes only when the switch settles", () => {
  let s = req(initialHero(0, false, 8), { type: "next", step: 1 });
  assert.equal(s.pos, 0);
  assert.equal(s.active.to.pos, 1);
  s = R(s, { type: "settle", version: s.active.version });
  assert.equal(s.pos, 1);
  assert.equal(s.active, null);
});
test("Hero: repeated Next during a switch yields one extra switch from the destination", () => {
  let s = req(initialHero(0, false, 8), { type: "next", step: 1 });
  s = req(s, { type: "next", step: 1 });
  s = req(s, { type: "next", step: 1 });
  s = R(s, { type: "settle", version: s.active.version });
  assert.equal(s.pos, 1);
  assert.equal(s.active.to.pos, 2);
  s = R(s, { type: "settle", version: s.active.version });
  assert.equal(s.pos, 2);
  assert.equal(s.pending, null);
});
test("Hero: Escape during a switch of an open book closes the destination afterwards", () => {
  let s = req(initialHero(0, true, 8), { type: "next", step: -1 });
  s = req(s, { type: "close" });
  s = R(s, { type: "settle", version: s.active.version });
  assert.equal(s.pos, 7);
  assert.equal(s.active.kind, "close");
  s = R(s, { type: "settle", version: s.active.version });
  assert.deepEqual([s.pos, s.open], [7, false]);
});
test("Hero: a repeated open while opening stays an open intent", () => {
  let s = req(initialHero(2, false, 8), { type: "open" });
  assert.equal(visualOpen(s), true);
  assert.equal(s.open, false);
  s = req(s, { type: "open" });
  s = R(s, { type: "settle", version: s.active.version });
  assert.deepEqual([s.pos, s.open, s.active], [2, true, null]);
});
test("Hero: stale settle events and reduced-motion instant requests", () => {
  let s = req(initialHero(0, false, 8), { type: "next", step: 1 });
  assert.equal(R(s, { type: "settle", version: s.active.version + 5 }), s);
  s = req(initialHero(0, false, 8), { type: "next", step: 1 }, true);
  assert.deepEqual([s.pos, s.active], [1, null]);
  assert.equal(req(s, { type: "close" }).active, null);
});

/* ---------- Order lifecycle (simulated) ---------- */
import { register } from "node:module";
register("./ts-resolve.mjs", import.meta.url);
const life = await import("../app/demo/domain.ts");
const { orderRef } = await import("../app/demo/format.ts");
const contact = { ...life.sample, email: "life@example.test" };
const at = (day, extra = 0) => new Date(Date.UTC(2026, 11, 1 + day, 10, 0, extra)).toISOString();
function placed(bag = { 0: 2 }) {
  const t = at(0);
  const s0 = life.seed();
  const s = life.apply(s0, { type: "place", id: "order-lifecycle-001", contact, bag, locale: "en" }, false, t);
  return { s0, s, o: s.orders[0] };
}
const stock = (s, id) => life.product(s, id).stock;
const move = (s, status, admin, now, who = {}) =>
  life.apply(s, { type: "status", id: "order-lifecycle-001", status, ...who }, admin, now);
const owner = { email: "life@example.test" };
function advance(s, to, day = 1) {
  for (const st of to) s = move(s, st, true, at(day));
  return s;
}

test("Lifecycle: placed order holds stock, simulated COD pending and a demo-labelled notice", () => {
  const { s0, s, o } = placed();
  assert.equal(stock(s, 0), stock(s0, 0) - 2);
  assert.deepEqual(o.cod, { state: "pending" });
  assert.equal(o.locale, "en");
  const n = s.notifications.at(-1);
  assert.deepEqual([n.kind, n.to, n.orderId], ["placed", "life@example.test", o.id]);
  assert.match(n.body[0], /تجريبية/);
  assert.match(n.body[1], /demonstration/i);
  assert.match(n.body[1], /No email was actually sent/);
});

test("Lifecycle: normal path produces one notification per event and collects cash on delivery", () => {
  let { s } = placed();
  s = advance(s, ["confirmed", "preparing", "dispatched", "delivered"]);
  const o = s.orders[0];
  assert.deepEqual(o.events.map((e) => e.status), ["placed", "confirmed", "preparing", "dispatched", "delivered"]);
  const kinds = s.notifications.filter((n) => n.orderId === o.id).map((n) => n.kind);
  assert.deepEqual(kinds, ["placed", "confirmed", "preparing", "dispatched", "delivered"]);
  assert.equal(o.cod.state, "collected");
  assert.equal(o.deliveredAt, at(1));
  assert.ok(new Set(s.notifications.map((n) => n.id)).size === s.notifications.length);
  for (const n of s.notifications) assert.match(n.body[1], /demonstration/i);
});

test("Lifecycle: invalid transitions and wrong roles are rejected", () => {
  const { s } = placed();
  assert.throws(() => move(s, "placed", true, at(1)), /Invalid transition/); // already in that status
  assert.throws(() => move(s, "confirmed", false, at(1), owner), /Access denied/); // customers cannot advance
  assert.throws(() => move(s, "cancel-requested", false, at(1), { email: "other@example.test" }), /Access denied/);
  assert.throws(() => move(s, "cancel-requested", false, at(1)), /Access denied/);
  assert.throws(() => move(s, "return-requested", false, at(1), owner), /Invalid transition/);
  const done = advance(s, ["confirmed", "preparing", "dispatched"]);
  assert.throws(() => move(done, "cancel-requested", false, at(2), owner), /Invalid transition/); // after dispatch
});

test("Lifecycle: the administrator may set any status; stock, cash and refund follow forwards and back", () => {
  const { s0, s } = placed();
  const held = stock(s, 0);
  const delivered = move(s, "delivered", true, at(1)); // skips steps
  assert.equal(delivered.orders[0].status, "delivered");
  assert.equal(delivered.orders[0].cod.state, "collected");
  const back = move(delivered, "preparing", true, at(2)); // steps back
  assert.equal(back.orders[0].status, "preparing");
  assert.equal(back.orders[0].cod.state, "pending");
  assert.equal(back.orders[0].deliveredAt, undefined);
  assert.equal(stock(back, 0), held);
  const cancelled = move(back, "cancelled", true, at(3));
  assert.equal(stock(cancelled, 0), stock(s0, 0)); // released once
  assert.equal(cancelled.orders[0].cod.state, "void");
  const reopened = move(cancelled, "confirmed", true, at(4)); // reopening re-reserves stock
  assert.equal(stock(reopened, 0), held);
  assert.equal(reopened.orders[0].stockReleased, undefined);
  assert.equal(reopened.orders[0].cod.state, "pending");
  const returned = move(reopened, "returned", true, at(5));
  assert.equal(returned.orders[0].refund.state, "refunded");
  assert.equal(stock(returned, 0), stock(s0, 0));
  assert.throws(() => move(s, "confirmed", false, at(1), owner), /Access denied/); // customers still cannot
});

test("Lifecycle: a guest holding the order reference may request cancellation", () => {
  const { s, o } = placed();
  assert.equal(life.ownsOrder(o, { ref: "wrong" }), false);
  assert.equal(life.ownsOrder(o, { email: "LIFE@example.test" }), true);
  const r = move(s, "cancel-requested", false, at(0, 5), { ref: orderRef(o.id).toLowerCase() });
  assert.equal(r.orders[0].status, "cancel-requested");
});

test("Lifecycle: approved cancellation restores stock exactly once; replays are refused", () => {
  const { s0, s } = placed();
  const requested = move(s, "cancel-requested", false, at(0, 5), owner);
  assert.equal(requested.orders[0].prior, "placed");
  assert.equal(stock(requested, 0), stock(s0, 0) - 2); // a request alone changes nothing
  const cancelled = move(requested, "cancelled", true, at(0, 9));
  assert.equal(stock(cancelled, 0), stock(s0, 0));
  assert.equal(cancelled.orders[0].stockReleased, true);
  assert.equal(cancelled.orders[0].cod.state, "void");
  assert.throws(() => move(cancelled, "cancelled", true, at(0, 12)), /Invalid transition/);
  assert.equal(stock(cancelled, 0), stock(s0, 0));
  assert.equal(cancelled.notifications.at(-1).kind, "cancelled");
});

test("Lifecycle: a rejected request returns to the prior status without touching stock", () => {
  let { s0, s } = placed();
  s = advance(s, ["confirmed", "preparing"]);
  const requested = move(s, "cancel-requested", false, at(2), owner);
  const rejected = move(requested, "preparing", true, at(2, 30));
  const o = rejected.orders[0];
  assert.equal(o.status, "preparing");
  assert.equal(o.events.at(-1).note, "rejected");
  assert.equal(stock(rejected, 0), stock(s0, 0) - 2);
  assert.ok(!o.stockReleased);
  assert.equal(rejected.notifications.at(-1).kind, "rejected");
  // customer can ask again and the order can still progress
  assert.equal(move(rejected, "dispatched", true, at(3)).orders[0].status, "dispatched");
});

test("Lifecycle: the return window is 14 days from delivery, inclusive", () => {
  let { s } = placed();
  s = advance(s, ["confirmed", "preparing", "dispatched", "delivered"], 1);
  const delivered = life.deliveredAt(s.orders[0]);
  const edge = new Date(Date.parse(delivered) + 14 * 86400000).toISOString();
  const late = new Date(Date.parse(delivered) + 14 * 86400000 + 1).toISOString();
  assert.equal(life.returnOpen(s.orders[0], edge), true);
  assert.equal(life.returnOpen(s.orders[0], late), false);
  assert.equal(move(s, "return-requested", false, edge, owner).orders[0].status, "return-requested");
  assert.throws(() => move(s, "return-requested", false, late, owner), /Return window expired/);
});

test("Lifecycle: approved return received restores stock once and records a simulated refund", () => {
  const { s0, s: s1 } = placed();
  let s = advance(s1, ["confirmed", "preparing", "dispatched", "delivered"], 1);
  s = move(s, "return-requested", false, at(5), owner);
  s = move(s, "return-approved", true, at(6));
  assert.equal(s.orders[0].refund.state, "pending");
  assert.equal(stock(s, 0), stock(s0, 0) - 2);
  s = move(s, "returned", true, at(8));
  assert.equal(stock(s, 0), stock(s0, 0));
  assert.deepEqual([s.orders[0].stockReleased, s.orders[0].refund.state], [true, "refunded"]);
  assert.throws(() => move(s, "returned", true, at(9)), /Invalid transition/);
  assert.equal(stock(s, 0), stock(s0, 0));
  const kinds = s.notifications.map((n) => n.kind).slice(-4);
  assert.deepEqual(kinds, ["delivered", "return-requested", "return-approved", "returned"]);
  // a rejected return goes back to delivered
  let r = advance(s1, ["confirmed", "preparing", "dispatched", "delivered"], 1);
  r = move(move(r, "return-requested", false, at(5), owner), "delivered", true, at(6));
  assert.equal(r.orders[0].status, "delivered");
  assert.equal(r.notifications.at(-1).kind, "rejected");
});

test("Lifecycle: notifications are deterministic for the same command and time", () => {
  const a = placed().s.notifications.at(-1);
  const b = placed().s.notifications.at(-1);
  assert.deepEqual(a, b);
});

/* ---------- Administration slice ---------- */
// The demo domain imports the catalogue without file extensions, so bundle it with esbuild first.
import { build } from "esbuild";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
async function load(entry) {
  const out = await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
  const file = join(mkdtempSync(join(tmpdir(), "malayin-")), "bundle.mjs");
  writeFileSync(file, out.outputFiles[0].text);
  return import(pathToFileURL(file).href);
}
const { apply, seed, catalogue, product, sourceCount } = await load("app/demo/domain.ts");
const { resolveContent, contentIndex, contentRegistry } = await load("app/demo/contentRegistry.ts");
const admin = (state, c) => apply(state, c, true, "2026-12-20T10:00:00.000Z");
const fails = (f, re) => assert.throws(f, re);
const demoBook = (over = {}) => ({
  id: sourceCount,
  title: ["كتاب", "Book"],
  author: ["مؤلف", "Author"],
  description: ["", ""],
  cents: 450,
  stock: 5,
  archived: false,
  code: "DEMO-1",
  ...over,
});
test("Admin: only an administrator may write; guests are refused", () => {
  const s = seed();
  fails(() => apply(s, { type: "settings", settings: s.settings }, false), /Access denied/);
  fails(() => apply(s, { type: "reset" }, false), /Access denied/);
});
test("Admin: source titles accept price, stock and archive but keep identity", () => {
  const s = seed();
  const p = product(s, 5);
  const next = admin(s, { type: "product", product: { ...p, cents: 1234, stock: 2, archived: true } });
  assert.equal(next.products[5].cents, 1234);
  assert.equal(catalogue(next).some((x) => x.id === 5), false);
  fails(() => admin(s, { type: "product", product: { ...p, code: "X" } }), /protected/);
  fails(() => admin(s, { type: "product", product: { ...p, title: ["ز", "Z"] } }), /protected/);
});
test("Admin: demo books use IDs after the source range and unique DEMO- codes", () => {
  const s = admin(seed(), { type: "product", product: demoBook() });
  assert.ok(catalogue(s).some((p) => p.id === sourceCount));
  fails(() => admin(s, { type: "product", product: demoBook({ id: sourceCount + 1 }) }), /Invalid demo book/);
  fails(() => admin(seed(), { type: "product", product: demoBook({ code: "08515" }) }), /Invalid demo book/);
  fails(() => admin(seed(), { type: "product", product: demoBook({ id: 3000000 }) }), /Invalid product/);
  fails(() => admin(seed(), { type: "product", product: demoBook({ cents: 1.5 }) }), /Invalid product/);
  fails(() => admin(seed(), { type: "product", product: demoBook({ stock: -1 }) }), /Invalid product/);
  fails(() => admin(seed(), { type: "product", product: demoBook({ title: ["", "x"] }) }), /Invalid product/);
});
test("Admin: content accepts registry keys only and an empty pair resets to default", () => {
  let s = admin(seed(), { type: "content", key: "home-story-title", value: ["أ", "A"] });
  assert.deepEqual(s.content["home-story-title"], ["أ", "A"]);
  assert.deepEqual(resolveContent(s.content, "home-story-title", ["x", "y"]), ["أ", "A"]);
  s = admin(s, { type: "content", key: "home-story-title", value: ["", ""] });
  assert.equal("home-story-title" in s.content, false);
  fails(() => admin(seed(), { type: "content", key: "policy-privacy-99", value: ["a", "b"] }), /Invalid content/);
  fails(() => admin(seed(), { type: "content", key: "home-story-title", value: ["a".repeat(301), "b"] }), /Invalid content/);
  fails(() => admin(seed(), { type: "content", key: "home-story-title", value: ["a"] }), /Invalid content/);
});
test("Admin: one language override falls back to the default for the other", () => {
  assert.deepEqual(resolveContent({ k: ["نص", " "] }, "k", ["د", "d"]), ["نص", "d"]);
  assert.deepEqual(resolveContent(undefined, "k", ["د", "d"]), ["د", "d"]);
});
test("Admin: protected draft notices and the last policy paragraph are not editable", () => {
  for (const [name] of [["privacy"], ["terms"], ["shipping"], ["returns"]]) {
    const keys = contentRegistry.filter((f) => f.key.startsWith(`policy-${name}-`));
    assert.ok(keys.length >= 3);
    assert.equal(contentIndex[`policy-${name}-0`].fallback[1].includes("draft"), false);
  }
  assert.equal(contentRegistry.some((f) => /notice|draft|aria|nav/.test(f.key)), false);
});
test("Admin: media accepts bundled artwork or stored uploads and an empty value resets", () => {
  let s = admin(seed(), { type: "media", key: "hero", value: "/harbour.webp" });
  assert.equal(s.media.hero, "/harbour.webp");
  s = admin(s, { type: "media", key: "login", value: "idb:0123456789abcdef01234567" });
  assert.equal(s.media.login, "idb:0123456789abcdef01234567");
  s = admin(s, { type: "media", key: "hero", value: "" });
  assert.equal("hero" in s.media, false);
  for (const value of ["/first.webp", "https://x.test/a.png", "data:image/png;base64,AAAA", "/../logo.webp", "idb:XYZ"])
    fails(() => admin(seed(), { type: "media", key: "intro", value }), /Invalid image/);
  fails(() => admin(seed(), { type: "media", key: "other", value: "/beirut.webp" }), /Invalid image/);
});
test("Admin: hero text overrides are validated, cleaned and survive unrelated settings edits", () => {
  const s = seed();
  const hero = { 2: { title: ["عنوان", "Title"], caption: ["", ""] }, 3: { meta: ["", ""] } };
  let n = admin(s, { type: "settings", settings: { ...s.settings, opening: 2, hero } });
  assert.equal(n.settings.opening, 2);
  assert.deepEqual(n.settings.hero, { 2: { title: ["عنوان", "Title"] } });
  n = admin(n, { type: "settings", settings: { ...n.settings, beirut: 400 } });
  assert.deepEqual(n.settings.hero, { 2: { title: ["عنوان", "Title"] } });
  for (const bad of [{ 9: { title: ["a", "b"] } }, { 1: { unknown: ["a", "b"] } }, { 1: { title: ["a"] } }, { 1: { title: ["a".repeat(201), "b"] } }])
    fails(() => admin(s, { type: "settings", settings: { ...s.settings, hero: bad } }), /Invalid settings/);
  fails(() => admin(s, { type: "settings", settings: { ...s.settings, opening: 8 } }), /Invalid settings/);
});
test("Seed: sample orders cover several statuses and stock varies without going negative", () => {
  const s = seed();
  const statuses = new Set(s.orders.map((o) => o.status));
  for (const st of ["placed", "confirmed", "preparing", "dispatched", "delivered", "cancelled", "cancel-requested", "return-requested"])
    assert.ok(statuses.has(st), st);
  const stocks = Array.from({ length: sourceCount }, (_, i) => product(s, i).stock);
  assert.ok(stocks.every((n) => n >= 0 && Number.isInteger(n)));
  assert.ok(stocks.some((n) => n === 0));
  assert.ok(stocks.some((n) => n > 0 && n < 3));
  assert.ok(new Set(stocks).size > 8);
  for (const o of s.orders) assert.equal(o.total, o.subtotal + o.shipping);
  assert.deepEqual(seed(), s);
});
test("Reset restores the sample seed, clears edits and keeps the revision moving", () => {
  let s = admin(seed(), { type: "product", product: demoBook() });
  s = admin(s, { type: "content", key: "home-story-title", value: ["أ", "A"] });
  s = admin(s, { type: "media", key: "hero", value: "/beirut.webp" });
  const r = admin(s, { type: "reset" });
  assert.deepEqual({ ...r, version: 0 }, seed());
  assert.ok(r.version > s.version);
});
