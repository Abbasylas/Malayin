import { books, type Pair } from "../data";
import { digits, latinDigits, orderRef } from "./format";
import { contentIndex, notePages } from "./contentRegistry";
import {
  cleanHero,
  demoCode,
  LOW_STOCK,
  MEDIA_KEYS,
  OPENING_IDS,
  sampleStock,
  validHero,
  validMedia,
  type HeroMap,
} from "./rules";
export type { HeroCopy, HeroMap } from "./rules";
export type { Pair } from "../data";

export type Product = {
  id: number;
  title: Pair;
  author: Pair;
  description: Pair;
  cents: number;
  stock: number;
  archived: boolean;
  code: string;
};
export type Contact = {
  name: string;
  email: string;
  phone: string;
  country: "Lebanon";
  city: string;
  address: string;
  notes: string;
};
export type Status =
  | "placed"
  | "confirmed"
  | "preparing"
  | "dispatched"
  | "delivered"
  | "cancel-requested"
  | "cancelled"
  | "return-requested"
  | "return-approved"
  | "returned";
export type NoticeKind =
  | "placed"
  | "confirmed"
  | "preparing"
  | "dispatched"
  | "delivered"
  | "cancel-requested"
  | "cancelled"
  | "return-requested"
  | "return-approved"
  | "returned"
  | "rejected";
