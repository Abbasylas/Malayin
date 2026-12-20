"use client";
/**
 * Order tracking, request flow and the simulated notification views.
 * Everything here describes the browser-local demo workspace; nothing is sent anywhere.
 */
import { useEffect, useRef, useState } from "react";
import {
  adminActions,
  customerRequest,
  deliveredAt,
  RETURN_WINDOW_MS,
  type AdminAction,
  type Command,
  type Notice,
  type Order,
  type Pair,
  type Status,
} from "./domain";
import { command, useDemo } from "./store";
import { invoice } from "./invoice";
import { digits, num, orderRef, usd, when } from "./format";
import { Cover } from "./Cover";
import s from "./Demo.module.css";
import t from "./Tracking.module.css";

const tr = (en: boolean, a: string, b: string) => (en ? b : a);

export const statusNames: Record<Status, Pair> = {
  placed: ["تم الطلب", "Placed"],
  confirmed: ["مؤكد", "Confirmed"],
  preparing: ["قيد التحضير", "Preparing"],
  dispatched: ["في الطريق", "Out for delivery"],
  delivered: ["تم التسليم", "Delivered"],
  "cancel-requested": ["طلب إلغاء", "Cancellation requested"],
  cancelled: ["ملغى", "Cancelled"],
  "return-requested": ["طلب إرجاع", "Return requested"],
  "return-approved": ["أُقرّ الإرجاع", "Return approved"],
  returned: ["تم الإرجاع", "Returned"],
};
const track: Status[] = [
  "placed",
  "confirmed",
  "preparing",
  "dispatched",
  "delivered",
];
const codNames = {
  pending: ["بانتظار الاستلام", "Pending delivery"],
  collected: ["حُصّل نقداً (محاكاة)", "Collected in cash (simulated)"],
  void: ["لم يُحصَّل", "Not collected"],
} as const;
const refundNames = {
  none: ["لا يوجد استرداد", "No refund due"],
  pending: ["بانتظار الاسترداد (محاكاة)", "Refund pending (simulated)"],
  refunded: ["أُعيد المبلغ (محاكاة)", "Refunded (simulated)"],
} as const;
export const demoNote: Pair = [
  "عرض تجريبي: لا يُرسَل أي بريد ولا يُحصَّل أي مبلغ حقيقي.",
  "Demonstration: no email is sent and no real money moves.",
];

function adminLabel(a: AdminAction, en: boolean) {
  if (a.kind === "reject") return tr(en, "رفض الطلب", "Decline request");
  if (a.kind === "approve")
    return a.status === "cancelled"
      ? tr(en, "قبول الإلغاء", "Approve cancellation")
      : tr(en, "قبول الإرجاع", "Approve return");
  if (a.status === "returned" && a.kind === "advance")
    return tr(en, "تسجيل استلام المرتجع", "Mark return received");
  return statusNames[a.status][+en];
}

