"use client";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useShop } from "../Shared";
import { books } from "../data";
import { command, useDemo } from "./store";
import {
  availability,
  product,
  sample,
  validContact,
  type Availability,
} from "./domain";
import { copies, num, titles, usd } from "./format";
import { Cover } from "./Cover";
import s from "./Cart.module.css";

export const reasons: Record<Exclude<Availability, "ok">, [string, string]> = {
  out: ["نفد المخزون التجريبي", "Out of stock in the demo inventory"],
  price: ["السعر غير مؤكد", "Price not confirmed"],
  archived: ["لم يعد متاحاً", "No longer available"],
  limit: ["الكمية أكبر من المخزون", "Quantity is above the available stock"],
};

export function CartView({ en }: { en: boolean }) {
  const { bag, setBag } = useShop();
  const d = useDemo();
  const t = (a: string, b: string) => (en ? b : a);
  const base = en ? "/en" : "/ar";
  const ids = Object.keys(bag)
    .map(Number)
    .filter((i) => bag[i] > 0);
  const lines = ids.map((id) => {
    const p = product(d, id);
    return { id, p, quantity: bag[id], state: availability(d, id, bag[id]) };
  });
  const buyable = lines.filter((l) => l.state === "ok");
  const blocked = lines.filter((l) => l.state !== "ok");
  const subtotal = buyable.reduce((n, l) => n + l.p!.cents * l.quantity, 0);
  const [quoting, quoteFor] = useState<number | null>(null);
  const [who, setWho] = useState({ name: "", phone: "" });
  const [note, setNote] = useState("");
  const set = (id: number, quantity: number) =>
    setBag((old) => {
      const next = { ...old };
      if (quantity > 0) next[id] = quantity;
      else delete next[id];
      return next;
    });
  async function request(id: number) {
    const contact = {
      ...sample,
      email: "",
      ...who,
      notes: "Quotation request (demo)",
    };
    if (!validContact(contact)) {
      setNote(
        t(
          "أدخل اسماً ورقم هاتف صحيحاً.",
          "Enter a name and a valid phone number.",
        ),
      );
      return;
    }
    try {
      await command({ type: "quote", id, contact });
      setNote(
        t(
          "سُجّل طلب عرض السعر التجريبي. لم يُرسل أي بريد.",
          "Demo quotation request recorded. No email was sent.",
        ),
      );
      quoteFor(null);
    } catch {
      setNote(t("تعذّر تسجيل الطلب.", "Could not record the request."));
    }
  }
  if (!lines.length)
    return (
      <>
        <h1>{t("سلة التسوق", "Shopping cart")}</h1>
        <div className={s.empty}>
          <h2>{t("سلّتك فارغة", "Your cart is empty")}</h2>
          <p>
            {t(
              "أضف كتباً من الفهرس لتراجع الكميات والمجموع قبل إتمام طلب تجريبي. الدفع عند الاستلام فقط ولا يُحصَّل أي مبلغ.",
              "Add books from the catalogue to review quantities and totals before a demo order. Cash on delivery only; nothing is charged.",
            )}
          </p>
          <div className={s.emptyActions}>
            <Link className={s.primary} href={base + "/browse"}>
              {t("تصفح الكتب", "Browse books")}
            </Link>
            <Link className={s.textlink} href={base + "/new"}>
              {t("أحدث الإصدارات", "Latest releases")}
            </Link>
            <Link className={s.textlink} href={base + "/account"}>
              {t("تتبع طلب سابق", "Track an earlier order")}
            </Link>
          </div>
        </div>
      </>
    );
  return (
    <>
      <h1>{t("سلة التسوق", "Shopping cart")}</h1>
      <p className={s.count} data-testid="cart-count" role="status">
        {copies(buyable.reduce((n, l) => n + l.quantity, 0), en)} · {titles(buyable.length, en)}
        {blocked.length > 0 && (
          <strong className={s.attention}>
            {" · "}
            {t(`${num(blocked.length, false)} يحتاج مراجعة`, `${num(blocked.length, true)} need${blocked.length === 1 ? "s" : ""} attention`)}
          </strong>
        )}
      </p>
      <div className={s.layout}>
        <div>
          {lines.map((l) => {
            const title = l.p?.title[+en] ?? "№ " + l.id;
            const max = Math.min(99, l.p?.stock ?? 0);
            return (
              <article
                className={s.line}
                key={l.id}
                data-testid={"cart-line-" + l.id}
                data-state={l.state}
              >
                <div className={s.cover}>
                  <Cover id={l.id} en={en} />
                </div>
                <div className={s.body}>
                  {books[l.id] && l.state !== "archived" ? (
                    <Link href={base + "/book/" + l.id}>{title}</Link>
                  ) : (
                    <strong>{title}</strong>
                  )}
                  <p>{l.p?.author[+en]}</p>
                  {l.p?.cents ? (
                    <p>
                      <bdi>{usd(l.p.cents, en)}</bdi>
                      {l.p.stock > 0 && l.p.stock <= 5 && (
                        <>
                          {" · "}
                          {en
                            ? `Only ${num(l.p.stock, true)} left`
                            : `بقي ${num(l.p.stock, false)} فقط`}
                        </>
                      )}
                    </p>
                  ) : null}
                  {l.state !== "ok" && (
                    <p role="alert" className={s.warn}>
                      {reasons[l.state][+en]}
                    </p>
                  )}
                  <div className={s.actions}>
                    {l.state === "ok" || l.state === "limit" ? (
                      <div
                        className={s.stepper}
                        role="group"
                        aria-label={t("الكمية", "Quantity")}
                      >
                        <button
                          aria-label={t("إنقاص الكمية", "Decrease quantity")}
                          onClick={() => set(l.id, l.quantity - 1)}
                        >
                          <Minus size={16} />
                        </button>
                        <output aria-live="polite">
                          {num(l.quantity, en)}
                        </output>
                        <button
                          data-testid="cart-plus"
                          disabled={l.quantity >= max}
                          aria-label={t("زيادة الكمية", "Increase quantity")}
                          onClick={() => set(l.id, l.quantity + 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    ) : (
                      <span className={s.fixed}>
                        {t("الكمية", "Qty")} {num(l.quantity, en)}
                      </span>
                    )}
                    {l.state === "limit" && (
                      <button onClick={() => set(l.id, max)}>
                        {en
                          ? `Reduce to ${num(max, true)}`
                          : `خفض إلى ${num(max, false)}`}
                      </button>
                    )}
                    {(l.state === "out" || l.state === "price") && (
                      <button onClick={() => quoteFor(quoting === l.id ? null : l.id)}>
                        {t("طلب عرض سعر", "Request quotation")}
                      </button>
                    )}
                    <button className={s.link} onClick={() => set(l.id, 0)}>
                      {t("إزالة", "Remove")}
                    </button>
                  </div>
                  {quoting === l.id && (
                    <div className={s.quote}>
                      {(
                        [
                          ["name", t("الاسم", "Name"), "text"],
                          ["phone", t("هاتف تجريبي", "Fictional phone"), "tel"],
                        ] as const
                      ).map(([k, label, type]) => (
                        <label key={k}>
                          {label}
                          <input
                            type={type}
                            value={who[k]}
                            onChange={(e) =>
                              setWho({ ...who, [k]: e.target.value })
                            }
                          />
                        </label>
                      ))}
                      <button className={s.primary} onClick={() => void request(l.id)}>
                        {t("إرسال طلب العرض (تجريبي)", "Record quotation request (demo)")}
                      </button>
                    </div>
                  )}
                </div>
                <bdi className={s.total}>
                  {l.state === "ok" && l.p
                    ? usd(l.p.cents * l.quantity, en)
                    : "—"}
                </bdi>
              </article>
            );
          })}
          {note && <p role="status">{note}</p>}
          <Link className={s.textlink} href={base + "/browse"}>
            {t("متابعة التصفح", "Continue browsing")}
          </Link>
        </div>
        <aside className={s.summary}>
          <h2>{t("ملخص الطلب", "Order summary")}</h2>
          <dl>
            <div>
              <dt>{t("المجموع الفرعي", "Subtotal")}</dt>
              <dd>
                <bdi data-testid="cart-subtotal">{usd(subtotal, en)}</bdi>
              </dd>
            </div>
            <div>
              <dt>{t("التوصيل (لبنان)", "Delivery (Lebanon)")}</dt>
              <dd>
                {t("يُحسب عند الدفع", "Calculated at checkout")}
              </dd>
            </div>
          </dl>
          <p>
            {en
              ? `Delivery is ${usd(d.settings.beirut, true)} in Beirut and ${usd(d.settings.elsewhere, true)} elsewhere in Lebanon. Payment is cash on delivery.`
              : `التوصيل ${usd(d.settings.beirut, false)} في بيروت و${usd(d.settings.elsewhere, false)} في باقي لبنان. الدفع نقداً عند الاستلام.`}
          </p>
          <p>
            {t(
              "نسخة تجريبية: الطلبات والعملاء وهميون ولا يوجد دفع أو بريد حقيقي.",
              "Demo: orders and customers are fictional; no real payment or email.",
            )}
          </p>
          {blocked.length > 0 && (
            <p role="alert" className={s.warn}>
              {t(
                "أزل الكتب غير المتاحة أو اطلب عرض سعر لها قبل إتمام الطلب.",
                "Remove unavailable titles, or request a quotation for them, before checkout.",
              )}
            </p>
          )}
          {blocked.length || !buyable.length ? (
            <button className={s.primary} disabled>
              {t("إتمام الطلب", "Checkout")}
            </button>
          ) : (
            <Link className={s.primary} href={base + "/checkout"}>
              {t("إتمام الطلب", "Checkout")}
            </Link>
          )}
        </aside>
      </div>
    </>
  );
}
