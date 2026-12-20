"use client";
import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Search,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  BookOpen,
  Globe2,
  MoveUpRight,
  KeyRound,
} from "lucide-react";
import {
  books,
  brand,
  links,
  normalize,
  bios,
  savePreference,
} from "./data";
import { Provider, useShop, Card, Binding } from "./Shared";
import Imprint from "./Imprint";
import { heroReducer, initialHero, visualOpen, type HeroAction } from "./heroMachine";
import Volume from "./Volume";
import {useDemo,useMediaUrl} from "./demo/store";
import {product, sourceCount} from "./demo/domain";
import {badge, copies, num} from "./demo/format";
import {useCopy} from "./demo/content";
import {contentIndex} from "./demo/contentRegistry";
const DemoCheckout = dynamic(() => import("./demo/Views").then(m=>m.Checkout));
const Admin = dynamic(() => import("./demo/Views").then(m=>m.Admin));
const Account = dynamic(() => import("./demo/Views").then(m=>m.Account));
const DemoAdditions = dynamic(() => import("./demo/Views").then(m=>m.DemoAdditions));
const DemoCopy = dynamic(() => import("./demo/Views").then(m=>m.DemoCopy));
import Commerce, { Newsletter } from "./Commerce";
import dynamic from "next/dynamic";
const Catalog = dynamic(() => import("./Catalog"));
import Editorial, { News } from "./Editorial";
type Route = { en: boolean; page: string; id: string; initialVolume?: number; initialSpread?: boolean };
function useLocale() {
  const { en } = useShop();
  const t = (a: string, b: string) => (en ? b : a);
  const copy = useCopy();
  /** Editable storefront copy: the registry default unless the demo workspace overrides it. */
  const c = (key: string) => copy(key, contentIndex[key].fallback)[+en];
  return {
    en,
    t,
    c,
    l: +en,
    p: en ? "/en" : "/ar",
    Arrow: en ? ArrowRight : ArrowLeft,
  };
}
const subjectIds = [0, 2, 1, 5, 6, 7];
function Header({
  page,
  change,
}: {
  page: string;
  change: (en: boolean) => void;
}) {
  const { t, c, l, p, en } = useLocale(),
    { bag, wishes } = useShop(),
    count = Object.values(bag).reduce((a, b) => a + b, 0);
  const demo = useDemo();
  const [solid, S] = useState(false),
    [panel, P] = useState(""),
    [query, Q] = useState("");
  const modal = useRef<HTMLDialogElement>(null),
    search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const change = () => S(scrollY > 18);
    change();
    window.addEventListener("scroll", change);
    return () => window.removeEventListener("scroll", change);
  }, []);
  useEffect(() => {
    if (panel) {
      modal.current?.showModal();
      if (panel === "search") search.current?.focus();
    } else modal.current?.close();
  }, [panel]);
  const suggestions = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    const found: { id: number; title: Pair; author: Pair; image?: string }[] = [];
    for (const b of books) {
      if (found.length >= 6) break;
      if (b.entry.demo || demo.products[b.i]?.archived || !b.search.includes(q)) continue;
      found.push({ id: b.i, title: b.title, author: b.author, image: b.image ? "/" + b.image + (b.image.endsWith(".webp") ? "" : ".webp") : undefined });
    }
    for (const pr of Object.values(demo.products)) {
      if (found.length >= 6) break;
      if (pr.id < sourceCount || pr.archived) continue;
      if (normalize([pr.title[0], pr.title[1], pr.author[0], pr.author[1], pr.code].join(" ")).includes(q))
        found.push({ id: pr.id, title: pr.title, author: pr.author });
    }
    return found;
  }, [query, demo]);
  const nav = ["browse", "authors", "children", "about", "contact"];
  const menuKey = (a: string) => "menu-" + (a === "browse" ? "books" : a);
  const list = nav.map((a) => (
    <a
      key={a}
      href={p + "/" + a}
      aria-current={page === a ? "page" : undefined}
    >
      {c(menuKey(a))}
    </a>
  ));
  const show = (v: string) => P(v);
  function switchLang() {
    const language = en ? "ar" : "en";
    savePreference("language", language);
    document.cookie =
      "language=" + language + "; max-age=31536000; path=/; SameSite=Lax";
    history.replaceState(
      history.state,
      "",
      "/" +
        language +
        location.pathname.slice(3) +
        location.search +
        location.hash,
    );
    document.documentElement.lang = language;
    document.documentElement.dir = en ? "rtl" : "ltr";
    document.title = en ? "دار العلم للملايين" : "Dar El Ilm Lilmalayin";
    change(!en);
  }
  return (
    <>
      <a href="#content" className="skip">
        {t("تخطَّ إلى المحتوى", "Skip to content")}
      </a>
      <header className={"mast " + (solid || page !== "home" ? "solid" : "")}>
        <div className="bar">
          <button
            data-testid="menu"
            className="mobile"
            onClick={() => show("menu")}
            aria-label={t("القائمة", "Menu")}
          >
            <Menu />
          </button>
          <a className="brand" href={p}>
            <img width="48" height="48" alt="" src="/logo.jpg.webp" />
            <span>
              {brand[l]}
              <small>{t("بيروت  ·  منذ ١٩٤٥", "Beirut  ·  Since 1945")}</small>
            </span>
          </a>
          <nav>
            <button onClick={() => show("menu")}>
              {c("menu-books")} <ChevronDown size={15} />
            </button>
            {list.slice(1)}
          </nav>
          <div className="tools">
            <button
              aria-label={t("بحث", "Search")}
              data-testid="search"
              onClick={() => show("search")}
            >
              <Search />
            </button>
            <a
              data-testid="admin-login"
              href={p + "/admin"}
              aria-label={t("دخول المشرف", "Admin login")}
              title={t("دخول المشرف", "Admin login")}
            >
              <KeyRound />
            </a>
            <a
              className="desk"
              href={p + "/wishlist"}
              aria-label={t("المفضلة", "Wishlist")}
            >
              <Heart fill={wishes.length ? "currentColor" : "none"} />
            </a>
            <a
              data-testid="cart-link"
              aria-label={count ? t("السلة، ", "Cart, ") + copies(count, en) : t("السلة (فارغة)", "Cart (empty)")}
              href={p + "/cart"}
            >
              <ShoppingBag />
              {count > 0 && <sup aria-hidden="true" data-testid="cart-badge">{badge(count, en)}</sup>}
            </a>
            <button
              data-testid="locale"
              onClick={switchLang}
              aria-label={t("EN · English", "عربي · العربية")}
            >
              <Globe2 size={17} />
              {en ? "عربي" : "EN"}
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="menuWindow"
        ref={modal}
        onClose={() => P("")}
        aria-label={
          panel === "search" ? t("البحث", "Search") : t("القائمة", "Menu")
        }
        onClick={(e) => {
          if (e.target === modal.current) P("");
        }}
      >
        <div className="sheet">
          <button
            className="quit"
            aria-label={t("إغلاق", "Close")}
            onClick={() => P("")}
          >
            <X />
          </button>
          {panel === "search" ? (
            <>
              <h2 className="sheetTitle">{t("البحث في الكتب والمؤلفين", "Search books and authors")}</h2>
              <p className="sheetHint">{t("اكتب عنواناً أو اسم مؤلف أو رقماً دولياً أو رمز الكتاب.", "Type a title, author, ISBN or catalogue code.")}</p>
              <form className="finder" role="search" action={p + "/search"} method="get">
                <input
                  ref={search}
                  type="search"
                  name="q"
                  id="site-search"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                  aria-label={t("ابحث في الكتب والمؤلفين", "Search books and authors")}
                  placeholder={t("كتاب، مؤلف، ردمك…", "Title, author, ISBN…")}
                  autoComplete="off"
                  enterKeyHint="search"
                  maxLength={120}
                />
                <button type="submit" aria-label={t("ابحث", "Submit search")}>
                  <Search size={20} />
                </button>
              </form>
              {normalize(query) && (
                <div className="suggest" role="region" aria-live="polite" aria-label={t("اقتراحات", "Suggestions")}>
                  {suggestions.length === 0 && (
                    <p className="none">{t("لا نتائج مطابقة. جرّب كلمة أقصر أو اسم المؤلف.", "No matching books. Try a shorter word or the author's name.")}</p>
                  )}
                  {suggestions.map((r) => (
                    <a key={r.id} href={p + "/book/" + r.id}>
                      {r.image ? <img src={r.image} alt="" width={36} height={52} loading="lazy" /> : null}
                      <span>
                        {r.title[l]} <small>{r.author[l]}</small>
                      </span>
                    </a>
                  ))}
                  <a className="all" href={p + "/search?q=" + encodeURIComponent(query)}>
                    {t("كل النتائج", "All results")}
                  </a>
                </div>
              )}
            </>
          ) : (
            <div className="columns">
              <div>
                {list}
                <a href={p + "/wishlist"}>{t("المفضلة", "Wishlist")}</a>
                <a href={p + "/account"} aria-current={page === "account" ? "page" : undefined}>{t("حسابي وتتبع الطلب", "My account & order tracking")}</a>
                <a className="adminLink" href={p + "/admin"}>{t("دخول المشرف (للمراجعة)", "Admin sign-in (review)")}</a>
              </div>
              <div>
                <a href={p + "/collections"}>{c("menu-collections")}</a>
                <a href={p + "/new"}>{c("menu-new")}</a>
                <a href={p + "/bestsellers"}>
                  {c("menu-bestsellers")}
                </a>
                <a href={p + "/dictionaries"}>
                  {c("menu-dictionaries")}
                </a>
                <a href={p + "/news"}>{t("الأخبار", "News")}</a>
              </div>
              <details open>
                <summary>{t("المواضيع", "Subjects")}</summary>
                {subjectIds.map((i) => (
                  <a
                    key={i}
                    href={p + "/category/" + encodeURIComponent(books[i].topic)}
                  >
                    {books[i].entry.topic && labels(i, l)}
                  </a>
                ))}
                <a href={p + "/categories"}>
                  {t("كل المواضيع", "All subjects")}
                </a>
              </details>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
import { pair, type Pair } from "./data";
const labels = (i: number, l: number) => pair(books[i].entry.topic)[l];
const featured = [1, 0, 2, 4, 6, 5, 7, 3];
function Hero({ initialVolume, initialSpread }: Pick<Route, "initialVolume" | "initialSpread">) {
  const { en, t, p, l, Arrow } = useLocale();
  const [hero, dispatch] = useReducer(
    heroReducer,
    undefined,
    () =>
      initialHero(
        Math.max(0, featured.indexOf(initialVolume ?? featured[0])),
        Boolean(initialSpread && initialVolume !== undefined && featured.includes(initialVolume)),
        featured.length,
      ),
  );
  const { pos, open } = hero;
  const active = hero.active;
  const shownOpen = visualOpen(hero);
  const demo = useDemo();
  const heroImage = useMediaUrl(demo.media.hero);
  const wrapped = (n: number) => (n + featured.length) % featured.length;
  useEffect(() => {
    if (initialVolume === undefined && featured.includes(demo.settings.opening)) {
      const target = featured.indexOf(demo.settings.opening);
      if (target !== pos) dispatch({ type: "reset", pos: target, open });
    }
    // Only react to the administrator's opening-book setting.
  }, [demo.settings.opening, initialVolume]);
  const index = featured[pos],
    b = product(demo, index) ?? books[index],
    stage = useRef<HTMLDivElement>(null);
  // Optional administrator overrides for the legend of this featured book.
  const override = demo.settings.hero?.[String(index)];
  const heroText = {
    title: override?.title?.[l]?.trim(),
    meta: override?.meta?.[l]?.trim(),
    caption: override?.caption?.[l]?.trim(),
  };
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    time: number;
    axis: "pending" | "x" | "y";
  } | null>(null);
  const suppressClick = useRef(false);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [snapping, setSnapping] = useState(false);
  const [dragX, setDragX] = useState(0),
    [dragging, setDragging] = useState(false);
  // Neighbouring books sit closer than a full stage width; swipe distance follows the same spacing.
  const SPACING = 0.7;
  const readDistance = () => (stage.current?.clientWidth || window.innerWidth) * SPACING;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const busy = () => !!active || snapping;
  // Signed step of the transition in progress (shortest way round the carousel).
  const gap = active ? (((active.to.pos - pos) % featured.length) + featured.length) % featured.length : 0;
  const step = active?.kind === "switch" ? (gap > featured.length / 2 ? gap - featured.length : gap) : 0;
  const offset = active?.kind === "switch" ? (en ? -1 : 1) * step * readDistance() : dragX;
  const settling = active?.kind === "switch" || snapping;
  // Every transition ends with a versioned, time-bounded settle event.
  useEffect(() => {
    if (!active) return;
    const live = stage.current?.querySelector("[data-volume]")?.getAttribute("data-volume") === "ready";
    const ms = active.kind === "switch" ? 280 : live ? 980 : 420;
    const id = setTimeout(() => dispatch({ type: "settle", version: active.version }), ms);
    return () => clearTimeout(id);
  }, [active]);
  useEffect(
    () => () => {
      if (snapTimer.current) clearTimeout(snapTimer.current);
    },
    [],
  );
  // The URL follows the committed book only.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const u = new URL(location.href);
    u.searchParams.set("volume", String(featured[pos]));
    if (open) u.searchParams.set("spread", "1");
    else u.searchParams.delete("spread");
    history.replaceState(history.state, "", u);
  }, [pos, open]);
  // Keep keyboard focus on a live control when a settle replaces the one that had it.
  const refocus = useRef(false);
  useEffect(() => {
    if (active || !refocus.current) return;
    refocus.current = false;
    const a = document.activeElement;
    if (a && a !== document.body) return;
    document.querySelector<HTMLElement>(
      open ? "[data-testid=close-book]" : "[data-testid=open-book]",
    )?.focus();
  }, [active, open, pos]);
  function request(action: HeroAction) {
    const a = document.activeElement;
    if (a && a.closest(".hero")) refocus.current = true;
    dispatch({ type: "request", action, instant: reduced() });
  }
  const changeSpread = (spread: boolean) => request({ type: spread ? "open" : "close" });
  const slide = (n: number) => request({ type: "next", step: n });
  function down(e: ReactPointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (busy() || !e.isPrimary || e.button !== 0) return;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      axis: "pending",
    };
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || busy()) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (g.axis === "pending") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      g.axis = Math.abs(dx) > Math.abs(dy) * 1.18 ? "x" : "y";
      if (g.axis === "x") {
        suppressClick.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }
    }
    if (g.axis === "x") {
      const width = readDistance();
      setDragX(Math.max(-width, Math.min(width, dx)));
    }
  }
  function end(e: ReactPointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (g.axis !== "x") return;
    const dx = e.clientX - g.x,
      elapsed = performance.now() - g.time;
    suppressClick.current = true;
    setDragging(false);
    if (
      !cancel &&
      (Math.abs(dx) > Math.min(78, readDistance() * 0.2) ||
        (Math.abs(dx) > 28 && Math.abs(dx) / Math.max(1, elapsed) > 0.55))
    ) {
      // Hand the drag over to the committed transition; it animates from the release point.
      setDragX(0);
      slide(Math.sign(dx) * (en ? -1 : 1));
    } else {
      setSnapping(true);
      setDragX(0);
      snapTimer.current = setTimeout(() => setSnapping(false), 280);
    }
  }
  const depth = (side: number) => {
    const distance = Math.min(
      1,
      Math.abs(side + (offset ? offset / readDistance() : 0)),
    );
    return { transform: "scale(" + (1 - distance * 0.36) + ")" };
  };
  const neighbor = (side: number) => {
    const i = featured[wrapped(pos + side * (en ? 1 : -1))];
    return (
      <div
        key={side}
        className="swipe-neighbor"
        aria-hidden="true"
        data-testid="hero-neighbor"
        onClick={() => slide(side * (en ? 1 : -1))}
        style={{ left: side * SPACING * 100 + "%", ...depth(side) }}
      >
        <img
          className="pose"
          draggable={false}
          alt=""
          src={
            "/pose-" + (shownOpen ? (en ? "en" : "ar") : "shut") + "-" + i + ".webp"
          }
        />
      </div>
    );
  };
  const Prev = en ? ArrowLeft : ArrowRight;
  return (
    <section
      className="hero"
      aria-label={t("مختارات الدار", "Featured books")}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          slide(en ? 1 : -1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          slide(en ? -1 : 1);
        }
        if (e.key === "Escape" && open) changeSpread(false);
      }}
    >
      <div
        className="panorama"
        style={heroImage ? {backgroundImage:`url(${heroImage})`} : undefined}
        data-testid="hero-swipe"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        <Imprint cinematic />
        <div className="stage" ref={stage}>
          <div
            className={
              "swipe-track" +
              (settling ? " settling" : "") +
              (dragging ? " dragging" : "") +
              (shownOpen ? " open" : "")
            }
            style={{ transform: "translate3d(" + offset + "px,0,0)" }}
            data-testid="hero-track"
            data-moving={settling || dragging}
          >
            {[-2, -1, 1, 2].map(neighbor)}
            <div className="centerpiece" style={depth(0)}>
              <Volume
                key={`${index}-${en}`}
                open={shownOpen}
                index={index}
                en={en}
                onOpen={() => {
                  changeSpread(true);
                }}
                onSelect={(i) => {
                  if (!busy() && open) location.assign(p + "/book/" + i);
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="legend">
        <div aria-live="polite" className="title">
          <h1>
            <a href={p + "/book/" + index}>{heroText.title || b.title[l]}</a>
          </h1>
          <p>{heroText.meta || b.author[l]}</p>
          {heroText.caption && <p className="caption">{heroText.caption}</p>}
        </div>
        <div className="cta">
          {open ? (
            <>
              <a
                data-testid="hero-detail"
                className="print"
                href={p + "/book/" + index}
              >
                {t("تفاصيل الكتاب", "View details")} <Arrow size={18} />
              </a>
              <button
                data-testid="close-book"
                aria-label={t("إغلاق الكتاب", "Close book")}
                onClick={() => {
                  changeSpread(false);
                }}
              >
                <X />
              </button>
            </>
          ) : (
            <button
              data-testid="open-book"
              className="print"
              onClick={() => {
                changeSpread(true);
              }}
            >
              <BookOpen size={20} />
              {t("افتح الكتاب", "Open the book")}
            </button>
          )}
        </div>
        <div className="pager">
          <button
            onClick={() => slide(-1)}
            aria-label={t("السابق", "Previous")}
          >
            <Prev />
          </button>
          <bdi dir="ltr" role="group" aria-label={t(`الكتاب ${num(pos + 1, false)} من ${num(8, false)}`, `Book ${pos + 1} of 8`)}>
            <b aria-hidden="true">{num(pos + 1, en).padStart(2, en ? "0" : "٠")}</b>
            <span aria-hidden="true">
              <i style={{ width: (pos + 1) * 12.5 + "%" }} />
            </span>
            <b aria-hidden="true">{num(8, en).padStart(2, en ? "0" : "٠")}</b>
          </bdi>
          <button
            data-testid="next-book"
            onClick={() => slide(1)}
            aria-label={t("التالي", "Next")}
          >
            <Arrow />
          </button>
        </div>
      </div>
    </section>
  );
}
function Heading({ name, route }: { name: string; route: string }) {
  const { p, t, Arrow } = useLocale();
  return (
    <div className="heading">
      <h2>{name}</h2>
      <i />
      <a href={p + "/" + route}>
        {t("عرض الكل", "View all")}
        <Arrow size={18} />
      </a>
    </div>
  );
}
function Editions() {
  const { p, t, l, en, Arrow } = useLocale();
  const [tab, select] = useState(0),
    [at, setAt] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const names = [
    t("مختارات", "Spotlight"),
    t("أحدث الإصدارات", "New releases"),
    t("الأكثر مبيعاً", "Bestsellers"),
  ];
  const ids = [
    [7, 3, 1, 5, 6, 2],
    [7, 1344, 1412],
    [13, 632, 656],
  ][tab];
  const active = useRef(0);
  const [wide, setWide] = useState(false);
  const stops = wide ? ids.length - 2 : ids.length;
  const Prev = en ? ArrowLeft : ArrowRight;
  function go(n: number) {
    const track = rail.current;
    if (!track) return;
    const item = track.children[n];
    if (!item) return;
    const dx =
      item.getBoundingClientRect().left -
      track.children[0].getBoundingClientRect().left;
    track.scrollTo({
      left: dx,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const resize = new ResizeObserver(() => {
      setWide(window.innerWidth > 960);
      const step = el.children[0].clientWidth + 16;
      el.scrollLeft = (en ? 1 : -1) * step * active.current;
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [en, tab]);
  return (
    <section
      className="folio showcase"
      aria-label={t("رفوف الدار", "Book selections")}
    >
      <div className="shelfTabs">
        {names.map((name, j) => (
          <button
            key={j}
            aria-pressed={tab === j}
            onClick={() => {
              select(j);
              active.current = 0;
              setAt(0);
              if (tab === j) go(0);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        key={tab}
        className="gallery"
        ref={rail}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAt(
            (active.current = Math.min(
              stops - 1,
              Math.round(
                Math.abs(el.scrollLeft) / (el.children[0].clientWidth + 16),
              ),
            )),
          );
        }}
      >
        {ids.map((n) => (
          <a key={n} href={p + "/book/" + n}>
            <div className="exhibit">
              {n < 8 ? (
                <Binding i={n} />
              ) : (
                <div className={"specimen tone" + n} aria-hidden="true">
                  <em>
                    {
                      (
                        {
                          1344: "؟",
                          1412: "غ",
                          13: "ض",
                          632: "أ ب",
                          656: "ح",
                        } as Record<number, string>
                      )[n]
                    }
                  </em>
                  <small>
                    {t("من فهرس الدار", "Catalogue")} · {books[n].entry.code}
                  </small>
                </div>
              )}
            </div>
            <h3>{books[n].title[l]}</h3>
            <span>{books[n].author[l]}</span>
          </a>
        ))}
      </div>
      <div className="shelfNav">
        {stops > 1 && (
          <>
            <button
              aria-label={t("السابق", "Previous")}
              onClick={() => go((at + stops - 1) % stops)}
            >
              <Prev size={20} />
            </button>
            <bdi aria-live="polite" dir="ltr">
              0{at + 1} / 0{stops}
            </bdi>
            <button
              aria-label={t("التالي", "Next")}
              onClick={() => go((at + 1) % stops)}
            >
              <Arrow size={20} />
            </button>
          </>
        )}
        <a href={p + "/" + ["collections", "new", "bestsellers"][tab]}>
          {t("عرض الكل", "View all")} <Arrow size={17} />
        </a>
      </div>
      {tab !== 0 && (
        <p>
          {tab === 1
            ? t(
                "أحدث الإصدارات المؤرّخة في فهرس ٢٠٢٥",
                "Latest dated editions in the 2025 catalogue",
              )
            : t(
                "اختيارات تاريخية بحسب مجلة ناشر",
                "Historical bestsellers reported by Nasher News",
              )}
        </p>
      )}
    </section>
  );
}
function Home({ initialVolume, initialSpread }: Pick<Route, "initialVolume" | "initialSpread">) {
  const { l, p, en, t, c, Arrow } = useLocale(),
    [author, A] = useState(0),
    [i, bio] = bios[author];
  return (
    <>
      <Hero initialVolume={initialVolume} initialSpread={initialSpread} />
      <Editions />
      <section className="folio portals">
        {[5, 1].map((n, j) => (
          <a key={n} href={p + (j ? "/dictionaries" : "/children")}>
            <div className="portalArt">
              <Binding i={n} />
            </div>
            <div>
              <h2>
                {j
                  ? t("المعاجم والموسوعات", "Dictionaries & encyclopedias")
                  : t("الأطفال والناشئة", "Young readers")}
              </h2>
              <span>
                {t("تصفّح المجموعة", "Browse collection")} <Arrow size={17} />
              </span>
            </div>
          </a>
        ))}
      </section>
      <section className="folio">
        <Heading
          name={c("home-shelf-title")}
          route="collections"
        />
        <div className="rail">
          {[0, 2, 6, 4, 3].map((n) => (
            <Card i={n} key={n} />
          ))}
        </div>
      </section>
      <section className="tint">
        <div className="folio">
          <Heading
            name={c("home-subjects-title")}
            route="categories"
          />
          <div className="subjects">
            {subjectIds.map((n) => (
              <a
                key={n}
                href={p + "/category/" + encodeURIComponent(books[n].topic)}
              >
                {labels(n, l)}
                <Arrow />
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="ink">
        <div className="folio">
          <Heading
            name={c("home-authors-title")}
            route="authors"
          />
          <div className="biography">
            <div>
              {bios.map(([id], j) => (
                <button
                  key={id}
                  aria-pressed={author === j}
                  onClick={() => A(j)}
                >
                  {books[id].author[l]}
                </button>
              ))}
            </div>
            <Binding i={i} />
            <div>
              <h2>{books[i].author[l]}</h2>
              <p>{bio[l]}</p>
              <a href={p + "/author/" + encodeURIComponent(books[i].writer)}>
                {t("كتب المؤلف", "Books by the author")}
                <Arrow size={18} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="heritage">
        <h2>{c("home-story-title")}</h2>
        <p>{c("home-story-text")}</p>
        <a href={p + "/history"}>
          {c("home-story-link")}
          <Arrow size={18} />
        </a>
      </div>
      <section className="folio">
        <Heading
          name={c("home-recs-title")}
          route="browse"
        />
        <div className="duo">
          {[7, 3].map((n) => (
            <a className="rowbook" key={n} href={p + "/book/" + n}>
              <Binding i={n} />
              <span>
                {books[n].title[l]}
                <small>{books[n].summary[l]}</small>
              </span>
              <Arrow size={18} />
            </a>
          ))}
        </div>
      </section>
      <News en={en} />
    </>
  );
}
function Footer() {
  const { p, l, t, c, en } = useLocale();
  return (
    <footer className="end">
      <div className="folio">
        <div className="newsform">
          <h2>{c("footer-newsletter")}</h2>
          <Newsletter en={en} />
        </div>
        <div className="contacts">
          <div>
            <h3>{brand[l]}</h3>
            {["about", "history", "contact", "news"].map((u) => (
              <a key={u} href={p + "/" + u}>
                {c("footer-" + u)}
              </a>
            ))}
            <a href="https://www.google.com/maps/search/?api=1&query=Dar+El+Ilm+Lilmalayin+Mar+Elias+Beirut">
              {c("footer-map")}
            </a>
          </div>
          {[0, 5, 9].map((n, j) => (
            <div key={n}>
              <h3>
                {c("footer-group-" + j)}
              </h3>
              {links.slice(n, [5, 9, 15][j]).map(([name, url]) => (
                <a key={url} href={url}>
                  {name[l]} <MoveUpRight size={12} />
                </a>
              ))}
              {j === 2 && (
                <a href="https://linktr.ee/MALAYIN">
                  {t("جميع الروابط", "Linktree")}
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="policies">
          {["privacy", "terms", "shipping", "returns"].map((u) => (
            <a key={u} href={p + "/" + u}>
              {c("footer-" + u)}
            </a>
          ))}
          <a href={p+"/account"}>{t("حسابي","My account")}</a><a href={p+"/admin"}>{t("دخول المشرف","Admin login")}</a>
          <span>© {brand[l]}</span><span>{t("نسخة مراجعة تجريبية", "Demo review build")} · <bdi dir="ltr">{process.env.NEXT_PUBLIC_REVIEW_BUILD}</bdi></span>
        </div>
      </div>
    </footer>
  );
}
export default function Store(props: Route) {
  const [en, change] = useState(props.en);
  const { page } = props;
  props = { ...props, en };
  useEffect(() => {
    document.cookie =
      "language=" +
      (en ? "en" : "ar") +
      "; max-age=31536000; path=/; SameSite=Lax";
    const [key, param, num] = location.hash.slice(1).split("/");
    if (!/^(book|authors|browse|about|contact|cart|home)(\?|$)/.test(key))
      return;
    let path = location.hash.slice(1);
    if (key === "browse" && books[+num])
      path =
        (param === "author" ? "author/" : "category/") +
        encodeURIComponent(
          param === "author" ? books[+num].writer : books[+num].topic,
        );
    location.replace((en ? "/en/" : "/ar/") + (path === "home" ? "" : path));
  }, [en]);
  return (
    <Provider en={en}>
      <Header page={page} change={change} />
      <main id="content" className={page === "home" ? "" : "interior"}>
        {page === "home" ? (
          <Home initialVolume={props.initialVolume} initialSpread={props.initialSpread} />
        ) : page === "checkout" ? <DemoCheckout en={en}/> : page === "admin" ? <Admin en={en}/> : page === "account" ? <Account en={en}/> : ["book", "wishlist", "cart"].includes(page) ? (
          <Commerce {...props} />
        ) : [
            "about",
            "history",
            "news",
            "article",
            "contact",
            "terms",
            "privacy",
            "returns",
            "shipping",
          ].includes(page) ? (
          <Editorial {...props} />
        ) : (
          <Catalog {...props} />
        )}
        {page==="browse"&&<DemoAdditions en={en}/>}
        <DemoCopy page={page} en={en}/>
      </main>
      <Footer />
    </Provider>
  );
}
