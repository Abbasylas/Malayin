"use client";
import { books } from "../data";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useShop } from "../Shared";
import {
  catalogue,
  product,
  quote,
  sample,
  validContact,
  validPhone,
  cleanContact,
  availability,
  isBeirut,
  sourceCount,
  type Contact,
  type Pair,
} from "./domain";
import { command, useDemo, useDemoReady, useMediaUrl } from "./store";
import { digits, num, usd } from "./format";
import { Cover } from "./Cover";
import { Confirmation } from "./Confirmation";
import { NoticeList, OrderView, TrackForm, TrackOrder } from "./Tracking";
import { reasons } from "./Cart";
import { useCopy } from "./content";
import { contentIndex } from "./contentRegistry";
import s from "./Demo.module.css";
export { OrderView };
export const tr = (en: boolean, a: string, b: string) => (en ? b : a);
function friendly(en: boolean, e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/Unavailable|Invalid basket/.test(m))
    return tr(
      en,
      "تغيّر توفر أحد الكتب أو كميته. راجع السلة.",
      "A title's availability or quantity changed. Please review your cart.",
    );
  if (/storage/i.test(m))
    return tr(
      en,
      "تعذّر حفظ الطلب في هذا المتصفح (التخزين غير متاح أو ممتلئ). لم يُنشأ أي طلب.",
      "This browser could not save the order (storage unavailable or full). No order was created.",
    );
  if (/another tab/.test(m))
    return tr(
      en,
      "تغيّرت بيانات العرض في تبويب آخر. حاول مرة أخرى.",
      "The demo changed in another tab. Please try again.",
    );
  if (/contact/i.test(m))
    return tr(
      en,
      "راجع بيانات الاتصال والعنوان.",
      "Please review your contact and address details.",
    );
  return tr(
    en,
    "تعذّر إكمال الإجراء. حاول مرة أخرى.",
    "The action failed. Please try again.",
  );
}
function Notice({ en }: { en: boolean }) {
  return (
    <p className={s.notice}>
      {tr(
        en,
        "نسخة تجريبية خاصة · استخدم بيانات وهمية فقط. لا شراء أو إرسال حقيقي. تحفظ التغييرات في هذا المتصفح.",
        "Private demo · fictional information only. No real purchase or messages. Changes stay in this browser.",
      )}
    </p>
  );
}
type Field = "name" | "email" | "phone" | "city" | "address";
function fieldErrors(c: Contact, en: boolean, withEmail = false) {
  const out: Partial<Record<Field, string>> = {};
  const short = tr(
    en,
    "اكتب حرفين على الأقل.",
    "Enter at least two characters.",
  );
  if (c.name.trim().length < 2) out.name = short;
  if (withEmail && !/^[^\s@]+@[^\s@]+\.(test|example)$/i.test(c.email.trim()))
    out.email = tr(
      en,
      "استخدم بريداً تجريبياً ينتهي بـ .test أو .example.",
      "Use a fictional email ending in .test or .example.",
    );
  if (!validPhone(c.phone))
    out.phone = tr(
      en,
      "أدخل رقماً من ٦ إلى ١٥ خانة (يُقبل ٠–٩ أو ٠–٩ بالأرقام العربية).",
      "Enter 6–15 digits (Arabic-Indic digits are accepted).",
    );
  if (c.city.trim().length < 2) out.city = short;
  if (c.address.trim().length < 2) out.address = short;
  return out;
}
function ContactFields({
  en,
  data,
  set,
  errors = {},
  withEmail = true,
}: {
  en: boolean;
  data: Contact;
  set: (v: Contact) => void;
  errors?: Partial<Record<Field, string>>;
  withEmail?: boolean;
}) {
  const labels: Record<string, Pair> = {
    name: ["الاسم الكامل", "Full name"],
    email: ["بريد تجريبي", "Fictional email (.test)"],
    phone: ["هاتف تجريبي", "Fictional phone"],
    city: ["المدينة", "City"],
    address: ["العنوان", "Address"],
    notes: ["ملاحظات التوصيل", "Delivery notes"],
  };
  const auto: Record<string, string> = {
    name: "name",
    email: "email",
    phone: "tel",
    city: "address-level2",
    address: "street-address",
    notes: "off",
  };
  return (
    <div className={s.fields}>
      {Object.entries(labels)
        .filter(([key]) => withEmail || key !== "email")
        .map(([key, label]) => {
          const err = errors[key as Field];
          return (
            <label key={key}>
              {label[+en]}
              <input
                name={key}
                required={key !== "notes"}
                type={
                  key === "email" ? "email" : key === "phone" ? "tel" : "text"
                }
                inputMode={key === "phone" ? "tel" : undefined}
                dir={key === "email" || key === "phone" ? "ltr" : undefined}
                autoComplete={auto[key]}
                aria-invalid={err ? true : undefined}
                aria-describedby={err ? "err-" + key : undefined}
                value={data[key as keyof Contact]}
                onChange={(e) => set({ ...data, [key]: e.target.value })}
              />
              {err && (
                <small id={"err-" + key} role="alert" className={s.fieldError}>
                  {err}
                </small>
              )}
            </label>
          );
        })}
      <label>
        {tr(en, "البلد", "Country")}
        <input readOnly value={tr(en, "لبنان", "Lebanon")} />
      </label>
    </div>
  );
}
function Lines({
  en,
  lines,
}: {
  en: boolean;
  lines: { id: number; title: Pair; cents: number; quantity: number }[];
}) {
  return (
    <ul className={s.lines}>
      {lines.map((l) => (
        <li key={l.id} data-testid={"line-" + l.id}>
          <span className={s.thumb}>
            <Cover id={l.id} en={en} />
          </span>
          <span className={s.lineText}>
            <strong>{l.title[+en]}</strong>
            <small>
              {num(l.quantity, en)} × <bdi>{usd(l.cents, en)}</bdi>
            </small>
          </span>
          <bdi className={s.lineTotal}>{usd(l.cents * l.quantity, en)}</bdi>
        </li>
      ))}
    </ul>
  );
}
export function Checkout({ en }: { en: boolean }) {
  const { bag, setBag } = useShop();
  const d = useDemo();
  const blank: Contact = {
    ...sample,
    name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    notes: "",
  };
  const [contact, set] = useState<Contact>(blank);
  const [restored, R] = useState(false);
  // Remember the delivery details in this browser (no email, no payment data).
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("malayin-checkout-details") || "null",
      );
      if (saved && typeof saved === "object")
        set((old) => ({
          ...old,
          ...Object.fromEntries(
            (["name", "phone", "city", "address", "notes"] as const)
              .filter((k) => typeof saved[k] === "string")
              .map((k) => [k, saved[k].slice(0, 200)]),
          ),
        }));
    } catch {}
    R(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    const { name, phone, city, address, notes } = contact;
    try {
      localStorage.setItem(
        "malayin-checkout-details",
        JSON.stringify({ name, phone, city, address, notes }),
      );
    } catch {}
  }, [contact, restored]);
  const [step, S] = useState(0),
    [accepted, A] = useState(false),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [id, I] = useState(""),
    [tried, T] = useState(false);
  const [requestId] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : "",
  );
  const lock = useRef(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step > 0 && head.current) {
      // Focus the step heading without letting the browser park it under the fixed masthead.
      head.current.focus({ preventScroll: true });
      (head.current.closest("section")?.querySelector("ol") ?? head.current).scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }, [step]);
  const done = d.orders.find((o) => o.id === id);
  // Fetch the 3D wrap and its still while the customer fills in the form, so confirmation never waits.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    new Image().src = "/parcel.webp";
    const warm = () => {
      const covers = Object.keys(bag)
        .slice(0, 5)
        .map((id) => {
          const b = books[Number(id)];
          return b?.image ? "/" + b.image + (b.image.endsWith(".webp") ? "" : ".webp") : null;
        });
      void import("./ParcelScene").then((m) => m.warmParcel(covers)).catch(() => {});
    };
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(warm, { timeout: 1500 });
    else setTimeout(warm, 400);
  }, []);
  const t = (a: string, b: string) => tr(en, a, b);
  // Editable checkout notices (administration > text); defaults live in the content registry.
  const copy = useCopy();
  const note = (key: string) => copy(key, contentIndex[key].fallback)[+en];
  const base = `/${en ? "en" : "ar"}`;
  const clean = cleanContact(contact);
  const errors = fieldErrors(clean, en);
  const valid = validContact(clean) && !Object.keys(errors).length;
  const ids = Object.keys(bag)
    .map(Number)
    .filter((n) => bag[n] > 0);
  const problems = ids.filter((n) => availability(d, n, bag[n]) !== "ok");
  let q: ReturnType<typeof quote> | null = null;
  if (!problems.length && ids.length) {
    try {
      q = quote(d, bag, clean.city);
    } catch {}
  }
  const hasCity = clean.city.length >= 2;
  const zone = isBeirut(clean.city) ? "beirut" : "elsewhere";
  async function submit() {
    if (lock.current || !accepted || !valid || !q) return;
    lock.current = true;
    B(true);
    E("");
    try {
      const n = await command({
        type: "place",
        id: requestId,
        contact: clean,
        bag,
        locale: en ? "en" : "ar",
      });
      I(n.orders.find((o) => o.id === requestId)!.id);
      setBag({});
    } catch (e) {
      E(friendly(en, e));
      lock.current = false;
    } finally {
      B(false);
    }
  }
  const stepNames = [
    t("البيانات والتوصيل", "Details & delivery"),
    t("المراجعة والدفع", "Review & payment"),
  ];
  const summary = q && (
    <aside className={s.panel} aria-label={t("ملخص الطلب", "Order summary")}>
      <h2>{t("ملخص الطلب", "Order summary")}</h2>
      <Lines en={en} lines={q.lines} />
      <dl className={s.totals}>
        <div>
          <dt>{t("المجموع الفرعي", "Subtotal")}</dt>
          <dd data-testid="sum-subtotal">{usd(q.subtotal, en)}</dd>
        </div>
        <div>
          <dt>{t("التوصيل", "Delivery")}</dt>
          <dd data-testid="sum-shipping">
            {hasCity
              ? usd(q.shipping, en)
              : t("بعد إدخال المدينة", "After you enter a city")}
          </dd>
        </div>
        <div>
          <dt>{t("الإجمالي", "Total")}</dt>
          <dd>
            <strong data-testid="sum-total">
              {hasCity ? usd(q.total, en) : "—"}
            </strong>
          </dd>
        </div>
      </dl>
      <p className={s.muted}>{note("checkout-summary-note")}</p>
    </aside>
  );
  return (
    <section className={s.page}>
      <Notice en={en} />
      {done ? (
        <>
          <Confirmation en={en} order={done} />
          <OrderView
            en={en}
            order={done}
            onChange={(c) => void command(c).catch((e) => E(friendly(en, e)))}
          />
        </>
      ) : (
        <>
          <h1>{t("إتمام الطلب", "Checkout")}</h1>
          {!ids.length ? (
            <div className={s.panel}>
              <p>{t("سلّتك فارغة.", "Your cart is empty.")}</p>
              <Link href={`${base}/browse`}>
                {t("تصفح الكتب", "Browse books")}
              </Link>
            </div>
          ) : problems.length ? (
            <div className={s.panel} role="alert">
              <p>
                {t(
                  "لا يمكن إتمام الطلب قبل معالجة الكتب التالية في السلة:",
                  "Checkout is blocked until these cart titles are fixed:",
                )}
              </p>
              <ul>
                {problems.map((n) => {
                  const st = availability(d, n, bag[n]);
                  return (
                    <li key={n}>
                      {product(d, n)?.title[+en] ?? "№ " + n} —{" "}
                      {st === "ok" ? "" : reasons[st][+en]}
                    </li>
                  );
                })}
              </ul>
              <Link href={`${base}/cart`}>
                {t("العودة إلى السلة", "Back to cart")}
              </Link>
            </div>
          ) : (
            <>
              <ol className={s.steps}>
                <li>
                  <Link href={`${base}/cart`}>{t("السلة", "Cart")}</Link>
                </li>
                {stepNames.map((v, i) => (
                  <li key={v} aria-current={step === i ? "step" : undefined}>
                    {num(i + 1, en)}. {v}
                  </li>
                ))}
              </ol>
              <div className={s.grid}>
                <div className={s.panel}>
                  {step === 0 ? (
                    <>
                      <h2>{stepNames[0]}</h2>
                      <button onClick={() => set({ ...sample, email: "" })}>
                        {t("تعبئة بيانات تجريبية", "Fill sample details")}
                      </button>
                      <ContactFields
                        en={en}
                        data={contact}
                        set={set}
                        withEmail={false}
                        errors={tried ? errors : {}}
                      />
                      <p className={s.muted}>
                        {hasCity
                          ? (zone === "beirut"
                              ? t("التوصيل إلى بيروت", "Delivery to Beirut")
                              : t(
                                  "التوصيل خارج بيروت (لبنان)",
                                  "Delivery elsewhere in Lebanon",
                                )) + " · "
                          : ""}
                        {hasCity && <bdi>{usd(q!.shipping, en)}</bdi>}
                        {hasCity && <br />}
                        {note("checkout-delivery-note")}
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 ref={head} tabIndex={-1}>
                        {stepNames[1]}
                      </h2>
                      <p>
                        {clean.name}
                        <br />
                        {clean.address} · {clean.city} · {t("لبنان", "Lebanon")}
                        <br />
                        <bdi dir="ltr">{digits(clean.phone, en)}</bdi>
                      </p>
                      <p>
                        <strong>
                          {t("الدفع نقداً عند الاستلام", "Cash on delivery")}
                        </strong>
                        <br />
                        {t("التوصيل", "Delivery")}{" "}
                        <bdi>{usd(q!.shipping, en)}</bdi> ·{" "}
                        {t("الإجمالي", "Total")}{" "}
                        <strong>{usd(q!.total, en)}</strong>
                      </p>
                      <p className={s.muted}>{note("checkout-payment-note")}</p>
                      <label className={s.check}>
                        <input
                          type="checkbox"
                          checked={accepted}
                          onChange={(e) => A(e.target.checked)}
                        />
                        {t(
                          "أوافق على شروط النسخة التجريبية",
                          "I accept the draft demo terms",
                        )}
                      </label>
                      <a
                        href={`${base}/terms`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("الشروط", "Terms")}
                      </a>
                    </>
                  )}
                  <div className={s.row}>
                    {step > 0 && (
                      <button onClick={() => S(step - 1)}>
                        {t("رجوع", "Back")}
                      </button>
                    )}
                    {step < 1 ? (
                      <button
                        className={s.primary}
                        onClick={() => {
                          if (step === 0 && !valid) {
                            T(true);
                            return;
                          }
                          S(step + 1);
                        }}
                      >
                        {t("متابعة", "Continue")}
                      </button>
                    ) : (
                      <button
                        className={s.primary}
                        disabled={!accepted || busy}
                        onClick={() => void submit()}
                      >
                        {busy
                          ? t("جارٍ الحفظ", "Saving")
                          : t("تأكيد الطلب التجريبي", "Place demo order")}
                      </button>
                    )}
                  </div>
                </div>
                {summary}
              </div>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
export function Account({ en }: { en: boolean }) {
  const d = useDemo();
  const ready = useDemoReady();
  const loginArt = useMediaUrl(d.media.login);
  const [email, E] = useState("");
  const [logged, L] = useState("");
  const [info, I] = useState({ ...sample });
  const [error, X] = useState("");
  const [tracked, TR] = useState<string | null>(null);
  const [tab, setTab] = useState<"track" | "signin" | "register">("track");
  useEffect(() => {
    L(sessionStorage.getItem("malayin-demo-customer") || "");
    TR(new URLSearchParams(location.search).get("order") ?? "");
  }, []);
  function track(ref: string) {
    const url = new URL(location.href);
    if (ref) url.searchParams.set("order", ref);
    else url.searchParams.delete("order");
    history.pushState(null, "", url);
    TR(ref);
  }
  function login(v: string) {
    L(v);
    sessionStorage.setItem("malayin-demo-customer", v);
  }
  return (
    <section className={s.page}>
      <Notice en={en} />
      {tracked ? (
        <TrackOrder
          en={en}
          reference={tracked}
          onBack={() => track("")}
          onTrack={track}
        />
      ) : (
        <>
          <h1>{tr(en, "حساب القارئ والطلبات", "Reader account & orders")}</h1>
          {!logged ? (
            <div className={s.accountBox}>
              <div role="tablist" className={s.tabs} aria-label={tr(en, "خيارات الحساب", "Account options")}>
                {([
                  ["track", tr(en, "تتبع طلب", "Track an order")],
                  ["signin", tr(en, "تسجيل الدخول", "Sign in")],
                  ["register", tr(en, "حساب جديد", "New account")],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    id={"acct-tab-" + key}
                    aria-selected={tab === key}
                    aria-controls="acct-panel"
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div id="acct-panel" role="tabpanel" aria-labelledby={"acct-tab-" + tab} className={s.accountPanel}>
                {tab === "track" && (
                  <>
                    <p className={s.hint}>
                      {tr(
                        en,
                        "لا حاجة إلى حساب: أدخل رقم المرجع الظاهر في صفحة التأكيد.",
                        "No account needed: enter the reference shown on your confirmation page.",
                      )}
                    </p>
                    <TrackForm en={en} onTrack={track} />
                  </>
                )}
                {tab === "signin" && (
                  <div
                    className={s.panel}
                    style={
                      loginArt
                        ? {
                            backgroundImage: `linear-gradient(#fdfaf3dd,#fdfaf3ee),url(${loginArt})`,
                            backgroundSize: "cover",
                          }
                        : undefined
                    }
                  >
                    <h2>{tr(en, "تسجيل الدخول", "Sign in")}</h2>
                    <p className={s.hint}>
                      {tr(
                        en,
                        "حسابات القراء تجريبية ومحفوظة في هذا المتصفح فقط. ادخل بالحساب الجاهز أو ببريد حساب أنشأته.",
                        "Reader accounts are fictional and stay in this browser. Use the ready-made account or an email you registered.",
                      )}
                    </p>
                    <label>
                      {tr(en, "بريد تجريبي", "Demo email")}
                      <input type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => E(e.target.value)} />
                    </label>
                    <button
                      className={s.primary}
                      disabled={!ready}
                      onClick={() => {
                        const who = email.trim();
                        return d.customers.some((x) => x.email === who) ||
                          d.orders.some((x) => x.contact.email === who)
                          ? login(who)
                          : X(tr(en, "لا يوجد ملف تجريبي بهذا البريد", "Demo profile not found"));
                      }}
                    >
                      {tr(en, "دخول", "Sign in")}
                    </button>
                    <button onClick={() => login(sample.email)}>
                      {tr(en, "جرّب الحساب الجاهز", "Use the ready-made demo account")}
                    </button>
                  </div>
                )}
                {tab === "register" && (
                  <div className={s.panel}>
                    <h2>{tr(en, "إنشاء حساب تجريبي", "Create a fictional account")}</h2>
                    <ContactFields en={en} data={info} set={I} />
                    <button
                      className={s.primary}
                      disabled={!validContact(info)}
                      onClick={() =>
                        void command({ type: "register", contact: info })
                          .then(() => login(info.email))
                          .catch((e) => X(friendly(en, e)))
                      }
                    >
                      {tr(en, "تسجيل", "Register")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <button onClick={() => login("")}>
                {tr(en, "خروج", "Sign out")}
              </button>
              {d.orders
                .filter((o) => o.contact.email === logged)
                .map((o) => (
                  <OrderView
                    key={o.id}
                    order={o}
                    en={en}
                    onChange={(c) => void command(c).catch((e) => X(String(e)))}
                  />
                ))}
              {!d.orders.some((o) => o.contact.email === logged) && (
                <p>{tr(en, "لا توجد طلبات", "No orders yet")}</p>
              )}
              <NoticeList
                en={en}
                notices={(d.notifications ?? []).filter((n) => n.to === logged)}
              />
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
export { Admin } from "./Admin";
export function DemoCopy({ page, en }: { page: string; en: boolean }) {
  const d = useDemo();
  const copy = (d.content["note-" + page] ?? d.content[page])?.[+en]?.trim();
  return copy ? (
    <section className={s.page}>
      <p>{copy}</p>
    </section>
  ) : null;
}

export function DemoAdditions({ en }: { en: boolean }) {
  const d = useDemo();
  const { setBag } = useShop();
  const extra = catalogue(d).filter((p) => p.id >= sourceCount);
  return extra.length ? (
    <section className={s.page}>
      <h2>{tr(en, "كتب تجريبية إضافية", "Demo catalogue additions")}</h2>
      {extra.map((p) => (
        <article className={s.panel} key={p.id}>
          <h3>{p.title[+en]}</h3>
          <p>
            {p.author[+en]} · {usd(p.cents, en)}
          </p>
          <button
            disabled={!p.cents || !p.stock}
            onClick={() =>
              setBag((old) => ({
                ...old,
                [p.id]: Math.min(p.stock, (old[p.id] || 0) + 1),
              }))
            }
          >
            {tr(en, "أضف إلى السلة", "Add to cart")}
          </button>
        </article>
      ))}
    </section>
  ) : null;
}
