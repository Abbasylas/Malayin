import entries from "../sources/catalogue.json";
import dictionary from "../sources/translations.json";
import editorial from "../sources/editorial.json";
import archiveCovers from "../sources/archive-covers.json";
const recovered = archiveCovers as Record<
  string,
  { image: string; page: number; code: string }
>;

export type Pair = [string, string];
type Entry = {
  code: string;
  title: string;
  author: string;
  topic: string;
  price: number;
  image?: string;
  demo?: boolean;
  year?: string;
  age?: string;
  level?: string;
  summary?: string;
  subject?: string;
  series?: string;
  isbn?: string;
  pages?: string;
  generalPrice?: string;
  juniorPrice?: string;
  generalAuthor?: string;
  archive?: { page: number; binding?: string; size?: string; pages?: string }[];
};
const translations = dictionary as Record<string, string[]>;
export const pair = (v = ""): Pair => [
  translations[v]?.[0] ?? v,
  translations[v]?.[1] ?? v,
];
export function normalize(v: string) {
  return v
    .toLowerCase()
    .replace(/[أآإ]/g, "ا")
    .replace(/[ـً-ْ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
export const bios = editorial.bios as [number, Pair][];
export const links = editorial.footerLinks as [Pair, string][];
export const authors = new Map<string, number[]>();
export const topics = new Map<string, Pair>();
export const ages = new Set<string>();
const picks = editorial.books as [
  number,
  Pair,
  Pair,
  number,
  number,
  Pair,
  string?,
][];
export const books = (entries as Entry[]).map((entry, i) => {
  const pick = picks[i];
  const title = pick?.[1] ?? pair(entry.title);
  const author = pick?.[2] ?? pair(entry.author);
  const writer = normalize(entry.author || "");
  const topic = normalize(entry.topic || "");
  if (writer && !entry.demo) {
    if (!authors.has(writer)) authors.set(writer, []);
    authors.get(writer)!.push(i);
  }
  if (topic) topics.set(topic, pair(entry.topic));
  if (entry.age) ages.add(entry.age);
  let cached: string | undefined;
  const search = () =>
    (cached ??= normalize(
      [
        entry.code,
        entry.isbn,
        entry.title,
        entry.author,
        ...author,
        ...title,
        ...pair(entry.title),
        ...pair(entry.topic),
        ...pair(entry.series),
        ...pair(entry.subject),
      ].join(" "),
    ));
  const archiveCover =
    recovered[i]?.code === entry.code ? recovered[i] : undefined;
  const image =
    entry.image ?? (pick ? pick[0] + ".jpg" : (archiveCover?.image ?? null));
  const retailer =
    pick?.[6] ??
    [
      "lbb1223-1195",
      "lbm778-1670",
      "lbb32796-31066",
      "lbb439396-442658",
      "lbb445784-449303",
    ][i];
  return {
    entry,
    i,
    title,
    author,
    writer,
    topic,
    get search() {
      return search();
    },
    image,
    archiveCover,
    retailer,
    summary: pick?.[5] ?? pair(entry.summary),
    price: entry.demo ? 0 : entry.price,
  };
});
export const money = (n: number) => "$" + n.toFixed(2);
export const brand: Pair = ["دار العلم للملايين", "Dar El Ilm Lilmalayin"];
export const intro: Pair = [
  "تأسست دار العلم للملايين في بيروت عام ١٩٤٥. يلتقي في مكتبتها الأدب العربي بالأعمال العالمية المترجمة، إلى جانب معاجم المورد والموسوعات وكتب الأطفال.",
  "Founded in Beirut in 1945, Dar El Ilm Lilmalayin publishes Arabic literature, translated classics, Al-Mawrid dictionaries, encyclopedias and children’s books.",
];
export const navigation: [string, Pair][] = [
  ["home", ["الرئيسية", "Home"]],
  ["browse", ["الكتب", "Books"]],
  ["authors", ["المؤلفون", "Authors"]],
  ["about", ["عن الدار", "About"]],
  ["contact", ["تواصل معنا", "Contact"]],
];
export function readPreference(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Browsing can continue in memory. */
  }
}
export type Bag = Record<number, number>;
export function loadBag(): Bag {
  const clean: Bag = {};
  try {
    const saved = JSON.parse(readPreference("bag") || "{}");
    for (const [key, count] of Object.entries(saved))
      if (
        ((books[+key] && !books[+key].entry.demo) || (+key >= books.length && +key <= 100000)) &&
        typeof count === "number" &&
        Number.isSafeInteger(count) &&
        count > 0
      )
        clean[+key] = Math.min(99, count);
  } catch {}
  return clean;
}
