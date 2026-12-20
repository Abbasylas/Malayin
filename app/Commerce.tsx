"use client";

import Link from "next/link";
import {useDemo,command} from "./demo/store";
import {product,sample} from "./demo/domain";
import { useRef, useState, type FormEvent } from "react";
import {
  Plus,
  Minus,
  Heart,
  Share2,
  ShoppingBag,
  ZoomIn,
  X,
} from "lucide-react";
import { Card, Binding, useShop } from "./Shared";
import { CartView } from "./demo/Cart";
import { copies, num, usd } from "./demo/format";
import { books, brand, bios, pair, type Bag } from "./data";
import { validEmail, validLine } from "./validation";
import s from "./Commerce.module.css";

type Props = { page: string; id: string; en: boolean };
const language = (en: boolean) => {
  const t = (ar: string, english: string) => (en ? english : ar);
  return {
    t,
    l: en ? 1 : 0,
    base: en ? "/en" : "/ar",
    price: (n: number) =>
      n > 0 ? usd(Math.round(n * 100), en) : t("السعر عند الطلب", "Price on request"),
  };
};

function Stepper({
  en,
  count,
  set,
}: {
  en: boolean;
  count: number;
  set: (n: number) => void;
}) {
  const { t } = language(en);
  return (
    <div
      className={s.stepper}
      role="group"
      aria-label={t("الكمية", "Quantity")}
    >
      <button
        disabled={count <= 1}
        aria-label={t("إنقاص الكمية", "Decrease quantity")}
        onClick={() => set(count - 1)}
      >
        <Minus size={16} />
      </button>
      <output>{num(count, en)}</output>
      <button
        disabled={count >= 99}
        data-testid="cart-plus"
        aria-label={t("زيادة الكمية", "Increase quantity")}
        onClick={() => set(count + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

function Product({ en, i }: { en: boolean; i: number }) {
  const { bag, setBag, wishes, toggle } = useShop();
  const { t, l, price, base } = language(en);
  const demo = useDemo();
  const {
    entry: e,
    writer,
    title: sourceTitle,
    author: sourceAuthor,
    topic,
    summary: sourceSummary,
    image,
    archiveCover,
    price: sourceAmount,
    retailer,
  } = books[i];
  const offer=product(demo,i);
  const title=offer?.title??sourceTitle,author=offer?.author??sourceAuthor,summary=offer?.description??sourceSummary,amount=offer?offer.cents/100:sourceAmount;
  const [failedCover, setFailedCover] = useState("");
  const displayImage = image && failedCover !== image ? image : null;
  const [count, set] = useState(1);
  const [copied, copy] = useState("");
  const [added, add] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const related = books
    .filter(
      (b) =>
        !b.entry.demo && b.i !== i && b.topic === topic && b.writer !== writer,
    )
    .slice(0, 4);
  const more = writer
    ? books
        .filter((b) => !b.entry.demo && b.i !== i && b.writer === writer)
        .slice(0, 4)
    : [];
  const bio = bios.find(([id]) => books[id].writer === writer)?.[1][l];
  const saved = wishes.includes(i);
  const a = e.archive?.[0];
  const missing = t("غير موثّق", "Unconfirmed");
  const facts = [
    [t("الناشر", "Publisher"), brand[l]],
    [t("رمز الكتاب", "Catalogue number"), e.code],
    [t("الرقم الدولي أو الباركود", "ISBN or barcode"), e.isbn],
    [t("سنة النشر", "Publication year"), e.year],
    [t("الصفحات", "Pages"), e.pages || a?.pages],
    [t("الأبعاد", "Dimensions"), a?.size?.replace("cm", t("سم", "cm"))],
    [
      t("التجليد", "Binding"),
      a?.binding
        ? en
          ? a.binding === "غلاف"
            ? "Paperback"
            : "Hardback"
          : a.binding
        : null,
    ],
    [t("الفئة العمرية", "Reading age"), e.age],
    [t("المترجم", "Translator"), null],
    [t("الطبعة", "Edition"), null],
    [
      t("اللغة", "Language"),
      i === 1
        ? t("الإنكليزية والعربية", "English and Arabic")
        : i < 9
          ? t("العربية", "Arabic")
          : null,
    ],
  ];
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: title[l], url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        copy(t("تم نسخ الرابط", "Link copied"));
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") copy(location.href);
    }
  }
  return (
    <>
      <nav className={s.trail}>
        <Link href={base + "/browse"}>{t("الكتب", "Books")}</Link>
        {topic && (
          <>
            {" "}
            /{" "}
            <Link href={base + "/category/" + encodeURIComponent(topic)}>
              {pair(e.topic)[l]}
            </Link>
          </>
        )}
      </nav>
      <article className={s.spread}>
        <div className={s.coverView}>
          {displayImage ? (
            <button
              className={s.plate}
              aria-label={t("تكبير الغلاف", "Enlarge cover")}
              onClick={() => modal.current?.showModal()}
            >
              <img
                alt={title[l]}
                src={"/" + displayImage}
                onError={() => setFailedCover(displayImage)}
              />
              <ZoomIn size={24} />
            </button>
          ) : (
            <div className={s.plate}>
              <div className={s.fallbackCover}>
                <Binding i={i} fallbackOnly />
              </div>
            </div>
          )}
          <p className={s.coverNote}>
            {displayImage
              ? archiveCover
                ? t(
                    "غلاف من فهرس الدار لعام ٢٠١٨ · قد تختلف الطبعة",
                    "Cover from the publisher’s 2018 catalogue · edition may differ",
                  )
                : null
              : t(
                  "تصميم توضيحي · لم تتوفر صورة الغلاف الأصلي",
                  "Illustrative binding · original cover unavailable",
                )}
          </p>
        </div>
        <dialog
          className={s.zoom}
          ref={modal}
          aria-label={title[l]}
          onClick={() => modal.current?.close()}
        >
          <button aria-label={t("إغلاق", "Close")}>
            <X />
          </button>
          {displayImage && <img src={"/" + displayImage} alt={title[l]} />}
        </dialog>
        <div className={s.edition}>
          <h1>{title[l]}</h1>
          {writer && (
            <Link
              className={s.byline}
              href={base + "/author/" + encodeURIComponent(writer)}
            >
              {author[l]}
            </Link>
          )}
          {en && (
            <small>
              English titles and summaries include editorial translations.
            </small>
          )}
          <div className={s.offer}>
            <strong>{price(amount)}</strong>
            {offer && amount > 0 && (
              <p className={s.availability} data-testid="availability">
                {offer.archived
                  ? t("مؤرشف · غير متاح", "Archived · unavailable")
                  : offer.stock < 1
                    ? t("نفدت النسخ", "Out of stock")
                    : t("مخزون تجريبي: ", "Demo stock: ") + num(offer.stock, en) +
                      ((bag[i] || 0) > 0 ? " · " + copies(bag[i], en) + t(" في السلة", " in bag") : "")}
              </p>
            )}
            {e.juniorPrice &&
              e.generalPrice &&
              e.juniorPrice !== e.generalPrice && (
                <p>
                  {t("سعر قائمة الناشئة", "Youth catalogue price")} ·{" "}
                  {price(Number(e.juniorPrice))}
                </p>
              )}
            <p className={s.fine}>
              {t(
                "يؤكّد الناشر السعر والتوافر قبل الشراء.",
                "Historical price for demonstration. Stock is simulated.",
              )}
            </p>
            {!amount && <button className={s.primary} onClick={()=>void command({type:"quote",id:i,contact:sample}).then(()=>add(true)).catch(()=>{})}>{t("طلب عرض سعر تجريبي","Request demo quotation")}</button>}
            <div className={s.actions}>
              <Stepper en={en} count={count} set={set} />
              <button
                className={s.primary}
                disabled={!product(demo,i)?.cents || !!product(demo,i)?.archived || (bag[i] || 0) + count > (product(demo,i)?.stock??0)}
                onClick={() => {
                  setBag({ ...bag, [i]: (bag[i] || 0) + count });
                  add(true);
                }}
              >
                <ShoppingBag size={18} />
                {t("أضف إلى السلة", "Add to cart")}
              </button>
            </div>
            <div role="status">
              {added && !amount && <span>{t("تم حفظ الاستفسار التجريبي","Demo quotation recorded")}</span>}
              {added && !!amount && (
                <Link className={s.textlink} href={base + "/cart"}>
                  {t("عرض السلة", "View cart")}
                </Link>
              )}
            </div>
            <div className={s.actions}>
              <button aria-pressed={saved} onClick={() => toggle(i)}>
                <Heart size={19} fill={saved ? "currentColor" : "none"} />
                {saved
                  ? t("تم الحفظ", "Saved")
                  : t("أضف إلى المفضلة", "Add to wishlist")}
              </button>
              <button onClick={share}>
                <Share2 size={18} />
                {t("مشاركة", "Share")}
              </button>
              <span role="status">{copied}</span>
            </div>
          </div>
          {summary[l] && <p className={s.summary}>{summary[l]}</p>}
          <details open className={s.facts}>
            <summary>{t("عن الكتاب", "Edition details")}</summary>
            <dl>
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    <bdi>{value || missing}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
            {a && (
              <a
                className={s.textlink}
                href={"/catalogue-2018.pdf#page=" + a.page}
                target="_blank"
                rel="noreferrer"
              >
                {t(
                  "بيانات أرشيفية من فهرس ٢٠١٨",
                  "Historical specifications from the 2018 catalogue",
                )}
              </a>
            )}
            {retailer && (
              <a
                className={s.textlink}
                href={
                  "https://www.neelwafurat.com/itempage.aspx?id=" +
                  retailer +
                  "&search=books"
                }
                target="_blank"
                rel="noreferrer"
              >
                {t("الكتاب على نيل وفرات", "View on Neelwafurat")}
              </a>
            )}
          </details>
          {bio && (
            <div className={s.bio}>
              <h2>{t("عن المؤلف", "About the author")}</h2>
              <p>{bio}</p>
            </div>
          )}
        </div>
      </article>
      {[more, related].map(
        (rows, n) =>
          rows.length > 0 && (
            <section key={n} className={s.shelf}>
              <h2>
                {n
                  ? t("كتب ذات صلة", "Related books")
                  : t("للمؤلف نفسه", "More by this author")}
              </h2>
              <div>
                {rows.map((b) => (
                  <Card key={b.i} i={b.i} />
                ))}
              </div>
            </section>
          ),
      )}
    </>
  );
}

type Status = "idle" | "busy" | "invalid" | "draft" | "saved" | "error";
function RequestForm({ en, bag }: { en: boolean; bag?: Bag }) {
  const { t, l } = language(en);
  const [status, set] = useState<Status>("idle");
  const [note, write] = useState("");
  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    const [name, city, email] = ["name", "city", "email"].map((key) =>
      String(data.get(key) || "").trim(),
    );
    if (!validEmail(email) || (bag && (!validLine(name) || !validLine(city)))) {
      set("invalid");
      return;
    }
    set("busy");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          email,
          locale: en ? "en" : "ar",
          kind: bag ? "inquiry" : "newsletter",
          bag,
        }),
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (bag && result.status === "draft")
        write(
          [
            t("مرحباً، أنا ", "Hello, I’m ") + name + " · " + city,
            t(
              "أرغب بتأكيد سعر وتوافر الكتب التالية",
              "Please confirm prices and availability for these books",
            ),
            ...Object.keys(bag).map(
              (k) =>
                books[+k].entry.code +
                " — " +
                books[+k].title[l] +
                " × " +
                bag[+k],
            ),
          ].join("\n"),
        );
      set(result.status);
    } catch {
      set("error");
    }
  }
  return (
    <form
      className={bag ? s.fields : s.news}
      onSubmit={submit}
      noValidate
      onChange={() => set("idle")}
    >
      {bag && (
        <>
          <label>
            {t("الاسم الكامل", "Full name")}
            <input
              required
              name="name"
              minLength={2}
              maxLength={100}
              autoComplete="name"
            />
          </label>
          <label>
            {t("مدينة التوصيل", "Delivery city")}
            <input
              required
              name="city"
              minLength={2}
              maxLength={100}
              autoComplete="address-level2"
            />
          </label>
        </>
      )}
      <label>
        {bag && t("البريد الإلكتروني", "Email")}
        <input
          aria-label={t("البريد الإلكتروني", "Email")}
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder={bag ? "" : t("بريدك الإلكتروني", "Your email address")}
        />
      </label>
      <button
        type="submit"
        className={bag ? s.primary : undefined}
        disabled={status === "busy" || status === "saved"}
      >
        {status === "busy"
          ? "…"
          : bag
            ? t("تحضير الاستفسار", "Prepare inquiry")
            : t("اشتراك", "Subscribe")}
      </button>
      <div role="status">
        {status === "invalid" &&
          (bag
            ? t(
                "أدخل الاسم والمدينة بحرفين على الأقل وبريداً إلكترونياً صحيحاً.",
                "Enter at least two characters for name and city, and a valid email.",
              )
            : t("أدخل بريداً إلكترونياً صحيحاً.", "Enter a valid email."))}
        {status === "error" &&
          t(
            "تعذّر حفظ الطلب. حاول مرة أخرى.",
            "Unable to save your request. Please try again.",
          )}
        {status === "saved" &&
          (bag
            ? t(
                "حُفظ استفسارك دون حجز أو دفع.",
                "Inquiry recorded. No reservation or payment was made.",
              )
            : t("سجّلنا طلب الاشتراك.", "Subscription request recorded."))}
        {status === "draft" &&
          (bag ? (
            <>
              <p>
                {t(
                  "مسودة فقط. لم يُرسل أي طلب. راجع الرسالة وأرسلها بنفسك.",
                  "Draft only. Nothing has been sent. Review and send the message yourself.",
                )}
              </p>
              <a
                className={s.textlink}
                target="_blank"
                rel="noreferrer"
                href={
                  "https://wa.me/9613259695?text=" + encodeURIComponent(note)
                }
              >
                {t("مراجعة المسودة في واتساب", "Review draft in WhatsApp")}
              </a>
            </>
          ) : (
            t(
              "الاشتراك غير متاح في المعاينة. لم يُحفظ بريدك.",
              "Subscriptions are unavailable in preview. Your email was not saved.",
            )
          ))}
      </div>
    </form>
  );
}

