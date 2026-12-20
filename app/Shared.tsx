"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  books,
  loadBag,
  readPreference,
  savePreference,
  type Bag,
} from "./data";
import {useDemo} from "./demo/store";
import {product} from "./demo/domain";
import { Heart, Plus, Check, ShoppingBag } from "lucide-react";
import { usd, num, copies } from "./demo/format";
type Shop = {
  en: boolean;
  bag: Bag;
  setBag: Dispatch<SetStateAction<Bag>>;
  wishes: number[];
  toggle: (n: number) => void;
};
const Context = createContext<Shop | null>(null);
export function useShop() {
  return useContext(Context)!;
}
export function Provider({
  en,
  children,
}: {
  en: boolean;
  children: React.ReactNode;
}) {
  const [bag, setBag] = useState<Bag>({}),
    [wishes, W] = useState<number[]>([]),
    [ready, R] = useState(false);
  useEffect(() => {
    setBag(loadBag());
    try {
      const saved = JSON.parse(readPreference("wishlist") || "[]");
      if (Array.isArray(saved))
        W(
          saved.filter(
            (n) => Number.isInteger(n) && books[n] && !books[n].entry.demo,
          ),
        );
    } catch {}
    R(true);
  }, []);
  useEffect(() => {
    if (ready) {
      savePreference("bag", JSON.stringify(bag));
      savePreference("wishlist", JSON.stringify(wishes));
    }
  }, [bag, wishes, ready]);
  return (
    <Context.Provider
      value={{
        en,
        bag,
        setBag,
        wishes,
        toggle: (n) =>
          W((old) =>
            old.includes(n) ? old.filter((x) => x !== n) : [...old, n],
          ),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function Binding({
  i,
  fallbackOnly = false,
}: {
  i: number;
  fallbackOnly?: boolean;
}) {
  const { en } = useShop(),
    b = books[i];
  const [failed, setFailed] = useState("");
  return b.image && !fallbackOnly && failed !== b.image ? (
    <img
      className="scan"
      loading="lazy"
      alt={b.title[+en]}
      src={"/" + b.image + (b.image.endsWith(".webp") ? "" : ".webp")}
      onError={() => setFailed(b.image!)}
    />
  ) : (
    <span className={"typeset color" + (i % 5)}>
      <b>{b.title[+en]}</b>
      <small>{b.author[+en]}</small>
    </span>
  );
}
export function Card({ i }: { i: number }) {
  const { en, wishes, toggle, bag, setBag } = useShop(),
    b = books[i],
    l = +en,
    p = en ? "/en" : "/ar",
    wish = wishes.includes(i);
  const demo=useDemo(); const offer=product(demo,i);
  const [note, setNote] = useState("");
  const atLimit = !!offer && (bag[i] || 0) >= offer.stock;
  return (
    <article className="edition">
      <a href={p + "/book/" + i}>
        <div className="mat">
          <Binding i={i} />
        </div>
        <h3>{offer?.title[l]??b.title[l]}</h3>
      </a>
      <button
        data-testid={"wish-" + i}
        className="save"
        aria-label={(en ? "Wishlist · " : "المفضلة · ") + b.title[l]}
        aria-pressed={wish}
        onClick={() => toggle(i)}
      >
        <Heart size={19} fill={wish ? "currentColor" : "none"} />
      </button>
      {b.writer && (
        <a
          className="writer"
          href={p + "/author/" + encodeURIComponent(b.writer)}
        >
          {b.author[l]}
        </a>
      )}
      <div className="cost">
        <div>
          {offer?.cents ? <bdi data-testid={"price-" + i}>{usd(offer.cents, en)}</bdi> : null}
          <small>
            {!offer?.cents
              ? en ? "Request quotation" : "طلب عرض سعر"
              : offer.archived
                ? en ? "Archived · unavailable" : "مؤرشف · غير متاح"
                : offer.stock < 1
                  ? en ? "Out of stock" : "نفدت النسخ"
                  : (en ? "Demo stock: " : "مخزون تجريبي: ") + num(offer.stock, en)}
          </small>
        </div>
        {!offer?.cents ? (
          <a className="bagAct quote" href={p + "/book/" + i} aria-label={(en ? "Request a demo quotation · " : "اطلب عرض سعر تجريبي · ") + b.title[l]}>
            {en ? "Quote" : "عرض سعر"}
          </a>
        ) : (
          <button
            className={"bagAct" + (bag[i] ? " in" : "")}
            data-testid={"bag-" + i}
            aria-label={
              offer.archived || offer.stock < 1
                ? (en ? "Unavailable · " : "غير متاح · ") + b.title[l]
                : atLimit
                  ? (en ? `All ${num(offer.stock, en)} available copies are in your bag · ` : `كل النسخ المتاحة (${num(offer.stock, en)}) في السلة · `) + b.title[l]
                  : bag[i]
                    ? (en ? `${copies(bag[i], en)} in bag. Add one more · ` : `${copies(bag[i], en)} في السلة. أضف نسخة · `) + b.title[l]
                    : (en ? "Add one copy to bag · " : "أضف نسخة إلى السلة · ") + b.title[l]
            }
            disabled={offer.archived || offer.stock < 1 || atLimit}
            onClick={() => {
              if (atLimit) return;
              const next = Math.min(99, offer.stock, (bag[i] || 0) + 1);
              setBag((old) => ({ ...old, [i]: Math.min(99, offer.stock, (old[i] || 0) + 1) }));
              setNote(en ? `${copies(next, en)} in bag.` : `${copies(next, en)} في السلة.`);
            }}
          >
            {bag[i] ? (
              <>
                <Check size={16} aria-hidden="true" />
                <span>{num(bag[i], en)}</span>
                <Plus size={13} aria-hidden="true" />
              </>
            ) : (
              <>
                <ShoppingBag size={18} aria-hidden="true" />
                <Plus size={13} aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>
      <span className="sr" role="status" aria-live="polite">{note}</span>
    </article>
  );
}
