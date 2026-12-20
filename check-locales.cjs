const assert = require("node:assert/strict");
const books = require("./sources/catalogue.json");
const dictionary = require("./sources/translations.json");
const editorial = require("./sources/editorial.json");
const ids = require("./sources/ids.json");
const fs = require("node:fs");
function check(pair, field) {
  assert(pair.length === 2 && pair.every((s) => s.trim()), field);
  assert(!/[a-z]/i.test(pair[0]), field + " AR " + pair[0]);
  assert(!/[ء-ي]/.test(pair[1]), field + " EN " + pair[1]);
}
assert.equal(ids.length, books.length);
assert.equal(ids.length, new Set(ids).size);
for (const [i, b] of books.entries()) {
  assert(b.title);
  assert.equal(
    b.code,
    ids[i] === "voltaire" ? "" : ids[i].replace(/-junior$/, ""),
  );
  for (const field of [
    "author",
    "generalAuthor",
    "topic",
    "title",
    "summary",
    "series",
    "level",
    "age",
    "subject",
  ]) {
    const s = b[field];
    if (s) check(dictionary[s] || [s, s], i + " " + field);
  }
}
for (const [image, title, author, , , summary] of editorial.books) {
  assert(fs.existsSync("public/" + image + ".jpg"));
  for (const label of [title, author, summary]) check(label, "curated");
}
for (const [label] of editorial.footerLinks) check(label, "footer");
for (const [, bio] of editorial.bios) check(bio, "bio");
console.log(books.length, "catalogue records checked across both languages");
