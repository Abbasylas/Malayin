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
import { Heart, Plus, Check } from "lucide-react";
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
          {offer?.cents ? (
            <bdi>
              {new Intl.NumberFormat(en ? "en-US" : "ar-LB", {
                style: "currency",
                currency: "USD",
              }).format(offer.cents/100)}
            </bdi>
          ) : null}
          <small>{offer?.cents ? (en ? "Demo stock: " : "مخزون تجريبي: ")+offer.stock : en?"Request quotation":"طلب عرض سعر"}</small>
        </div>
        <button
          aria-label={(en ? "Add to cart · " : "أضف إلى السلة · ") + b.title[l]}
          disabled={!offer?.cents || offer.archived || (bag[i]||0)>=offer.stock}
          onClick={() =>
            setBag((old) => ({ ...old, [i]: Math.min(99, (old[i] || 0) + 1) }))
          }
        >
          {bag[i] ? (
            <>
              <Check size={15} />
              {bag[i]}
            </>
          ) : (
            <Plus size={19} />
          )}
        </button>
      </div>
    </article>
  );
}