/** Prototype only: validates the field and explains that nothing is stored or sent. No network request. */
export function Newsletter({ en }: { en: boolean }) {
  const { t } = language(en);
  const [state, set] = useState<"idle" | "invalid" | "demo">("idle");
  return (
    <form
      className={s.news}
      noValidate
      onChange={() => set("idle")}
      onSubmit={(ev) => {
        ev.preventDefault();
        set(validEmail(String(new FormData(ev.currentTarget).get("email") || "").trim()) ? "demo" : "invalid");
      }}
    >
      <label>
        <input
          aria-label={t("البريد الإلكتروني", "Email")}
          type="email"
          name="email"
          maxLength={254}
          autoComplete="off"
          placeholder={t("بريدك الإلكتروني", "Your email address")}
        />
      </label>
      <button type="submit">{t("اشتراك", "Subscribe")}</button>
      <div role="status">
        {state === "invalid" && t("أدخل بريداً إلكترونياً صحيحاً.", "Enter a valid email.")}
        {state === "demo" &&
          t(
            "نموذج تجريبي: لم يُحفظ بريدك ولم يُرسل شيء.",
            "Prototype only: your email was not saved and nothing was sent.",
          )}
      </div>
    </form>
  );
}

export default function Commerce({ page, en, id }: Props) {
  const { bag, setBag, wishes } = useShop();
  const { t, l, price, base } = language(en);
  const demo=useDemo();
  const checkout = page === "checkout",
    wish = page === "wishlist";
  const list = (wish ? wishes : Object.keys(bag).map(Number)).filter(
    (i) => wish ? !!books[i] && !books[i].entry.demo : !!product(demo,i),
  );
  const total = list.every((i) => !!product(demo,i)?.cents)
    ? list.reduce((n, i) => n + (product(demo,i)?.cents??0) * bag[i], 0) /
      100
    : 0;
  function change(i: number, count: number) {
    const next = { ...bag };
    if (count) next[i] = count;
    else delete next[i];
    setBag(next);
  }
  if (page === "cart")
    return (
      <div className={s.page}>
        <CartView en={en} />
      </div>
    );
  return (
    <div className={s.page}>
      {page === "book" && books[+id] ? (
        <Product key={id} i={+id} en={en} />
      ) : (
        <>
          <h1>
            {wish
              ? t("المفضلة", "Wishlist")
              : checkout
                ? t("إتمام الطلب", "Checkout")
                : t("سلة التسوق", "Shopping cart")}
          </h1>
          {!list.length ? (
            <div className={s.empty}>
              <p>
                {wish
                  ? t("لم تحفظ أي كتاب بعد.", "No saved titles yet.")
                  : t("سلّتك فارغة.", "Your cart is empty.")}
              </p>
              <Link className={s.primary} href={base + "/browse"}>
                {t("تصفح الكتب", "Browse books")}
              </Link>
            </div>
          ) : wish ? (
            <section className={s.shelf}>
              <div>
                {list.map((i) => (
                  <Card key={i} i={i} />
                ))}
              </div>
            </section>
          ) : (
            <div className={s.checkout}>
              <div>
                {list.map((i) => {
                  const b = books[i];
                  const offer=product(demo,i)!;
                  return (
                    <article className={s.row} key={i}>
                      {b?.image ? (
                        <img src={"/" + b.image} alt="" />
                      ) : (
                        <span>№ {offer.code}</span>
                      )}
                      <div>
                        {b ? <Link href={base + "/book/" + i}>{offer.title[l]}</Link> : <strong>{offer.title[l]}</strong>}
                        <p>{offer.author[l]}</p>
                        {checkout ? (
                          "× " + bag[i]
                        ) : (
                          <div className={s.actions}>
                            <Stepper
                              count={bag[i]}
                              set={(v) => change(i, v)}
                              en={en}
                            />
                            <button
                              className={s.textlink}
                              onClick={() => change(i, 0)}
                            >
                              {t("إزالة", "Remove")}
                            </button>
                          </div>
                        )}
                      </div>
                      <bdi>{price((product(demo,i)?.cents??0)/100 * bag[i])}</bdi>
                    </article>
                  );
                })}
                <Link
                  className={s.textlink}
                  href={base + (checkout ? "/cart" : "/browse")}
                >
                  {checkout
                    ? t("تعديل السلة", "Edit cart")
                    : t("متابعة التصفح", "Continue browsing")}
                </Link>
              </div>
              <aside>
                <h2>{t("المجموع الفرعي", "Subtotal")}</h2>
                <strong>
                  {total
                    ? price(total)
                    : t("بانتظار تأكيد السعر", "Pending price confirmation")}
                </strong>
                <p>
                  {t(
                    "هذا استفسار فقط. تؤكّد الدار التوافر والأسعار وتكاليف الشحن قبل الدفع.",
                    "Simulated ordering only. Review delivery charges at checkout.",
                  )}
                </p>
                {list.length > 100 ? (
                  t(
                    "اختر مئة عنوان أو أقل للاستفسار.",
                    "Choose up to 100 titles per inquiry.",
                  )
                ) : checkout ? (
                  <RequestForm en={en} bag={bag} />
                ) : (
                  <Link href={base + "/checkout"} className={s.primary}>
                    {t("إتمام الطلب", "Checkout")}
                  </Link>
                )}
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}