/** A simulated e-mail kept in the demo outbox. Nothing is ever sent. */
export type Notice = {
  id: string;
  orderId: string;
  to: string;
  locale: "ar" | "en";
  kind: NoticeKind;
  subject: Pair;
  body: Pair;
  at: string;
};
export type Order = {
  id: string;
  at: string;
  contact: Contact;
  lines: {
    id: number;
    title: Pair;
    code: string;
    cents: number;
    quantity: number;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  status: Status;
  events: { status: Status; at: string; note?: "rejected" }[];
  /** Language the customer used when placing the order (notification language). */
  locale?: "ar" | "en";
  /** Status held before a cancellation or return request; a rejection restores it. */
  prior?: Status;
  /** Simulated delivery time; the 14-day return window starts here. */
  deliveredAt?: string;
  /** True once the order's stock has been put back (guards against double release). */
  stockReleased?: boolean;
  /** Simulated cash on delivery. No money moves. */
  cod?: { state: "pending" | "collected" | "void"; at?: string };
  /** Simulated refund of collected cash after a returned order. */
  refund?: { state: "none" | "pending" | "refunded"; at?: string };
};
export type Demo = {
  version: number;
  products: Record<number, Product>;
  orders: Order[];
  notifications?: Notice[];
  customers: Contact[];
  quotes?: { id: number; contact: Contact; at: string }[];
  settings: {
    beirut: number;
    elsewhere: number;
    opening: number;
    /** Per-featured-book overrides of the hero legend (admin editable). */
    hero?: HeroMap;
  };
  content: Record<string, Pair>;
  media: Record<string, string>;
};
export const sample: Contact = {
  name: "Demo Reader",
  email: "reader@example.test",
  phone: "00000000",
  country: "Lebanon",
  city: "Beirut",
  address: "Example street, building 1",
  notes: "Fictional demo address",
};
const source = books.map((b) => ({
  id: b.i,
  title: b.title,
  author: b.author,
  description: b.summary,
  cents: Math.round(b.price * 100),
  stock: sampleStock(b.i),
  archived: !!b.entry.demo,
  code: b.entry.code,
}));
/** Number of genuine catalogue titles. Demo books use IDs from here upwards. */
export const sourceCount = source.length;
export function isSourceId(id: number) {
  return Number.isInteger(id) && id >= 0 && id < source.length;
}
export function product(state: Demo, id: number): Product | undefined {
  return state.products[id] ?? source[id];
}
export function catalogue(state: Demo) {
  return [
    ...source.map((p) => product(state, p.id)!),
    ...Object.values(state.products).filter((p) => p.id >= source.length),
  ].filter((p) => !p.archived);
}
/** Fictional customers for the sample workspace (all .test addresses). */
const people: Contact[] = [
  { ...sample, name: "Layla Haddad", email: "layla.haddad@example.test", phone: "70111222", city: "Tripoli", address: "Example road, flat 4" },
  { ...sample, name: "Karim Nassar", email: "karim.nassar@example.test", phone: "71222333", city: "Beirut", address: "Sample street, building 9" },
  { ...sample, name: "Nour Aoun", email: "nour.aoun@example.test", phone: "76333444", city: "Sidon", address: "Fictional avenue, floor 2" },
  { ...sample, name: "Rami Khoury", email: "rami.khoury@example.test", phone: "03444555", city: "Beirut", address: "Demo lane, building 3" },
  { ...sample, name: "Maya Saad", email: "maya.saad@example.test", phone: "81555666", city: "Zahle", address: "Example square, house 7" },
];
/**
 * Deterministic sample orders in several statuses, with stock that already reflects them.
 * Reads only the source catalogue; the first order is the original demo order.
 */
function sampleWorld(first: Order, now: string) {
  const priced = source.filter((p) => p.cents > 0 && !p.archived && p.stock >= 4);
  const pick = (k: number) => priced[(k * 37 + 11) % priced.length];
  const day = (n: number) => new Date(Date.parse(now) - n * 86400000).toISOString();
  const spec: [string, Contact, [number, number][], Status[], number][] = [
    ["seed-demo-order-002", people[0], [[0, 1], [1, 2]], ["placed"], 0],
    ["seed-demo-order-003", people[1], [[2, 1]], ["placed", "confirmed", "preparing"], 2],
    ["seed-demo-order-004", people[2], [[3, 2]], ["placed", "confirmed", "preparing", "dispatched"], 4],
    ["seed-demo-order-005", people[3], [[4, 1], [5, 1]], ["placed", "confirmed", "preparing", "dispatched", "delivered"], 12],
    ["seed-demo-order-006", people[4], [[6, 1]], ["placed", "confirmed", "cancel-requested", "cancelled"], 9],
    ["seed-demo-order-007", people[0], [[7, 1]], ["placed", "confirmed", "preparing", "cancel-requested"], 6],
    ["seed-demo-order-008", people[1], [[8, 1]], ["placed", "confirmed", "preparing", "dispatched", "delivered", "return-requested"], 20],
  ];
  const products: Record<number, Product> = {
    1: { ...source[1], stock: source[1].stock - 1 },
  };
  const notifications: Notice[] = [
    notice({ ...first, events: [first.events[0]] }, "placed", now),
    notice(first, "confirmed", now),
  ];
  const orders: Order[] = [first];
  spec.forEach(([id, contact, picks, path, ago], n) => {
    const lines = picks.map(([k, quantity]) => {
      const p = pick(k + n);
      return { id: p.id, title: p.title, code: p.code, cents: p.cents, quantity };
    });
    const subtotal = lines.reduce((t, l) => t + l.cents * l.quantity, 0);
    const shipping = isBeirut(contact.city) ? 300 : 500;
    const events = path.map((status, i) => ({
      status,
      at: new Date(Date.parse(day(ago)) + i * 3600000).toISOString(),
    }));
    const status = path[path.length - 1];
    const delivered = events.find((e) => e.status === "delivered")?.at;
    const order: Order = {
      id,
      at: events[0].at,
      contact,
      lines,
      subtotal,
      shipping,
      total: subtotal + shipping,
      status,
      events,
      locale: n % 2 ? "en" : "ar",
      cod: {
        state: status === "cancelled" ? "void" : delivered ? "collected" : "pending",
        ...(delivered && status !== "cancelled" ? { at: delivered } : {}),
      },
      refund: { state: "none" },
      ...(delivered ? { deliveredAt: delivered } : {}),
      ...(status === "cancel-requested" ? { prior: "preparing" as Status } : {}),
      ...(status === "return-requested" ? { prior: "delivered" as Status } : {}),
      ...(status === "cancelled" ? { stockReleased: true } : {}),
    };
    if (status !== "cancelled")
      for (const l of lines) {
        const p = products[l.id] ?? source[l.id];
        products[l.id] = { ...p, stock: Math.max(0, p.stock - l.quantity) };
      }
    events.forEach((e, i) =>
      notifications.push(
        notice({ ...order, events: order.events.slice(0, i + 1) }, e.status as NoticeKind, e.at),
      ),
    );
    orders.push(order);
  });
  return { products, orders, notifications, customers: [sample, ...people] };
}
/** Lines at or under this many copies appear in the administration low-stock list. */
export const lowStockLimit = LOW_STOCK;
export function seed(): Demo {
  const now = "2026-12-01T10:00:00.000Z";
  const demoLines = [
    {
      id: 1,
      title: source[1].title,
      code: source[1].code,
      cents: source[1].cents,
      quantity: 1,
    },
  ];
  const order: Order = {
    id: "seed-demo-order-001",
    at: now,
    contact: sample,
    lines: demoLines,
    subtotal: source[1].cents,
    shipping: 300,
    total: source[1].cents + 300,
    status: "confirmed",
    events: [
      { status: "placed", at: now },
      { status: "confirmed", at: now },
    ],
  };
  return {
    version: 0,
    ...sampleWorld(order, now),
    quotes: [],
    settings: { beirut: 300, elsewhere: 500, opening: 1 },
    content: {},
    media: {},
  };
}
export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export type Availability = "ok" | "archived" | "price" | "out" | "limit";
/** Why a basket line can or cannot be bought; anything but "ok" blocks checkout. */
export function availability(
  state: Demo,
  id: number,
  quantity: number,
): Availability {
  const p = product(state, id);
  if (!p || p.archived) return "archived";
  if (!p.cents) return "price";
  if (p.stock < 1) return "out";
  if (quantity > p.stock) return "limit";
  return "ok";
}
export const isBeirut = (city: string) =>
  /^(beirut|beyrouth|بيروت)$/i.test(city.trim());
export function quote(state: Demo, bag: Record<number, number>, city: string) {
  const lines = Object.entries(bag).map(([key, quantity]) => {
    const p = product(state, +key);
    if (
      !p ||
      p.archived ||
      !p.cents ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99 ||
      quantity > p.stock
    )
      throw Error("Unavailable title or quantity");
    return { id: p.id, title: p.title, code: p.code, cents: p.cents, quantity };
  });
  if (!lines.length || lines.length > 100) throw Error("Invalid basket");
  const subtotal = lines.reduce((sum, l) => sum + l.cents * l.quantity, 0);
  const shipping = isBeirut(city)
    ? state.settings.beirut
    : state.settings.elsewhere;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
/** Trim fields and turn Arabic-Indic digits in the phone number into Latin digits. */
export function cleanContact(c: Contact): Contact {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  return {
    ...c,
    name: text(c?.name),
    email: text(c?.email),
    phone: latinDigits(text(c?.phone)).replace(/\s+/g, " "),
    city: text(c?.city),
    address: text(c?.address),
    notes: text(c?.notes),
  };
}
export const validPhone = (v: string) =>
  /^\+?[0-9][0-9 -]{5,18}$/.test(latinDigits(v.trim()));
export function validContact(c: Contact) {
  return (
    c &&
    validPhone(String(c.phone ?? "")) &&
    c.country === "Lebanon" &&
    typeof c.email === "string" &&
    // Email is optional for guest purchases; when given it must be fictional.
    (c.email === "" || /^[^\s@]+@[^\s@]+\.(test|example)$/i.test(c.email)) &&
    [c.name, c.phone, c.city, c.address].every(
      (v) => typeof v === "string" && v.trim().length >= 2 && v.length <= 200,
    ) &&
    typeof c.notes === "string" &&
    c.notes.length <= 500
  );
}
export type Command =
  | {
      type: "place";
      id: string;
      contact: Contact;
      bag: Record<number, number>;
      locale?: "ar" | "en";
    }
  | { type: "status"; id: string; status: Status; email?: string; ref?: string }
  | { type: "product"; product: Product }
  | { type: "settings"; settings: Demo["settings"] }
  | { type: "content"; key: string; value: Pair }
  | { type: "media"; key: string; value: string }
  | { type: "register"; contact: Contact }
  | { type: "quote"; id: number; contact: Contact }
  | { type: "reset" };
/** Whole-order lifecycle. Requests (customer) and everything else (administrator) are kept apart below. */
const transitions: Record<Status, Status[]> = {
  placed: ["confirmed", "cancel-requested"],
  confirmed: ["preparing", "cancel-requested"],
  preparing: ["dispatched", "cancel-requested"],
  dispatched: ["delivered"],
  delivered: ["return-requested"],
  "cancel-requested": ["cancelled"],
  cancelled: [],
  "return-requested": ["return-approved"],
  "return-approved": ["returned"],
  returned: [],
};
export const requestStatuses: Status[] = ["cancel-requested", "return-requested"];
export const RETURN_WINDOW_MS = 14 * 86400000;
export function nextStatuses(s: Status) {
  return transitions[s] ?? [];
}
/** Status held before a request; the one a rejected request returns to. */
export function priorStatus(o: Order): Status {
  if (o.prior) return o.prior;
  if (o.status === "return-requested") return "delivered";
  const before = [...o.events]
    .reverse()
    .find((e) => !["cancel-requested", "return-requested"].includes(e.status));
  return before?.status ?? "confirmed";
}
export function deliveredAt(o: Order) {
  return (
    o.deliveredAt ??
    [...o.events].reverse().find((e) => e.status === "delivered")?.at ??
    o.at
  );
}
/** Whole-order return is possible for 14 days (inclusive) after simulated delivery. */
export function returnOpen(o: Order, now = new Date().toISOString()) {
  return (
    o.status === "delivered" &&
    Date.parse(now) - Date.parse(deliveredAt(o)) <= RETURN_WINDOW_MS
  );
}
export function canCancel(o: Order) {
  return ["placed", "confirmed", "preparing"].includes(o.status);
}
export type AdminAction = {
  status: Status;
  kind: "advance" | "approve" | "reject" | "set";
};
/** Every lifecycle status, in the order an order normally moves through them. */
export const allStatuses: Status[] = [
  "placed",
  "confirmed",
  "preparing",
  "dispatched",
  "delivered",
  "cancel-requested",
  "cancelled",
  "return-requested",
  "return-approved",
  "returned",
];
/**
 * What the administrator may do with an order. The contextual next steps (advance, approve, decline)
 * come first; every other status follows so the administrator can also jump or step back.
 */
export function adminActions(o: Order): AdminAction[] {
  const first: AdminAction[] =
    o.status === "cancel-requested"
      ? [
          { status: "cancelled", kind: "approve" },
          { status: priorStatus(o), kind: "reject" },
        ]
      : o.status === "return-requested"
        ? [
            { status: "return-approved", kind: "approve" },
            { status: "delivered", kind: "reject" },
          ]
        : nextStatuses(o.status)
            .filter((x) => !requestStatuses.includes(x))
            .map((status) => ({ status, kind: "advance" as const }));
  const taken = new Set(first.map((a) => a.status));
  const rest = allStatuses
    .filter((status) => status !== o.status && !taken.has(status))
    .map((status) => ({ status, kind: "set" as const }));
  return [...first, ...rest];
}
/** Whether the customer may open a request for this order right now. */
export function customerRequest(
  o: Order,
  now = new Date().toISOString(),
): "cancel-requested" | "return-requested" | null {
  if (canCancel(o)) return "cancel-requested";
  if (returnOpen(o, now)) return "return-requested";
  return null;
}
export const ownsOrder = (
  o: Order,
  who: { email?: string; ref?: string },
) =>
  (!!who.email &&
    !!o.contact.email &&
    who.email.trim().toLowerCase() === o.contact.email.toLowerCase()) ||
  (!!who.ref && who.ref.trim().toUpperCase() === orderRef(o.id));
const DEMO: Pair = [
  "هذه رسالة تجريبية داخل التطبيق فقط؛ لم يُرسل أي بريد إلكتروني فعلي.",
  "This is a demonstration message shown inside the app only. No email was actually sent.",
];
const texts: Record<NoticeKind, [string, string, string, string]> = {
  placed: [
    "استلمنا طلبك {ref}",
    "We received your order {ref}",
    "تم تسجيل طلبك التجريبي {ref} بالدفع عند الاستلام.",
    "Your demo order {ref} was recorded, cash on delivery.",
  ],
  confirmed: [
    "تم تأكيد الطلب {ref}",
    "Order {ref} confirmed",
    "أكدت الدار طلبك {ref} وسيبدأ تحضيره قريباً.",
    "The publisher confirmed order {ref}. Preparation starts soon.",
  ],
  preparing: [
    "الطلب {ref} قيد التحضير",
    "Order {ref} is being prepared",
    "نجهّز كتبك للشحن.",
    "Your books are being prepared for shipping.",
  ],
  dispatched: [
    "الطلب {ref} في الطريق إليك",
    "Order {ref} is out for delivery",
    "خرج طلبك للتوصيل. جهّز المبلغ نقداً عند الاستلام.",
    "Your order is out for delivery. Please keep the cash amount ready.",
  ],
  delivered: [
    "تم تسليم الطلب {ref}",
    "Order {ref} delivered",
    "سُلّم طلبك وسُجّل استلام المبلغ نقداً (محاكاة). يمكنك طلب إرجاع الطلب كاملاً خلال ١٤ يوماً.",
    "Your order was delivered and the cash was recorded as collected (simulated). You may request a whole-order return within 14 days.",
  ],
  "cancel-requested": [
    "استلمنا طلب إلغاء الطلب {ref}",
    "Cancellation request received for {ref}",
    "ستراجع الدار طلب الإلغاء قبل الشحن.",
    "The publisher will review your cancellation request before dispatch.",
  ],
  cancelled: [
    "أُلغي الطلب {ref}",
    "Order {ref} cancelled",
    "وافقت الدار على الإلغاء وأُعيدت الكتب إلى المخزون. لم يُحصَّل أي مبلغ.",
    "The cancellation was approved and the books returned to stock. No cash was collected.",
  ],
  "return-requested": [
    "استلمنا طلب إرجاع الطلب {ref}",
    "Return request received for {ref}",
    "ستراجع الدار طلب الإرجاع الكامل.",
    "The publisher will review your whole-order return request.",
  ],
  "return-approved": [
    "وافقنا على إرجاع الطلب {ref}",
    "Return of order {ref} approved",
    "وافقت الدار على الإرجاع. سيُسجَّل الاستلام عند وصول الكتب.",
    "The return was approved. It will be marked received when the books arrive.",
  ],
  returned: [
    "تم استلام مرتجع الطلب {ref}",
    "Return of order {ref} received",
    "استلمنا الكتب وأُعيدت إلى المخزون، وسُجّل رد المبلغ (محاكاة).",
    "The books were received and restocked, and the refund was recorded (simulated).",
  ],
  rejected: [
    "تعذّر قبول الطلب المقدم على {ref}",
    "Your request on {ref} was not accepted",
    "رفضت الدار الطلب وعاد الطلب إلى حالته السابقة.",
    "The publisher declined the request and the order returned to its previous status.",
  ],
};
/** Deterministic simulated notification for one order event. */
export function notice(o: Order, kind: NoticeKind, at: string): Notice {
  const t = texts[kind];
  const ref = (ar: boolean) => (ar ? digits(orderRef(o.id), false) : orderRef(o.id));
  const fill = (v: string, ar: boolean) => v.replace("{ref}", ref(ar));
  return {
    id: `n-${o.id}-${o.events.length}-${kind}`,
    orderId: o.id,
    to: o.contact.email || `${o.contact.name} · ${o.contact.phone}`,
    locale: o.locale ?? "ar",
    kind,
    subject: [fill(t[0], true), fill(t[1], false)],
    body: [`${fill(t[2], true)} ${DEMO[0]}`, `${fill(t[3], false)} ${DEMO[1]}`],
    at,
  };
}
export function apply(
  state: Demo,
  c: Command,
  admin = false,
  now = new Date().toISOString(),
): Demo {
  const s = structuredClone(state);
  s.version++;
  if (c.type === "place") {
    if (s.orders.some((o) => o.id === c.id)) return state;
    const contact = cleanContact(c.contact);
    if (!validContact(contact) || !/^[-a-z0-9]{12,80}$/i.test(c.id))
      throw Error("Fictional contact required");
    const q = quote(s, c.bag, contact.city);
    for (const line of q.lines) {
      const p = product(s, line.id)!;
      s.products[p.id] = { ...p, stock: p.stock - line.quantity };
    }
    const order: Order = {
      ...q,
      id: c.id,
      at: now,
      contact,
      status: "placed",
      events: [{ status: "placed", at: now }],
      locale: c.locale === "en" ? "en" : "ar",
      cod: { state: "pending" },
      refund: { state: "none" },
    };
    s.orders.unshift(order);
    (s.notifications ??= []).push(notice(order, "placed", now));
    return s;
  }
  if (c.type === "quote") {
    const p = product(s, c.id);
    const contact = cleanContact(c.contact);
    if (!p || p.archived || (p.cents && p.stock > 0) || !validContact(contact))
      throw Error("Invalid quotation");
    s.quotes ??= [];
    s.quotes.push({ id: c.id, contact, at: now });
    return s;
  }
  if (c.type === "register") {
    const contact = cleanContact(c.contact);
    if (!validContact(contact) || !contact.email)
      throw Error("Fictional contact required");
    if (!s.customers.some((x) => x.email === contact.email))
      s.customers.push(contact);
    return s;
  }
  if (c.type === "status") {
    const o = s.orders.find((x) => x.id === c.id);
    if (!o) throw Error("Invalid transition");
    const isRequest = requestStatuses.includes(c.status);
    let rejected = false;
    if (admin) {
      // Administrators may set any other status; approve/decline keep their own meaning.
      const ok = adminActions(o).find((a) => a.status === c.status);
      if (!ok) throw Error("Invalid transition");
      rejected = ok.kind === "reject";
    } else {
      if (!ownsOrder(o, c)) throw Error("Access denied");
      if (!isRequest) throw Error("Access denied");
      if (!nextStatuses(o.status).includes(c.status))
        throw Error("Invalid transition");
      if (c.status === "return-requested" && !returnOpen(o, now))
        throw Error("Return window expired");
    }
    const target = c.status;
    if (isRequest) o.prior = o.status;
    o.status = target;
    o.events.push(
      rejected ? { status: target, at: now, note: "rejected" } : { status: target, at: now },
    );
    const delivered = ["delivered", "return-requested", "return-approved", "returned"];
    if (target === "delivered" && !rejected) o.deliveredAt = now;
    if (!delivered.includes(target)) delete o.deliveredAt;
    // Cash on delivery and refund follow the status, forwards or backwards. No money moves.
    if (delivered.includes(target)) o.cod = o.cod?.state === "collected" && !(target === "delivered" && !rejected) ? o.cod : { state: "collected", at: now };
    else o.cod = target === "cancelled" ? { state: "void" } : { state: "pending" };
    o.refund =
      target === "returned"
        ? { state: "refunded", at: now }
        : target === "return-approved"
          ? { state: "pending" }
          : { state: "none" };
    // Stock is held for every status except cancelled and returned; keep it exactly in step.
    const release = target === "cancelled" || target === "returned";
    if (release && !o.stockReleased) {
      for (const line of o.lines) {
        const p = product(s, line.id);
        if (p) s.products[p.id] = { ...p, stock: p.stock + line.quantity };
      }
      o.stockReleased = true;
    } else if (!release && o.stockReleased) {
      for (const line of o.lines) {
        const p = product(s, line.id);
        if (!p || p.stock < line.quantity) throw Error("Unavailable: not enough stock to reopen this order");
      }
      for (const line of o.lines) {
        const p = product(s, line.id)!;
        s.products[p.id] = { ...p, stock: p.stock - line.quantity };
      }
      delete o.stockReleased;
    }
    if (rejected) delete o.prior;
    (s.notifications ??= []).push(
      notice(o, rejected ? "rejected" : (target as NoticeKind), now),
    );
    return s;
  }
  if (!admin) throw Error("Access denied");
  if (c.type === "reset") return { ...seed(), version: s.version };
  if (c.type === "product") {
    const p = c.product;
    if (
      !Number.isInteger(p.id) ||
      p.id < 0 ||
      p.id > 100000 ||
      !Number.isInteger(p.cents) ||
      p.cents < 0 ||
      p.cents > 10000000 ||
      !Number.isInteger(p.stock) ||
      p.stock < 0 ||
      p.stock > 9999 ||
      !p.title.every(
        (x) => typeof x === "string" && x.trim() && x.length <= 200,
      ) ||
      !p.author.every((x) => typeof x === "string" && x.length <= 200) ||
      !p.description.every((x) => typeof x === "string" && x.length <= 2000) ||
      typeof p.code !== "string" ||
      p.code.length > 50 ||
      typeof p.archived !== "boolean"
    )
      throw Error("Invalid product");
    const original = source[p.id];
    const same = (x: Pair, y: Pair) => x[0] === y[0] && x[1] === y[1];
    if (original) {
      // Genuine titles: only price, stock and archiving may change.
      if (
        original.archived ||
        original.code !== p.code ||
        !same(original.title, p.title) ||
        !same(original.author, p.author) ||
        !same(original.description, p.description)
      )
        throw Error("Source identity protected");
    } else if (
      p.id < source.length ||
      !demoCode.test(p.code) ||
      Object.values(s.products).some((x) => x.id !== p.id && x.code === p.code)
    )
      throw Error("Invalid demo book");
    s.products[p.id] = {
      id: p.id,
      title: [p.title[0], p.title[1]],
      author: [p.author[0], p.author[1]],
      description: [p.description[0], p.description[1]],
      cents: p.cents,
      stock: p.stock,
      archived: p.archived,
      code: p.code,
    };
  }
  if (c.type === "settings") {
    if (
      ![c.settings.beirut, c.settings.elsewhere].every(
        (x) => Number.isInteger(x) && x >= 0 && x <= 100000,
      ) ||
      !OPENING_IDS.includes(c.settings.opening) ||
      !validHero(c.settings.hero)
    )
      throw Error("Invalid settings");
    const hero = cleanHero(c.settings.hero);
    s.settings = {
      beirut: c.settings.beirut,
      elsewhere: c.settings.elsewhere,
      opening: c.settings.opening,
      ...(hero && Object.keys(hero).length ? { hero } : {}),
    };
  }
  if (c.type === "content") {
    const field = contentIndex[c.key];
    if (
      !(field || notePages.includes(c.key)) ||
      !Array.isArray(c.value) ||
      c.value.length !== 2 ||
      !c.value.every(
        (x) => typeof x === "string" && x.length <= (field?.max ?? 2000),
      )
    )
      throw Error("Invalid content");
    // An empty pair is a reset to the built-in default text.
    if (c.value.every((x) => !x.trim())) delete s.content[c.key];
    else s.content[c.key] = [c.value[0], c.value[1]];
  }
  if (c.type === "media") {
    if (!(MEDIA_KEYS as readonly string[]).includes(c.key))
      throw Error("Invalid image");
    // An empty value restores the built-in artwork.
    if (c.value === "") delete s.media[c.key];
    else if (validMedia(c.value)) s.media[c.key] = c.value;
    else throw Error("Invalid image");
  }
  return s;
}
