"use client";
/**
 * Administration for the browser-local demo workspace. Every figure and edit here concerns
 * simulated data stored in this browser; the source catalogue, covers and codes are protected.
 */
import { useEffect, useMemo, useState } from "react";
import {
  isSourceId,
  lowStockLimit,
  product,
  sourceCount,
  type Command,
  type Demo,
  type Pair,
  type Product,
  type Status,
} from "./domain";
import { command, saveImage, useDemo, useMediaUrl } from "./store";
import { OrderView, Outbox, statusNames } from "./Tracking";
import { latinDigits, num, usd } from "./format";
import {
  contentGroups,
  contentRegistry,
  resolveContent,
  type ContentField,
  type ContentGroup,
} from "./contentRegistry";
import { LOCAL_ART, MEDIA_KEYS, OPENING_IDS, type HeroCopy, type MediaKey } from "./rules";
import s from "./Demo.module.css";
import a from "./Admin.module.css";

const tr = (en: boolean, ar: string, e: string) => (en ? e : ar);

/** Turn thrown validation errors into plain bilingual sentences. */
function friendly(en: boolean, e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  const t = (ar: string, x: string) => tr(en, ar, x);
  if (/Source identity/.test(m))
    return t(
      "عناوين الفهرس الأصلية محمية: يمكن تعديل السعر والمخزون والأرشفة فقط.",
      "Source titles are protected: only price, stock and archiving can change.",
    );
  if (/Invalid demo book/.test(m))
    return t(
      "رمز الكتاب التجريبي يجب أن يبدأ بـ DEMO- وألا يتكرر.",
      "A demo book code must start with DEMO- and be unique.",
    );
  if (/Invalid product/.test(m))
    return t(
      "راجع الحقول: عنوان بالعربية والإنكليزية، وسعر ومخزون صالحان.",
      "Check the fields: a title in both languages and a valid price and stock.",
    );
  if (/Invalid content/.test(m))
    return t("النص طويل جداً أو الحقل غير قابل للتعديل.", "The text is too long or the field cannot be edited.");
  if (/Invalid image/.test(m)) return t("صورة غير صالحة.", "Invalid image.");
  if (/Invalid settings/.test(m))
    return t("قيم الإعدادات غير صالحة.", "The settings values are not valid.");
  if (/another tab/.test(m))
    return t("تغيّرت البيانات في تبويب آخر. حاول مرة أخرى.", "The demo changed in another tab. Please try again.");
  if (/Access denied/.test(m))
    return t("انتهت جلسة الإدارة. سجّل الدخول مجدداً.", "The admin session ended. Please sign in again.");
  return t("تعذّر إكمال الإجراء. حاول مرة أخرى.", "The action failed. Please try again.");
}
function imageError(en: boolean, e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  const t = (ar: string, x: string) => tr(en, ar, x);
  if (/PNG, JPEG/.test(m)) return t("استخدم صورة PNG أو JPEG أو WebP.", "Use a PNG, JPEG or WebP image.");
  if (/6 MB/.test(m)) return t("حجم الصورة أكبر من ٦ ميغابايت.", "The image is larger than 6 MB.");
  if (/too small|could not be read/.test(m))
    return t("تعذّرت قراءة الصورة أو أنها أصغر من ٦٤ بكسل.", "The image could not be read or is smaller than 64 px.");
  if (/store images/.test(m)) return t("هذا المتصفح لا يستطيع حفظ الصور.", "This browser cannot store images.");
  return t("تعذّر حفظ الصورة.", "The image could not be saved.");
}

function Tag({ en }: { en: boolean }) {
  return (
    <small className={a.tag}>
      {tr(en, "بيانات تجريبية محلية", "Local demo data")}
    </small>
  );
}

type Run = (c: Command, ok?: Pair) => Promise<boolean>;