function Lines({ en, lines }: { en: boolean; lines: Order["lines"] }) {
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

export function Timeline({ en, order }: { en: boolean; order: Order }) {
  const at = (st: Status) =>
    order.events.find((e) => e.status === st && !e.note)?.at;
  const tail = order.events.filter(
    (e) => !track.includes(e.status) || e.note === "rejected",
  );
  const inTrack = track.includes(order.status);
  return (
    <ol
      className={t.timeline}
      aria-label={tr(en, "مراحل الطلب", "Order progress")}
      data-testid="timeline"
    >
      {track.map((st) => {
        const when_ = at(st);
        return (
          <li
            key={st}
            data-step={st}
            data-done={when_ ? "" : undefined}
            aria-current={inTrack && order.status === st ? "step" : undefined}
          >
            <strong>{statusNames[st][+en]}</strong>
            <small>{when_ ? <bdi>{when(when_, en)}</bdi> : tr(en, "لم يحدث بعد", "Not yet")}</small>
          </li>
        );
      })}
      {tail.map((e, i) => (
        <li
          key={"x" + i}
          data-step={e.note ? "rejected" : e.status}
          data-done=""
          data-extra=""
          aria-current={
            !inTrack && i === tail.length - 1 && e.status === order.status
              ? "step"
              : undefined
          }
        >
          <strong>
            {e.note
              ? tr(en, "رُفض الطلب وعادت الحالة السابقة", "Request declined, previous status restored")
              : statusNames[e.status][+en]}
          </strong>
          <small><bdi>{when(e.at, en)}</bdi></small>
        </li>
      ))}
    </ol>
  );
}

export function NoticeItem({ n, en }: { n: Notice; en: boolean }) {
  return (
    <article className={t.notice} data-testid="notice" data-kind={n.kind}>
      <p className={t.noticeTag}>
        {tr(en, "رسالة تجريبية · لم تُرسل", "Demonstration · not sent")}
      </p>
      <h4>{n.subject[+en]}</h4>
      <p className={t.noticeMeta}>
        {tr(en, "إلى", "To")}{" "}
        {n.to ? <bdi dir="ltr">{n.to}</bdi> : tr(en, "(لا بريد مُدخل)", "(no email given)")} ·{" "}
        {when(n.at, en)}
      </p>
      <p>{n.body[+en]}</p>
    </article>
  );
}

export function NoticeList({
  en,
  notices,
  open = false,
}: {
  en: boolean;
  notices: Notice[];
  open?: boolean;
}) {
  const list = [...notices].reverse();
  return (
    <details open={open} className={t.notices} data-testid="notice-list">
      <summary>
        {tr(en, "إشعارات تجريبية داخل التطبيق", "Simulated in-app notifications")}{" "}
        ({num(list.length, en)})
      </summary>
      <p className={t.muted}>{demoNote[+en]}</p>
      {list.length ? (
        list.map((n) => <NoticeItem key={n.id} n={n} en={en} />)
      ) : (
        <p className={t.muted}>{tr(en, "لا إشعارات بعد.", "No notifications yet.")}</p>
      )}
    </details>
  );
}

export function Outbox({ en }: { en: boolean }) {
  const d = useDemo();
  const list = [...(d.notifications ?? [])].reverse();
  return (
    <div className={s.panel} data-testid="outbox">
      <h2>{tr(en, "صندوق الإشعارات التجريبي", "Simulated outbox")}</h2>
      <p className={t.demoBanner}>
        {tr(
          en,
          "عرض تجريبي: هذه الرسائل تُولَّد داخل التطبيق فقط ولم يُرسل أي بريد إلكتروني أو رسالة واتساب.",
          "Demonstration: these messages are generated inside the app. No email or WhatsApp message was sent.",
        )}
      </p>
      {list.length ? (
        list.map((n) => <NoticeItem key={n.id} n={n} en={en} />)
      ) : (
        <p className={t.muted}>{tr(en, "الصندوق فارغ.", "The outbox is empty.")}</p>
      )}
    </div>
  );
}

/** Whole-order card: status, timeline, totals, requests (customer) or actions (administrator). */
export function OrderView({
  en,
  order,
  admin = false,
  onChange,
  open = false,
}: {
  en: boolean;
  order: Order;
  admin?: boolean;
  onChange: (c: Command) => void | Promise<unknown>;
  open?: boolean;
}) {
  const d = useDemo();
  const [ask, setAsk] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const yes = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ask) yes.current?.focus();
  }, [ask]);
  const ref = orderRef(order.id);
  const request = admin ? null : customerRequest(order);
  const pending = ["cancel-requested", "return-requested", "return-approved"].includes(
    order.status,
  );
  const notices = (d.notifications ?? []).filter((n) => n.orderId === order.id);
  const cod = order.cod?.state ?? "pending";
  const refund = order.refund?.state ?? "none";
  const until = new Date(
    Date.parse(deliveredAt(order)) + RETURN_WINDOW_MS,
  ).toISOString();
  const text = (a: string, b: string) => tr(en, a, b);
  async function send(status: Status) {
    setBusy(true);
    try {
      await onChange({
        type: "status",
        id: order.id,
        status,
        email: order.contact.email,
        ref,
      });
    } finally {
      setBusy(false);
      setAsk(null);
    }
  }
  return (
    <article
      className={s.panel}
      data-testid="order"
      data-status={order.status}
      aria-label={text("طلب", "Order") + " " + digits(ref, en)}
    >
      <div className={s.row}>
        <strong>
          {text("رقم الطلب", "Order")}{" "}
          <bdi dir="ltr" data-testid="order-ref">
            {digits(ref, en)}
          </bdi>
        </strong>
        <bdi>{usd(order.total, en)}</bdi>
      </div>
      <p>
        {order.contact.name} · {order.contact.city} ·{" "}
        <bdi dir="ltr">{digits(order.contact.phone, en)}</bdi>
      </p>
      <p className={t.status}>
        {text("الحالة", "Status")}:{" "}
        <strong data-testid="order-status">{statusNames[order.status][+en]}</strong>
      </p>
      <Timeline en={en} order={order} />
      <Lines en={en} lines={order.lines} />
      <dl className={s.totals}>
        <div>
          <dt>{text("المجموع الفرعي", "Subtotal")}</dt>
          <dd>{usd(order.subtotal, en)}</dd>
        </div>
        <div>
          <dt>{text("التوصيل", "Delivery")}</dt>
          <dd>{usd(order.shipping, en)}</dd>
        </div>
        <div>
          <dt>{text("الإجمالي (الدفع عند الاستلام)", "Total (cash on delivery)")}</dt>
          <dd>
            <strong>{usd(order.total, en)}</strong>
          </dd>
        </div>
        <div>
          <dt>{text("الدفع نقداً (محاكاة)", "Cash on delivery (simulated)")}</dt>
          <dd data-testid="cod-status">{codNames[cod][+en]}</dd>
        </div>
        {(refund !== "none" || order.status === "returned") && (
          <div>
            <dt>{text("الاسترداد (محاكاة)", "Refund (simulated)")}</dt>
            <dd data-testid="refund-status">{refundNames[refund][+en]}</dd>
          </div>
        )}
      </dl>
      {pending && !admin && (
        <p className={t.muted} role="note">
          {order.status === "return-approved"
            ? text(
                "أُقرّ الإرجاع. ستسجّل الدار الاستلام عند وصول الكتب.",
                "Return approved. The publisher will mark it received when the books arrive.",
              )
            : text(
                "طلبك قيد مراجعة الدار. يبقى الطلب كاملاً دون تعديل جزئي.",
                "Your request is with the publisher. Requests apply to the whole order.",
              )}
        </p>
      )}
      {!admin && order.status === "delivered" && request === "return-requested" && (
        <p className={t.muted}>
          {text("يمكن طلب إرجاع الطلب كاملاً حتى", "A whole-order return can be requested until")}{" "}
          <bdi>{when(until, en)}</bdi>
        </p>
      )}
      {!admin && order.status === "delivered" && !request && (
        <p className={t.muted}>
          {text("انتهت مهلة الإرجاع (١٤ يوماً).", "The 14-day return window has ended.")}
        </p>
      )}
      <p className={t.muted}>{demoNote[+en]}</p>
      <div className={s.row}>
        <button onClick={() => void invoice(order, en)}>
          {text("تحميل الفاتورة PDF", "Download invoice PDF")}
        </button>
        {request && (
          <button
            data-testid={request === "cancel-requested" ? "request-cancel" : "request-return"}
            onClick={() => setAsk(request)}
            disabled={busy}
          >
            {request === "cancel-requested"
              ? text("طلب إلغاء الطلب", "Request cancellation")
              : text("طلب إرجاع الطلب", "Request return")}
          </button>
        )}
        {admin && adminActions(order).length > 0 && (
          <label className={t.statusPick}>
            <span>{text("حالة الطلب", "Order status")}</span>
            <select
              data-testid={"status-select-" + order.id}
              disabled={busy}
              value=""
              onChange={(e) => {
                const [, status] = e.target.value.split(":");
                if (status) void send(status as Status);
              }}
            >
              <option value="" disabled>
                {statusNames[order.status][+en]} · {text("اختر الحالة التالية", "choose next status")}
              </option>
              {adminActions(order).map((a) => (
                <option key={a.kind + a.status} value={a.kind + ":" + a.status}>
                  {adminLabel(a, en)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {ask && (
        <div
          role="alertdialog"
          aria-labelledby={"ask-t-" + order.id}
          aria-describedby={"ask-d-" + order.id}
          className={t.ask}
          onKeyDown={(e) => e.key === "Escape" && setAsk(null)}
        >
          <strong id={"ask-t-" + order.id}>
            {ask === "cancel-requested"
              ? text("طلب إلغاء الطلب كاملاً؟", "Request cancellation of the whole order?")
              : text("طلب إرجاع الطلب كاملاً؟", "Request return of the whole order?")}
          </strong>
          <p id={"ask-d-" + order.id}>
            {text(
              "لا يمكن إلغاء أو إرجاع جزء من الطلب. ستراجع الدار الطلب (محاكاة).",
              "Partial cancellations and returns are not available. The publisher will review the request (simulation).",
            )}
          </p>
          <div className={s.row}>
            <button
              ref={yes}
              className={s.primary}
              data-testid="confirm-request"
              disabled={busy}
              onClick={() => void send(ask)}
            >
              {text("نعم، أرسل الطلب", "Yes, send the request")}
            </button>
            <button onClick={() => setAsk(null)}>
              {text("إبقاء الطلب كما هو", "Keep the order as it is")}
            </button>
          </div>
        </div>
      )}
      <NoticeList en={en} notices={notices} open={open} />
    </article>
  );
}

const findOrder = (orders: Order[], ref: string) => {
  const key = ref.trim();
  return orders.find(
    (o) => o.id === key || orderRef(o.id) === key.toUpperCase(),
  );
};

/** Guest-friendly lookup by the order reference shown on the confirmation and in the invoice. */
export function TrackForm({
  en,
  onTrack,
}: {
  en: boolean;
  onTrack: (ref: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <form
      className={s.panel}
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onTrack(value.trim());
      }}
    >
      <h2>{tr(en, "تتبع طلب برقم المرجع", "Track an order by reference")}</h2>
      <label>
        {tr(en, "رقم الطلب (مثل ML-00000000)", "Order reference (e.g. ML-00000000)")}
        <input
          dir="ltr"
          name="reference"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button type="submit" className={s.primary}>
        {tr(en, "تتبع الطلب", "Track order")}
      </button>
    </form>
  );
}

export function TrackOrder({
  en,
  reference,
  onBack,
  onTrack,
}: {
  en: boolean;
  reference: string;
  onBack: () => void;
  onTrack: (ref: string) => void;
}) {
  const d = useDemo();
  const [error, setError] = useState("");
  const order = findOrder(d.orders, reference);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus();
  }, [reference]);
  return (
    <>
      <h1 ref={head} tabIndex={-1}>
        {tr(en, "تتبع الطلب", "Order tracking")}
      </h1>
      {order ? (
        <OrderView
          en={en}
          order={order}
          open
          onChange={(c) =>
            command(c).catch((e) => {
              setError(
                /window/i.test(String(e))
                  ? tr(en, "انتهت مهلة الإرجاع.", "The return window has ended.")
                  : tr(en, "تعذّر إرسال الطلب.", "The request could not be sent."),
              );
            })
          }
        />
      ) : (
        <>
          <div className={s.panel} role="alert">
            <p>
              {tr(
                en,
                "لا يوجد طلب بهذا الرقم في مساحة العرض الخاصة بهذا المتصفح.",
                "No order with this reference exists in this browser's demo workspace.",
              )}
            </p>
          </div>
          <TrackForm en={en} onTrack={onTrack} />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button onClick={onBack}>{tr(en, "حسابي وطلباتي", "My account and orders")}</button>
    </>
  );
}
