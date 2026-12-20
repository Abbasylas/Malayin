// Run using node --test tests/unit.mjs on Node 24
import { test } from "node:test";
import assert from "node:assert/strict";
import { validEmail, validLine } from "../app/validation.ts";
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