/* ---------------- Overview ---------------- */
function Overview({ d, en }: { d: Demo; en: boolean }) {
  const live = d.orders.filter((o) => !["cancelled", "returned"].includes(o.status));
  const byStatus = (Object.keys(statusNames) as Status[])
    .map((st) => [st, d.orders.filter((o) => o.status === st).length] as const)
    .filter(([, n]) => n > 0);
  const top = useMemo(() => {
    const total = new Map<number, number>();
    for (const o of live)
      for (const l of o.lines) total.set(l.id, (total.get(l.id) ?? 0) + l.quantity);
    return [...total.entries()].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 5);
  }, [d.orders]);
  const low = useMemo(
    () =>
      allProducts(d)
        .filter((p) => !p.archived && p.stock <= lowStockLimit)
        .sort((x, y) => x.stock - y.stock || x.id - y.id)
        .slice(0, 10),
    [d],
  );
  return (
    <div className={a.stack} data-testid="admin-overview">
      <section className={s.panel}>
        <h2>
          {tr(en, "الطلبات حسب الحالة", "Orders by status")} <Tag en={en} />
        </h2>
        <ul className={a.bars}>
          {byStatus.map(([st, n]) => (
            <li key={st}>
              <span>{statusNames[st][+en]}</span>
              <meter min={0} max={Math.max(1, d.orders.length)} value={n} aria-hidden="true" />
              <strong>{num(n, en)}</strong>
            </li>
          ))}
        </ul>
        <p className={s.muted}>
          {tr(en, "طلبات الاستفسار عن السعر", "Quotation requests")}:{" "}
          {num((d.quotes ?? []).length, en)} ·{" "}
          {tr(en, "إشعارات تجريبية", "Simulated notices")}:{" "}
          {num((d.notifications ?? []).length, en)}
        </p>
      </section>
      <section className={s.panel}>
        <h2>
          {tr(en, "الأكثر شراءً", "Top purchased titles")} <Tag en={en} />
        </h2>
        {top.length ? (
          <ol className={a.plain}>
            {top.map(([id, n]) => (
              <li key={id}>
                <span>{product(d, id)?.title[+en] ?? "№ " + id}</span>
                <strong>
                  {num(n, en)} {tr(en, "نسخة", "copies")}
                </strong>
              </li>
            ))}
          </ol>
        ) : (
          <p className={s.muted}>{tr(en, "لا طلبات بعد.", "No orders yet.")}</p>
        )}
      </section>
      <section className={s.panel}>
        <h2>
          {tr(en, "مخزون منخفض", "Low stock")} <Tag en={en} />
        </h2>
        <ul className={a.plain}>
          {low.map((p) => (
            <li key={p.id}>
              <span>{p.title[+en]}</span>
              <strong data-out={p.stock === 0 ? "" : undefined}>
                {p.stock === 0
                  ? tr(en, "نافد", "Sold out")
                  : num(p.stock, en) + " " + tr(en, "نسخ", "left")}
              </strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ---------------- Products ---------------- */
export function allProducts(d: Demo): Product[] {
  const base = Array.from({ length: sourceCount }, (_, i) => product(d, i)!);
  const extra = Object.values(d.products)
    .filter((p) => p.id >= sourceCount)
    .sort((x, y) => x.id - y.id);
  return [...base, ...extra];
}
function badge(p: Product, en: boolean) {
  const out: string[] = [];
  if (p.id >= sourceCount) out.push(tr(en, "تجريبي", "Demo book"));
  if (p.archived) out.push(tr(en, "مؤرشف", "Archived"));
  if (p.stock === 0) out.push(tr(en, "نافد", "Sold out"));
  else if (p.stock <= lowStockLimit) out.push(tr(en, "مخزون منخفض", "Low stock"));
  if (!p.cents) out.push(tr(en, "بلا سعر", "No price"));
  return out;
}
function ProductEditor({
  en,
  start,
  run,
  close,
}: {
  en: boolean;
  start: Product;
  run: Run;
  close: () => void;
}) {
  const [p, setP] = useState(start);
  const [price, setPrice] = useState((start.cents / 100).toFixed(2));
  const [stock, setStock] = useState(String(start.stock));
  const [err, setErr] = useState("");
  const source = isSourceId(p.id);
  const t = (x: string, y: string) => tr(en, x, y);
  const pair = (k: "title" | "author" | "description", i: 0 | 1, v: string) => {
    const next = [...p[k]] as Pair;
    next[i] = v;
    setP({ ...p, [k]: next });
  };
  async function save() {
    const dollars = Number(latinDigits(price.trim()));
    const copies = Number(latinDigits(stock.trim()));
    if (!Number.isFinite(dollars) || dollars < 0 || dollars > 100000)
      return setErr(t("اكتب سعراً بين ٠ و١٠٠٠٠٠ دولار.", "Enter a price between 0 and 100,000 USD."));
    if (!Number.isInteger(copies) || copies < 0 || copies > 9999)
      return setErr(t("المخزون عدد صحيح بين ٠ و٩٩٩٩.", "Stock is a whole number from 0 to 9,999."));
    if (!source && (!p.title[0].trim() || !p.title[1].trim()))
      return setErr(t("اكتب العنوان بالعربية والإنكليزية.", "Enter the title in Arabic and English."));
    setErr("");
    const ok = await run(
      { type: "product", product: { ...p, cents: Math.round(dollars * 100), stock: copies } },
      ["تم حفظ الكتاب.", "Book saved."],
    );
    if (ok) close();
  }
  return (
    <div className={a.editor} role="group" aria-label={t("تعديل كتاب", "Edit book")} data-testid="product-editor">
      <p className={s.muted}>
        <bdi dir="ltr">
          ID {p.id} · {p.code}
        </bdi>{" "}
        ·{" "}
        {source
          ? t("كتاب أصلي: العنوان والرمز والغلاف محمية.", "Source title: title, code and cover are protected.")
          : t("كتاب تجريبي خيالي.", "Fictional demo book.")}
      </p>
      <div className={a.two}>
        {(["title", "author", "description"] as const).map((k) =>
          [0, 1].map((i) => (
            <label key={k + i}>
              {{ title: t("العنوان", "Title"), author: t("المؤلف", "Author"), description: t("الوصف", "Description") }[k]}{" "}
              {i ? "EN" : "AR"}
              {k === "description" ? (
                <textarea
                  dir={i ? "ltr" : "rtl"}
                  disabled={source}
                  value={p[k][i]}
                  maxLength={2000}
                  onChange={(e) => pair(k, i as 0 | 1, e.target.value)}
                />
              ) : (
                <input
                  dir={i ? "ltr" : "rtl"}
                  disabled={source}
                  value={p[k][i]}
                  maxLength={200}
                  onChange={(e) => pair(k, i as 0 | 1, e.target.value)}
                />
              )}
            </label>
          )),
        )}
        <label>
          {t("السعر بالدولار", "USD price")}
          <input
            inputMode="decimal"
            dir="ltr"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          {t("المخزون", "Stock")}
          <input
            inputMode="numeric"
            dir="ltr"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </label>
      </div>
      <label className={s.check}>
        <input
          type="checkbox"
          checked={p.archived}
          onChange={(e) => setP({ ...p, archived: e.target.checked })}
        />
        {t("أرشفة (إخفاء من المتجر)", "Archive (hide from the shop)")}
      </label>
      {err && (
        <p role="alert" className={s.fieldError}>
          {err}
        </p>
      )}
      <div className={s.row}>
        <button className={s.primary} onClick={() => void save()}>
          {t("حفظ", "Save")}
        </button>
        <button onClick={close}>{t("إلغاء", "Cancel")}</button>
      </div>
    </div>
  );
}
function Products({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(30);
  const [editing, setEditing] = useState<{ p: Product; fresh: boolean } | null>(null);
  const t = (x: string, y: string) => tr(en, x, y);
  const all = useMemo(() => allProducts(d), [d]);
  const needle = latinDigits(q.trim()).toLowerCase();
  const hits = all.filter((p) => {
    if (filter === "low" && !(p.stock <= lowStockLimit && !p.archived)) return false;
    if (filter === "out" && p.stock !== 0) return false;
    if (filter === "demo" && p.id < sourceCount) return false;
    if (filter === "archived" && !p.archived) return false;
    if (!needle) return true;
    return (
      p.title.join(" ").toLowerCase().includes(needle) ||
      p.author.join(" ").toLowerCase().includes(needle) ||
      String(p.id) === needle ||
      p.code.toLowerCase().includes(needle)
    );
  });
  function add() {
    const id = Math.max(sourceCount - 1, ...Object.keys(d.products).map(Number)) + 1;
    setEditing({
      fresh: true,
      p: {
        id,
        title: ["كتاب تجريبي", "Demo book"],
        author: ["مؤلف خيالي", "Fictional author"],
        description: ["", ""],
        cents: 0,
        stock: 0,
        archived: false,
        code: "DEMO-" + id,
      },
    });
  }
  return (
    <div className={a.stack}>
      <div className={a.toolbar}>
        <input
          aria-label={t("بحث", "Search")}
          placeholder={t("عنوان أو مؤلف أو رقم أو رمز", "Title, author, ID or code")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(30);
          }}
        />
        <select
          aria-label={t("تصفية", "Filter")}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setLimit(30);
          }}
        >
          <option value="all">{t("الكل", "All")}</option>
          <option value="low">{t("مخزون منخفض", "Low stock")}</option>
          <option value="out">{t("نافد", "Sold out")}</option>
          <option value="demo">{t("كتب تجريبية", "Demo books")}</option>
          <option value="archived">{t("مؤرشفة", "Archived")}</option>
        </select>
        <button onClick={add}>{t("إضافة كتاب", "Add demo book")}</button>
      </div>
      <p className={s.muted}>
        {num(hits.length, en)} {t("نتيجة", "results")} · <Tag en={en} />
      </p>
      {editing?.fresh && (
        <ProductEditor
          key={"new" + editing.p.id}
          en={en}
          start={editing.p}
          run={run}
          close={() => setEditing(null)}
        />
      )}
      <ul className={a.list}>
        {hits.slice(0, limit).map((p) => (
          <li key={p.id} data-testid={"admin-product-" + p.id}>
            <div className={a.item}>
              <div>
                <strong>{p.title[+en]}</strong>
                <small>
                  {p.author[+en]} ·{" "}
                  <bdi dir="ltr">
                    ID {p.id} · {p.code || "—"}
                  </bdi>
                </small>
                <small>
                  {usd(p.cents, en)} · {t("المخزون", "Stock")} {num(p.stock, en)}
                  {badge(p, en).map((b) => (
                    <em key={b}>{b}</em>
                  ))}
                </small>
              </div>
              <button
                aria-label={t("تعديل", "Edit") + " " + p.title[+en]}
                onClick={() => setEditing({ p, fresh: false })}
              >
                {t("تعديل", "Edit")}
              </button>
            </div>
            {editing && !editing.fresh && editing.p.id === p.id && (
              <ProductEditor
                key={"e" + p.id}
                en={en}
                start={p}
                run={run}
                close={() => setEditing(null)}
              />
            )}
          </li>
        ))}
      </ul>
      {hits.length > limit && (
        <button onClick={() => setLimit(limit + 30)}>{t("عرض المزيد", "Show more")}</button>
      )}
    </div>
  );
}

/* ---------------- Orders, customers ---------------- */
function Orders({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  const [filter, setFilter] = useState("all");
  const list = d.orders.filter((o) => filter === "all" || o.status === filter);
  return (
    <>
      <div className={a.toolbar}>
        <select
          aria-label={tr(en, "تصفية الحالة", "Status filter")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">{tr(en, "كل الحالات", "All statuses")}</option>
          {(Object.keys(statusNames) as Status[]).map((st) => (
            <option key={st} value={st}>
              {statusNames[st][+en]} ({num(d.orders.filter((o) => o.status === st).length, en)})
            </option>
          ))}
        </select>
      </div>
      {(d.quotes ?? []).map((q, i) => (
        <article className={s.panel} key={i}>
          {tr(en, "استفسار السعر", "Quotation request")} · {product(d, q.id)?.title[+en]} ·{" "}
          {q.contact.email}
        </article>
      ))}
      {list.length ? (
        list.map((o) => (
          <OrderView en={en} order={o} admin key={o.id} onChange={(c) => void run(c)} />
        ))
      ) : (
        <p>{tr(en, "لا توجد طلبات بعد", "Place a demo order to see it here.")}</p>
      )}
    </>
  );
}
function Customers({ d, en }: { d: Demo; en: boolean }) {
  const rows = [...d.customers, ...d.orders.map((o) => o.contact)]
    .filter((c, i, all) => all.findIndex((x) => x.email === c.email) === i)
    .map((c) => {
      const mine = d.orders.filter((o) => o.contact.email === c.email);
      return {
        c,
        n: mine.length,
        spent: mine
          .filter((o) => !["cancelled", "returned"].includes(o.status))
          .reduce((x, o) => x + o.total, 0),
      };
    });
  return (
    <section className={s.panel}>
      <h2>
        {tr(en, "العملاء", "Customers")} <Tag en={en} />
      </h2>
      <ul className={a.list}>
        {rows.map(({ c, n, spent }) => (
          <li key={c.email}>
            <div className={a.item}>
              <div>
                <strong>{c.name}</strong>
                <small>
                  <bdi dir="ltr">{c.email}</bdi> · {c.city}
                </small>
              </div>
              <small>
                {num(n, en)} {tr(en, "طلب", "orders")} · {usd(spent, en)}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Shipping ---------------- */
function Shipping({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  const [beirut, setBeirut] = useState((d.settings.beirut / 100).toFixed(2));
  const [elsewhere, setElsewhere] = useState((d.settings.elsewhere / 100).toFixed(2));
  const [err, setErr] = useState("");
  const t = (x: string, y: string) => tr(en, x, y);
  async function save() {
    const b = Number(latinDigits(beirut.trim()));
    const e = Number(latinDigits(elsewhere.trim()));
    if (![b, e].every((v) => Number.isFinite(v) && v >= 0 && v <= 1000))
      return setErr(t("اكتب رسوماً بين ٠ و١٠٠٠ دولار.", "Enter fees between 0 and 1,000 USD."));
    setErr("");
    await run(
      {
        type: "settings",
        settings: { ...d.settings, beirut: Math.round(b * 100), elsewhere: Math.round(e * 100) },
      },
      ["تم حفظ رسوم التوصيل.", "Delivery fees saved."],
    );
  }
  return (
    <section className={s.panel}>
      <h2>
        {t("رسوم التوصيل", "Delivery fees")} <Tag en={en} />
      </h2>
      <div className={a.two}>
        <label>
          {t("بيروت (USD)", "Beirut (USD)")}
          <input inputMode="decimal" dir="ltr" value={beirut} onChange={(x) => setBeirut(x.target.value)} />
        </label>
        <label>
          {t("خارج بيروت (USD)", "Outside Beirut (USD)")}
          <input inputMode="decimal" dir="ltr" value={elsewhere} onChange={(x) => setElsewhere(x.target.value)} />
        </label>
      </div>
      <p className={s.muted}>
        {t(
          "تنطبق الرسوم على الطلبات الجديدة فقط؛ الطلبات القائمة تحتفظ برسومها.",
          "Fees apply to new orders only; existing orders keep their fee.",
        )}
      </p>
      {err && (
        <p role="alert" className={s.fieldError}>
          {err}
        </p>
      )}
      <button className={s.primary} onClick={() => void save()}>
        {t("حفظ الرسوم", "Save fees")}
      </button>
    </section>
  );
}

/* ---------------- Content ---------------- */
function Preview({ field, ar, en: english }: { field: ContentField; ar: string; en: string }) {
  return (
    <div className={a.preview} aria-label="Preview">
      <p lang="ar" dir="rtl">
        {ar || field.fallback[0] || "—"}
      </p>
      <p lang="en" dir="ltr">
        {english || field.fallback[1] || "—"}
      </p>
    </div>
  );
}
function Field({ f, d, en, run }: { f: ContentField; d: Demo; en: boolean; run: Run }) {
  const now = resolveContent(d.content, f.key, f.fallback);
  const [ar, setAr] = useState(now[0]);
  const [e, setE] = useState(now[1]);
  const t = (x: string, y: string) => tr(en, x, y);
  const edited = !!d.content[f.key];
  const dirty = ar !== now[0] || e !== now[1];
  const same = ar === f.fallback[0] && e === f.fallback[1];
  const Input = f.long ? "textarea" : "input";
  return (
    <details className={a.field} data-testid={"field-" + f.key}>
      <summary>
        <span>{f.label[+en]}</span>
        <em>{edited ? t("معدّل", "Edited") : t("افتراضي", "Default")}</em>
      </summary>
      <div className={a.two}>
        <label>
          العربية
          <Input
            dir="rtl"
            lang="ar"
            maxLength={f.max}
            value={ar}
            aria-label={f.label[+en] + " AR"}
            onChange={(x) => setAr(x.target.value)}
          />
        </label>
        <label>
          English
          <Input
            dir="ltr"
            lang="en"
            maxLength={f.max}
            value={e}
            aria-label={f.label[+en] + " EN"}
            onChange={(x) => setE(x.target.value)}
          />
        </label>
      </div>
      <p className={s.muted}>{t("معاينة جنباً إلى جنب", "Side-by-side preview")}</p>
      <Preview field={f} ar={ar} en={e} />
      <div className={s.row}>
        <button
          className={s.primary}
          disabled={!dirty}
          onClick={() =>
            void run(
              { type: "content", key: f.key, value: same ? ["", ""] : [ar, e] },
              ["تم حفظ النص.", "Text saved."],
            )
          }
        >
          {t("حفظ", "Save")}
        </button>
        <button
          disabled={!edited && !dirty}
          onClick={async () => {
            setAr(f.fallback[0]);
            setE(f.fallback[1]);
            if (edited)
              await run({ type: "content", key: f.key, value: ["", ""] }, ["أُعيد النص الافتراضي.", "Default text restored."]);
          }}
        >
          {t("استعادة الافتراضي", "Reset to default")}
        </button>
      </div>
    </details>
  );
}
function Content({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  const [group, setGroup] = useState<ContentGroup>("home");
  const fields = contentRegistry.filter((f) => f.group === group);
  return (
    <section className={s.panel}>
      <h2>
        {tr(en, "نصوص المتجر", "Storefront text")} <Tag en={en} />
      </h2>
      <p className={s.muted}>
        {tr(
          en,
          "الإشعارات التجريبية ومسودات السياسات وبنية العناوين ووجهات التنقل وتسميات الوصول غير قابلة للتعديل.",
          "Demo and draft notices, heading structure, navigation destinations and accessibility labels are protected and cannot be edited.",
        )}
      </p>
      <label>
        {tr(en, "المجموعة", "Section")}
        <select
          aria-label={tr(en, "المجموعة", "Section")}
          value={group}
          onChange={(x) => setGroup(x.target.value as ContentGroup)}
        >
          {contentGroups.map(([g, label]) => (
            <option key={g} value={g}>
              {label[+en]}
            </option>
          ))}
        </select>
      </label>
      {fields.map((f) => (
        <Field key={group + f.key + JSON.stringify(d.content[f.key] ?? "")} f={f} d={d} en={en} run={run} />
      ))}
    </section>
  );
}

/* ---------------- Media ---------------- */
const mediaNames: Record<MediaKey, Pair> = {
  hero: ["لوحة الصفحة الرئيسية", "Hero panorama"],
  intro: ["صورة الافتتاح", "Opening / intro artwork"],
  login: ["خلفية دخول الحساب", "Account login artwork"],
};
const artNames: Record<string, Pair> = {
  "/beirut.webp": ["واجهة بيروت", "Beirut waterfront"],
  "/harbour.webp": ["الميناء", "Harbour"],
  "/logo.jpg.webp": ["شعار الدار", "House mark"],
};
function Thumb({ ref_ }: { ref_?: string }) {
  const url = useMediaUrl(ref_);
  return url ? <img className={a.thumb} src={url} alt="" /> : <span className={a.thumb} />;
}
function MediaRow({ k, d, en, run }: { k: MediaKey; d: Demo; en: boolean; run: Run }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const current = d.media[k];
  const t = (x: string, y: string) => tr(en, x, y);
  async function upload(file: File) {
    setErr("");
    setBusy(true);
    try {
      const ref = await saveImage(file);
      await run({ type: "media", key: k, value: ref }, ["تم حفظ الصورة.", "Image saved."]);
    } catch (e) {
      setErr(imageError(en, e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={s.panel} data-testid={"media-" + k}>
      <h3>{mediaNames[k][+en]}</h3>
      <div className={a.current}>
        <Thumb ref_={current} />
        <small>
          {current
            ? current.startsWith("idb:")
              ? t("صورة مرفوعة (محفوظة في هذا المتصفح)", "Uploaded image (stored in this browser)")
              : artNames[current]?.[+en]
            : t("الافتراضي (الأصلي)", "Default (built-in)")}
        </small>
      </div>
      <div className={a.choices} role="group" aria-label={t("اختر من الأعمال المتوفرة", "Choose existing artwork")}>
        {LOCAL_ART.map((v) => (
          <button
            key={v}
            aria-pressed={current === v}
            data-art={v}
            onClick={() => void run({ type: "media", key: k, value: v }, ["تم تغيير الصورة.", "Image changed."])}
          >
            <img className={a.thumb} src={v} alt="" />
            <small>{artNames[v][+en]}</small>
          </button>
        ))}
      </div>
      <label>
        {t("رفع صورة تجريبية (PNG أو JPEG أو WebP، حتى ٦ ميغابايت)", "Upload a demo image (PNG, JPEG or WebP, up to 6 MB)")}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          aria-label={mediaNames[k][1] + " upload"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
      </label>
      {err && (
        <p role="alert" className={s.fieldError}>
          {err}
        </p>
      )}
      <button
        disabled={!current}
        onClick={() => void run({ type: "media", key: k, value: "" }, ["أُعيدت الصورة الافتراضية.", "Default image restored."])}
      >
        {t("استعادة الافتراضي", "Reset to default")}
      </button>
    </section>
  );
}
function Media({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  return (
    <div className={a.stack}>
      <p className={s.muted}>
        {tr(en, "الأغلفة المطبوعة لا تتغير. الصور المرفوعة تبقى في هذا المتصفح فقط.", "Printed covers never change. Uploaded images stay in this browser only.")}{" "}
        <Tag en={en} />
      </p>
      {MEDIA_KEYS.map((k) => (
        <MediaRow key={k} k={k} d={d} en={en} run={run} />
      ))}
    </div>
  );
}

/* ---------------- Opening book ---------------- */
function Opening({ d, en, run }: { d: Demo; en: boolean; run: Run }) {
  const [id, setId] = useState(d.settings.opening);
  const t = (x: string, y: string) => tr(en, x, y);
  const base = product(d, id)!;
  const set: HeroCopy = d.settings.hero?.[String(id)] ?? {};
  const [title, setTitle] = useState<Pair>(set.title ?? ["", ""]);
  const [caption, setCaption] = useState<Pair>(set.caption ?? ["", ""]);
  const [meta, setMeta] = useState<Pair>(set.meta ?? ["", ""]);
  function pick(next: number) {
    setId(next);
    const h = d.settings.hero?.[String(next)] ?? {};
    setTitle(h.title ?? ["", ""]);
    setCaption(h.caption ?? ["", ""]);
    setMeta(h.meta ?? ["", ""]);
  }
  const two = (label: string, v: Pair, set2: (p: Pair) => void, ph: Pair, long = false) => (
    <div className={a.two}>
      {[0, 1].map((i) => {
        const Input = long ? "textarea" : "input";
        return (
          <label key={i}>
            {label} {i ? "EN" : "AR"}
            <Input
              dir={i ? "ltr" : "rtl"}
              lang={i ? "en" : "ar"}
              placeholder={ph[i]}
              value={v[i]}
              maxLength={long ? 600 : 200}
              onChange={(e) => {
                const next = [...v] as Pair;
                next[i] = e.target.value;
                set2(next);
              }}
            />
          </label>
        );
      })}
    </div>
  );
  const shown = (v: Pair, fb: Pair): Pair => [v[0].trim() || fb[0], v[1].trim() || fb[1]];
  async function save(clear = false) {
    const hero = { ...(d.settings.hero ?? {}) };
    if (clear) delete hero[String(id)];
    else hero[String(id)] = { title, caption, meta };
    const ok = await run(
      { type: "settings", settings: { ...d.settings, hero } },
      clear ? ["أُعيد نص الواجهة الافتراضي.", "Default hero text restored."] : ["تم حفظ نص الواجهة.", "Hero text saved."],
    );
    if (ok && clear) pick(id);
  }
  const pv = { title: shown(title, base.title), meta: shown(meta, base.author), caption: shown(caption, ["", ""]) };
  return (
    <section className={s.panel}>
      <h2>
        {t("كتاب الافتتاح ونص الواجهة", "Opening book & hero text")} <Tag en={en} />
      </h2>
      <label>
        {t("الكتاب الذي تفتتح به الصفحة الرئيسية", "Book that opens the home page")}
        <select
          value={d.settings.opening}
          onChange={(e) =>
            void run(
              { type: "settings", settings: { ...d.settings, opening: +e.target.value } },
              ["تم تغيير كتاب الافتتاح.", "Opening book changed."],
            ).then(() => pick(+e.target.value))
          }
        >
          {OPENING_IDS.map((i) => (
            <option value={i} key={i}>
              {product(d, i)?.title[+en]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("تعديل نص كتاب", "Edit hero text of")}
        <select aria-label={t("كتاب للتعديل", "Book to edit")} value={id} onChange={(e) => pick(+e.target.value)}>
          {OPENING_IDS.map((i) => (
            <option value={i} key={i}>
              {product(d, i)?.title[+en]}
            </option>
          ))}
        </select>
      </label>
      {two(t("العنوان", "Title"), title, setTitle, base.title)}
      {two(t("سطر البيانات (المؤلف)", "Metadata line (author)"), meta, setMeta, base.author)}
      {two(t("وصف قصير", "Caption"), caption, setCaption, ["", ""], true)}
      <p className={s.muted}>{t("معاينة", "Preview")}</p>
      <div className={a.preview}>
        {[0, 1].map((i) => (
          <div key={i} lang={i ? "en" : "ar"} dir={i ? "ltr" : "rtl"}>
            <strong>{pv.title[i]}</strong>
            <p>{pv.meta[i]}</p>
            {pv.caption[i] && <p>{pv.caption[i]}</p>}
          </div>
        ))}
      </div>
      <div className={s.row}>
        <button className={s.primary} onClick={() => void save()}>
          {t("حفظ نص الواجهة", "Save hero text")}
        </button>
        <button disabled={!d.settings.hero?.[String(id)]} onClick={() => void save(true)}>
          {t("استعادة الافتراضي", "Reset to default")}
        </button>
      </div>
    </section>
  );
}

/* ---------------- Shell ---------------- */
const tabs: [string, Pair][] = [
  ["orders", ["الطلبات", "Orders"]],
  ["overview", ["نظرة عامة", "Overview"]],
  ["products", ["الكتب", "Books"]],
  ["customers", ["العملاء", "Customers"]],
  ["outbox", ["الإشعارات", "Outbox"]],
  ["shipping", ["التوصيل", "Delivery"]],
  ["content", ["النصوص", "Text"]],
  ["media", ["الصور", "Images"]],
  ["opening", ["الافتتاح", "Opening"]],
];

/** Navigation groups for the administration shell (keys match `tabs`). */
const groups: [Pair, string[]][] = [
  [["الطلبات والعملاء", "Orders & customers"], ["orders", "customers", "outbox"]],
  [["الكتب والمخزون", "Catalogue & stock"], ["products", "overview"]],
  [["المحتوى والمظهر", "Content & appearance"], ["content", "media", "opening"]],
  [["الإعدادات", "Settings"], ["shipping"]],
];
const tabLabel = (key: string) => tabs.find(([k]) => k === key)![1];

export function Admin({ en }: { en: boolean }) {
  const d = useDemo();
  const [admin, setAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("orders");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const t = (x: string, y: string) => tr(en, x, y);
  useEffect(() => {
    fetch("/api/demo/session")
      .then((r) => r.json())
      .then((x) => setAdmin(!!x.admin))
      .catch(() => {})
      .finally(() => setChecked(true));
  }, []);
  const run: Run = async (c, ok) => {
    setError("");
    setNote("");
    try {
      await command(c, true);
      if (ok) setNote(ok[+en]);
      return true;
    } catch (e) {
      setError(friendly(en, e));
      return false;
    }
  };
  async function login(logout = false) {
    setError("");
    try {
      const r = await fetch("/api/demo/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password, logout }),
      });
      const x = await r.json();
      setAdmin(!!x.admin);
      if (!r.ok) setError(t("بيانات غير صحيحة", "Invalid demo credential"));
      if (logout) {
        setPassword("");
        setUsername("");
      }
    } catch {
      setError(t("تعذّر الاتصال.", "Could not reach the server."));
    }
  }
  const live = d.orders.filter((o) => !["cancelled", "returned"].includes(o.status));
  return (
    <section className={s.page + " " + a.admin}>
      <p className={s.notice}>
        {t(
          "نسخة تجريبية خاصة · استخدم بيانات وهمية فقط. لا شراء أو إرسال حقيقي. تحفظ التغييرات في هذا المتصفح.",
          "Private demo · fictional information only. No real purchase or messages. Changes stay in this browser.",
        )}
      </p>
      <h1>{t("لوحة إدارة الدار", "Publisher administration")}</h1>
      {!checked ? null : !admin ? (
        <form
          className={s.panel + " " + a.login}
          onSubmit={(e) => {
            e.preventDefault();
            void login();
          }}
        >
          <img className={a.loginMark} src="/logo.jpg.webp" alt="" width={56} height={56} />
          <label>
            {t("اسم المستخدم", "Admin username")}
            <input autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            {t("كلمة مرور تجريبية", "Demo admin password")}
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className={s.primary} type="submit">
            {t("دخول الإدارة", "Admin login")}
          </button>
        </form>
      ) : (
        <>
          <div className={s.row}>
            <button onClick={() => void login(true)}>{t("خروج", "Sign out")}</button>
            <button
              className={a.danger}
              title={t("يحذف بيانات العرض التجريبي فقط", "Deletes demo data only")}
              onClick={() =>
                confirm(
                  t(
                    "استعادة النسخة التجريبية الكاملة؟ سيُعاد العملاء والطلبات التجريبية والمخزون والإعدادات والنصوص والصور والكتب التجريبية إلى حالتها الأولى. لا يتأثر فهرس الدار الأصلي ولا كلمة مرور الإدارة.",
                    "Restore the complete sample seed? Customers, sample orders, stock, settings, text, images and demo books return to their first state. The source catalogue and the admin password are not touched.",
                  ),
                ) && void run({ type: "reset" }, ["أُعيدت البيانات التجريبية.", "Sample seed restored."])
              }
            >
              {t("إعادة ضبط العرض", "Reset demo")}
            </button>
          </div>
          <p className={s.muted}>
            <Tag en={en} /> · {t("إعادة الضبط تستعيد النسخة التجريبية الكاملة.", "Reset restores the complete sample seed.")}
          </p>
          <div className={s.metrics}>
            <div>
              <span>{t("الطلبات", "Orders")}</span>
              <strong>{num(d.orders.length, en)}</strong>
            </div>
            <div>
              <span>{t("قيمة تجريبية", "Demo value")}</span>
              <strong>{usd(live.reduce((n, o) => n + o.total, 0), en)}</strong>
            </div>
            <div>
              <span>{t("العملاء", "Customers")}</span>
              <strong>{num(new Set([...d.customers, ...d.orders.map((o) => o.contact)].map((c) => c.email)).size, en)}</strong>
            </div>
          </div>
          <div className={a.shell}>
            <nav className={a.tabs} aria-label={t("أقسام الإدارة", "Admin sections")}>
              {groups.map(([name, keys]) => (
                <div key={name[0]} role="group" aria-label={name[+en]} className={a.group}>
                  <span className={a.groupName} aria-hidden="true">{name[+en]}</span>
                  {keys.map((key) => (
                    <button key={key} aria-pressed={tab === key} aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)}>
                      {tabLabel(key)[+en]}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
            <div className={a.main}>
          <div role="status" className={a.note}>
            {note}
          </div>
          {tab === "orders" && <Orders d={d} en={en} run={run} />}
          {tab === "overview" && <Overview d={d} en={en} />}
          {tab === "outbox" && <Outbox en={en} />}
          {tab === "customers" && <Customers d={d} en={en} />}
          {tab === "products" && <Products d={d} en={en} run={run} />}
          {tab === "shipping" && <Shipping key={d.settings.beirut + "-" + d.settings.elsewhere} d={d} en={en} run={run} />}
          {tab === "content" && <Content d={d} en={en} run={run} />}
          {tab === "media" && <Media d={d} en={en} run={run} />}
          {tab === "opening" && <Opening key={d.settings.opening + JSON.stringify(d.settings.hero ?? {})} d={d} en={en} run={run} />}
            </div>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className={s.fieldError}>
          {error}
        </p>
      )}
    </section>
  );
}
