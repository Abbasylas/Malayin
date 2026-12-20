"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BookOpen,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  X,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { books, bios, topics, normalize, ages, type Pair } from "./data";
import { Card } from "./Shared";
import s from "./Catalog.module.css";

type Book = (typeof books)[number];
type Choice = [string, string];
type Props = { page: string; id: string; en: boolean };

const fold = (v: string) =>
  normalize(v)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[\s\-،,.:;!?؟'’]/g, "");

const catalog = books.filter((b) => !b.entry.demo);
// Built on first search only, so browsing never pays for folding every title and summary.
let searchIndex: Map<number, string[]> | null = null;
const indexed = {
  get(i: number) {
    searchIndex ??= new Map(
      catalog.map((b) => [b.i, [fold(b.search), fold(b.summary.join(" "))]]),
    );
    return searchIndex.get(i);
  },
};
const validYear = (b: Book) =>
  /^\d{4}$/.test(b.entry.year || "") ? Number(b.entry.year) : 0;
const years = [...new Set(catalog.map(validYear))]
  .filter(Boolean)
  .sort((a, b) => b - a);
const alphabet = ["ابتثجحخدذرزسشصضطظعغفقكلمنهوي", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const byTopic = new Map<string, Book[]>(),
  byAuthor = new Map<string, Book[]>();
for (const b of catalog) {
  for (const [key, index] of [
    [b.writer, byAuthor],
    [b.topic, byTopic],
  ] as const) {
    if (!key) continue;
    if (!index.has(key)) index.set(key, []);
    index.get(key)!.push(b);
  }
}

function shelf(page: string, id: string) {
  switch (page) {
    case "author":
      return byAuthor.get(id) || [];
    case "category":
      return byTopic.get(id) || [];
    case "collections":
      return catalog.slice(0, 8);
    case "bestsellers":
      return [13, 632, 656].map((i) => books[i]);
    case "children":
      return catalog.filter((b) => b.entry.juniorPrice !== undefined);
    case "dictionaries":
      return catalog.filter((b) =>
        /معاجم|قواميس|موسوع/.test(b.topic + " " + b.entry.title),
      );
    case "new":
      return catalog
        .filter(validYear)
        .sort((a, b) => validYear(b) - validYear(a));
    default:
      return catalog;
  }
}

// Read the location after hydration, including restored history entries.
function subscribe(fn: () => void) {
  window.addEventListener("popstate", fn);
  window.addEventListener("shelfchange", fn);
  return () => {
    window.removeEventListener("popstate", fn);
    window.removeEventListener("shelfchange", fn);
  };
}
const currentQuery = () => location.search;
const serverQuery = () => "";

export default function Catalog({ page, id, en }: Props) {
  const lang = en ? "en" : "ar",
    l = en ? 1 : 0;
  const t = (ar: string, english: string) => (en ? english : ar);
  const fmt = (n: number) => n.toLocaleString(en ? "en-US" : "ar-LB-u-nu-arab");
  const query = useSyncExternalStore(subscribe, currentQuery, serverQuery);
  const p = new URLSearchParams(query);
  function set(fields: Record<string, string>, reset = false) {
    const url = new URL(location.href);
    if (reset) url.search = "";
    url.searchParams.delete("p");
    for (const [key, val] of Object.entries(fields)) {
      if (val) url.searchParams.set(key, val);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    window.dispatchEvent(new Event("shelfchange"));
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const [focused, focus] = useState(false);
  const [mounted, show] = useState(false);
  const isAuthors = page === "authors",
    isSubjects = page === "categories",
    directory = isAuthors || isSubjects;
  const spread = !directory && p.get("view") === "reader";
  const author = byAuthor.get(id)?.[0],
    bio = bios.find(([i]) => books[i].writer === id)?.[1];
  const headings: Record<string, Pair> = {
    browse: ["فهرس الكتب", "Book catalogue"],
    search: ["البحث في الكتب", "Search books"],
    authors: ["دليل المؤلفين", "Author directory"],
    categories: ["الموضوعات", "Subjects"],
    author: author?.author || ["المؤلف غير موجود", "Author not found"],
    category: topics.get(id) || ["الموضوع غير موجود", "Subject not found"],
    new: ["أحدث الإصدارات", "New releases"],
    children: ["الأطفال والناشئة", "Young readers"],
    dictionaries: ["المعاجم والموسوعات", "Dictionaries & encyclopedias"],
    collections: ["مختارات دار العلم", "Editor’s collections"],
    bestsellers: ["الأكثر مبيعاً", "Bestsellers"],
  };
  const [writers, subjects] = useMemo(() => {
    const compare = new Intl.Collator(lang, {
      sensitivity: "base",
      numeric: true,
    }).compare;
    const alphabetical = ([, a]: Choice, [, b]: Choice) => compare(a, b);
    return [
      Array.from(byAuthor, ([key, list]): Choice => [
        key,
        list[0].author[l],
      ]).sort(alphabetical),
      Array.from(byTopic.keys(), (k): Choice => [k, topics.get(k)![l]]).sort(
        alphabetical,
      ),
    ];
  }, [lang, l]);
  const val = (key: string) => p.get(key) || "";
  const q = fold(val("q")),
    topic = val("topic"),
    letter = val("letter");
  const list = directory
    ? (isAuthors ? writers : subjects).filter(([key]) => {
        const group = (isAuthors ? byAuthor : byTopic).get(key)!;
        if (topic && !group.some((b) => b.topic === topic)) return false;
        const names = isAuthors ? group[0].author : topics.get(key)!;
        return (
          (!q || [...names, key].some((n) => fold(n).includes(q))) &&
          (!letter ||
            names.some((n) => normalize(n).toUpperCase().startsWith(letter)))
        );
      })
    : [];
  const filters: [string, string, Choice[]][] = [
    ...(page === "category" || isSubjects
      ? []
      : [
          ["topic", t("الموضوع", "Subject"), subjects] as [
            string,
            string,
            Choice[],
          ],
        ]),
  ];
  if (!directory) {
    if (page !== "author")
      filters.push(["writer", t("المؤلف", "Author"), writers]);
    filters.push(
      [
        "price",
        t("السعر", "Price"),
        [
          ["low", t("أقل من ١٠ دولارات", "Under $10")],
          ["mid", t("من ١٠ إلى ٢٥ دولاراً", "$10 to $25")],
          ["high", t("أكثر من ٢٥ دولاراً", "Over $25")],
        ],
      ],
      [
        "language",
        t("لغة العنوان الأصلي", "Source title language"),
        [
          ["ar", t("العربية", "Arabic")],
          ["en", t("كتب إنكليزية", "English textbooks")],
          ["fr", t("كتب فرنسية", "French textbooks")],
        ],
      ],
      [
        "year",
        t("سنة النشر", "Publication year"),
        years.map((y) => [
          String(y),
          y.toLocaleString(en ? "en-US" : "ar-LB-u-nu-arab", {
            useGrouping: false,
          }),
        ]),
      ],
      [
        "age",
        t("العمر", "Age group"),
        [
          ["general", t("عام", "General")],
          ...[...ages]
            .filter((a) => /^\d+-\d+$/.test(a))
            .sort((a, b) => parseInt(a) - parseInt(b))
            .map((a): Choice => [a, "\u200e" + a]),
        ],
      ],
      [
        "availability",
        t("التوفر", "Availability"),
        [
          ["listed", t("مدرج بسعر في الفهرس", "Listed with a price")],
          [
            "inquiry",
            t("للاستفسار عن السعر والتوفر", "Ask for price and stock"),
          ],
        ],
      ],
      [
        "binding",
        t("التجليد في الأرشيف", "Archived binding"),
        [
          ["غلاف", t("غلاف", "Paperback")],
          ["مجلد", t("مجلد", "Hardcover")],
          ["غلاف مقوّى", t("غلاف مقوّى", "Reinforced cover")],
        ],
      ],
    );
  }
  const active = filters.filter(([k]) => val(k));
  const order = val("sort");
  const options: Choice[] = [
    ["", t("ترتيب الفهرس", "Catalogue order")],
    ["newest", t("الأحدث", "Newest")],
    ["oldest", t("الأقدم", "Oldest")],
    ["low", t("الأقل سعراً", "Price ↑")],
    ["high", t("الأعلى سعراً", "Price ↓")],
    ["alpha", t("أبجدي", "Alphabetical")],
  ];
  const matches = directory
    ? []
    : shelf(page, id).filter((b) => {
        if (q && !indexed.get(b.i)?.some((text) => text.includes(q)))
          return false;
        const { entry: e, price } = b;
        const language = e.topic.startsWith("English")
          ? "en"
          : e.topic.startsWith("French")
            ? "fr"
            : /[ء-ي]/.test(e.title)
              ? "ar"
              : "";
        return (
          (!topic || b.topic === topic) &&
          (!val("writer") || b.writer === val("writer")) &&
          (!val("age") || (e.age || "general") === val("age")) &&
          (!val("year") || e.year === val("year")) &&
          (!val("binding") ||
            e.archive?.some((a) => a.binding === val("binding"))) &&
          (!val("language") || language === val("language")) &&
          (!val("availability") ||
            (price > 0 ? "listed" : "inquiry") === val("availability")) &&
          (!val("price") ||
            (price > 0 &&
              (price < 10 ? "low" : price <= 25 ? "mid" : "high") ===
                val("price")))
        );
      });
  if (!order && q) {
    const rank = (b: Book) => (indexed.get(b.i)?.[0].includes(q) ? 0 : 1);
    matches.sort((a, b) => rank(a) - rank(b));
  }
  if (order) {
    const compare = new Intl.Collator(lang, { sensitivity: "base" }).compare;
    matches.sort((a, b) => {
      if (order === "alpha") return compare(a.title[l], b.title[l]);
      const byPrice = order === "low" || order === "high";
      const x = byPrice ? a.price : validYear(a),
        y = byPrice ? b.price : validYear(b);
      if (!x || !y) return Number(Boolean(y)) - Number(Boolean(x));
      return order === "high" || order === "newest" ? y - x : x - y;
    });
  }
  const count = directory ? list.length : matches.length;
  const perPage = directory ? 48 : spread ? 2 : 20;
  const pages = Math.ceil(count / perPage);
  const pos = Math.max(1, Math.min(pages, Math.floor(Number(val("p")) || 1)));
  const start = (pos - 1) * perPage;
  function move(delta: number) {
    set({ p: String(pos + delta) });
    toolbar.current?.scrollIntoView({ block: "start" });
    toolbar.current?.focus({ preventScroll: true });
  }
  const clear = () => set({}, true);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const title = headings[page]?.[l] || headings.browse[l];
  const hint = isAuthors
    ? t("بحث باسم المؤلف", "Search authors")
    : isSubjects
      ? t("بحث بالموضوع", "Search subjects")
      : t("عنوان، مؤلف، رمز أو ردمك", "Title, author, code or ISBN");
  const href = (key: string) =>
    "/" +
    lang +
    (isAuthors ? "/author/" : "/category/") +
    encodeURIComponent(key);
  const countLabel =
    fmt(count) +
    " " +
    (isAuthors
      ? t("اسم", count === 1 ? "name" : "names")
      : isSubjects
        ? t("موضوع", count === 1 ? "subject" : "subjects")
        : t("عنوان", count === 1 ? "title" : "titles"));
  const selectLabel = t("تصفية", "Filters");
  const resetLabel = t("مسح الكل", "Clear all");
  return (
    <section className={s.catalog}>
      <Link
        href={
          "/" +
          lang +
          (page === "author"
            ? "/authors"
            : page === "category"
              ? "/categories"
              : "/")
        }
        className={s.back}
      >
        {en ? <ArrowLeft size={17} /> : <ArrowRight size={17} />}
        {page === "author"
          ? headings.authors[l]
          : page === "category"
            ? headings.categories[l]
            : t("الرئيسية", "Home")}
      </Link>
      <div className={s.heading}>
        <h1>{title}</h1>
        <div
          className={s.search}
          role="search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) focus(false);
          }}
        >
          <Search size={21} />
          <input
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={120}
            data-testid={isAuthors ? "author-search" : "catalog-search"}
            aria-label={hint}
            placeholder={hint}
            onFocus={() => focus(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Enter") {
                e.preventDefault();
                focus(false);
              }
            }}
            value={val("q")}
            onChange={(e) => {
              focus(true);
              set({ q: e.target.value });
            }}
          />
          {focused && q && !directory && matches.length > 0 && (
            <div className={s.suggestions}>
              {matches.slice(0, 4).map((b) => (
                <Link
                  prefetch={false}
                  key={b.i}
                  href={"/" + lang + "/book/" + b.i}
                >
                  {b.title[l]} <small>{b.author[l]}</small>
                </Link>
              ))}
              <button onClick={() => focus(false)}>
                {t("عرض النتائج", "See results")} ({fmt(count)})
              </button>
            </div>
          )}
        </div>
      </div>
      {page === "author" && bio && <p className={s.bio}>{bio[l]}</p>}
      {page === "new" && (
        <p className={s.note}>
          {t(
            "أحدث العناوين المؤرّخة في فهرس ٢٠٢٥. آخر سنة نشر مدوّنة هي ٢٠٢١.",
            "Dated titles from the 2025 catalogue. The most recent recorded publication year is 2021.",
          )}
        </p>
      )}
      {page === "bestsellers" && (
        <p className={s.note}>
          {t(
            "من أكثر كتب الدار مبيعاً عبر تاريخها بحسب «ناشر». لا يعكس هذا الاختيار ترتيب المبيعات الحالي.",
            "Historical bestsellers according to Nasher News. Current sales rankings are unavailable.",
          )}
        </p>
      )}
      {page === "collections" && (
        <div className={s.collections}>
          {["children", "dictionaries", "new"].map((k) => (
            <Link key={k} href={"/" + lang + "/" + k}>
              {headings[k][l]} <Arrow size={22} />
            </Link>
          ))}
        </div>
      )}
      {isAuthors && !q && !letter && !topic && (
        <aside className={s.feature}>
          <Link href={href(books[0].writer)}>
            <img src="/0.jpg" width="104" alt={books[0].title[l]} />
            <div>
              <span>{t("من كتّاب الدار", "Featured author")}</span>
              <h2>{books[0].author[l]}</h2>
              <p>{bios[0][1][l]}</p>
            </div>
          </Link>
        </aside>
      )}
      {directory && (
        <div className={s.alphabet}>
          {[
            "",
            ...alphabet[l],
            ...(letter && !alphabet[l].includes(letter) ? [letter] : []),
          ].map((c) => (
            <button
              key={c}
              aria-pressed={letter === c}
              onClick={() => set({ letter: c })}
            >
              {c || t("الكل", "All")}
            </button>
          ))}
        </div>
      )}
      <div tabIndex={-1} ref={toolbar} className={s.toolbar}>
        <span role="status">{countLabel}</span>
        {!!filters.length && (
          <button
            data-testid="filters"
            onClick={() => {
              show(true);
              dialog.current?.showModal();
            }}
          >
            <SlidersHorizontal size={17} />
            {selectLabel}
            {active.length ? " (" + fmt(active.length) + ")" : ""}
          </button>
        )}
        {!directory && (
          <>
            <select
              aria-label={t("ترتيب", "Sort")}
              data-testid="sort"
              value={order}
              onChange={(e) => set({ sort: e.target.value })}
            >
              {options.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <button
              aria-label={
                spread
                  ? t("عرض الشبكة", "Grid view")
                  : t("عرض الصفحات", "Spread view")
              }
              onClick={() =>
                set({
                  view: spread ? "" : "reader",
                  p: String(Math.floor(start / (spread ? 20 : 2)) + 1),
                })
              }
            >
              {spread ? <LayoutGrid size={20} /> : <BookOpen size={20} />}
            </button>
          </>
        )}
      </div>
      {active.length > 0 && (
        <div className={s.active}>
          {active.map(([key, name, choices]) => (
            <button key={key} onClick={() => set({ [key]: "" })}>
              {name} · {choices.find(([k]) => k === val(key))?.[1]}{" "}
              <X size={14} />
            </button>
          ))}
          <button onClick={clear}>{resetLabel}</button>
        </div>
      )}
      <dialog
        className={s.drawer}
        ref={dialog}
        aria-label={selectLabel}
        onClose={() => show(false)}
      >
        {mounted && (
          <>
            <div className={s.drawerTitle}>
              <h2>{selectLabel}</h2>
              <button
                aria-label={t("إغلاق", "Close")}
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            <div className={s.drawerBody}>
              {filters.map(([key, label, choices]) => (
                <label key={key}>
                  {label}
                  <select
                    data-testid={key}
                    value={val(key)}
                    onChange={(e) => set({ [key]: e.target.value })}
                  >
                    <option value="">{t("الكل", "All")}</option>
                    {choices.map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {!directory && (
                <p>
                  {t(
                    "التوفر والسعر النهائي رهن تأكيد الدار.",
                    "The publisher confirms all stock and final prices.",
                  )}
                </p>
              )}
            </div>
            <div className={s.drawerActions}>
              <button onClick={clear}>{resetLabel}</button>
              <button
                data-testid="apply"
                onClick={() => dialog.current?.close()}
              >
                {t("عرض", "Show")} · {countLabel}
              </button>
            </div>
          </>
        )}
      </dialog>
      {!count ? (
        <div className={s.empty}>
          <h2>{t("لم نجد نتائج مطابقة", "No matching results")}</h2>
          <button onClick={clear}>{resetLabel}</button> ·{" "}
          <Link href={"/" + lang + "/browse"}>{headings.browse[l]}</Link>
        </div>
      ) : directory ? (
        <div className={s.directory}>
          {list.slice(start, start + perPage).map(([key, name]) => (
            <Link prefetch={false} href={href(key)} key={key}>
              {name}
              <small>
                {fmt((isAuthors ? byAuthor : byTopic).get(key)!.length)}
              </small>
            </Link>
          ))}
        </div>
      ) : (
        <div className={spread ? s.spread : s.grid}>
          {matches.slice(start, start + perPage).map((b) => (
            <Card i={b.i} key={b.i} />
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className={s.pager}>
          <button
            disabled={pos === 1}
            aria-label={t("السابق", "Previous")}
            onClick={() => move(-1)}
          >
            {en ? <ArrowLeft /> : <ArrowRight />}
          </button>
          <bdi dir="ltr">
            {fmt(pos)} / {fmt(pages)}
          </bdi>
          <button
            disabled={pos === pages}
            aria-label={t("التالي", "Next")}
            onClick={() => move(1)}
          >
            <Arrow />
          </button>
        </div>
      )}
      {!directory && (
        <p className={s.disclaimer}>
          {t(
            "الأسعار من فهرس ٢٠٢٥، وتؤكد الدار الأسعار والتوفر عند الطلب.",
            "Prices reflect the 2025 catalogue. The publisher confirms current prices and stock. English titles are editorial translations for browsing.",
          )}
        </p>
      )}
    </section>
  );
}
