"use client";
import {
  useEffect,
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
} from "lucide-react";
import {
  books,
  brand,
  links,
  normalize,
  bios,
  intro,
  savePreference,
} from "./data";
import { Provider, useShop, Card, Binding } from "./Shared";
import Imprint from "./Imprint";
import Volume from "./Volume";
import Commerce, { Newsletter } from "./Commerce";
import dynamic from "next/dynamic";
const Catalog = dynamic(() => import("./Catalog"));
import Editorial, { News } from "./Editorial";
type Route = { en: boolean; page: string; id: string };
function useLocale() {
  const { en } = useShop();
  const t = (a: string, b: string) => (en ? b : a);
  return {
    en,
    t,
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
  const { t, l, p, en } = useLocale(),
    { bag, wishes } = useShop(),
    count = Object.values(bag).reduce((a, b) => a + b, 0);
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
  const nav = [
    ["browse", "الكتب", "Books"],
    ["authors", "المؤلفون", "Authors"],
    ["children", "الأطفال والناشئة", "Young readers"],
    ["about", "عن الدار", "About"],
    ["contact", "تواصل معنا", "Contact"],
  ];
  const list = nav.map(([a, b, c]) => (
    <a
      key={a}
      href={p + "/" + a}
      aria-current={page === a ? "page" : undefined}
    >
      {t(b, c)}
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
              {t("الكتب", "Books")} <ChevronDown size={15} />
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
              className="desk"
              href={p + "/wishlist"}
              aria-label={t("المفضلة", "Wishlist")}
            >
              <Heart fill={wishes.length ? "currentColor" : "none"} />
            </a>
            <a aria-label={t("السلة", "Cart") + " " + count} href={p + "/cart"}>
              <ShoppingBag />
              {count > 0 && <sup>{count}</sup>}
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
              <form action={p + "/search"}>
                <input
                  ref={search}
                  name="q"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                  aria-label={t("بحث", "Search")}
                  placeholder={t("كتاب، مؤلف، ردمك…", "Title, author, ISBN…")}
                />
                <button aria-label={t("ابحث", "Submit search")}>
                  <Search />
                </button>
              </form>
              {normalize(query) && (
                <div className="suggest">
                  {books
                    .filter(
                      (b) =>
                        !b.entry.demo && b.search.includes(normalize(query)),
                    )
                    .slice(0, 5)
                    .map((b) => (
                      <a key={b.i} href={p + "/book/" + b.i}>
                        {b.title[l]} <small>{b.author[l]}</small>
                      </a>
                    ))}
                  <a href={p + "/search?q=" + encodeURIComponent(query)}>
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
              </div>
              <div>
                <a href={p + "/collections"}>{t("مختارات", "Collections")}</a>
                <a href={p + "/new"}>{t("أحدث الإصدارات", "New releases")}</a>
                <a href={p + "/bestsellers"}>
                  {t("الأكثر مبيعاً", "Bestsellers")}
                </a>
                <a href={p + "/dictionaries"}>
                  {t("المعاجم والموسوعات", "Dictionaries & encyclopedias")}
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
import { pair } from "./data";
const labels = (i: number, l: number) => pair(books[i].entry.topic)[l];
const featured = [1, 0, 2, 4, 6, 5, 7, 3];
function Hero() {
  const { en, t, p, l, Arrow } = useLocale(),
    [pos, set] = useState(0),
    [open, O] = useState(false);
  const [pending, setPending] = useState<number | null>(null);
  const selected = pending ?? pos;
  const index = featured[pos],
    b = books[featured[selected]],
    stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    time: number;
    axis: "pending" | "x" | "y";
  } | null>(null);
  const suppressClick = useRef(false);
  const moving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [offset, setOffset] = useState(0),
    [dragging, setDragging] = useState(false),
    [settling, setSettling] = useState(false);
  const wrap = (n: number) => (n + featured.length) % featured.length;
  const readDistance = () => stage.current?.clientWidth || window.innerWidth;
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    const u = new URL(location.href);
    const n = featured.indexOf(Number(u.searchParams.get("volume")));
    if (u.searchParams.has("volume") && n >= 0) {
      set(n);
      O(u.searchParams.has("spread"));
    }
  }, []);
  function choose(n: number, spread = open) {
    const current = wrap(n);
    set(current);
    O(spread);
    writeSelection(current, spread);
  }
  function writeSelection(current: number, spread: boolean) {
    const u = new URL(location.href);
    u.searchParams.set("volume", String(featured[current]));
    if (spread) u.searchParams.set("spread", "1");
    else u.searchParams.delete("spread");
    history.replaceState(history.state, "", u);
  }
  function slide(step: number) {
    if (moving.current) return;
    const target = pos + step;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      choose(target);
      setOffset(0);
      setDragging(false);
      return;
    }
    moving.current = true;
    setPending(wrap(target));
    writeSelection(wrap(target), open);
    setDragging(false);
    setSettling(true);
    setOffset((en ? -1 : 1) * step * readDistance());
    timer.current = setTimeout(() => {
      choose(target);
      setPending(null);
      setSettling(false);
      setOffset(0);
      moving.current = false;
    }, 340);
  }
  useEffect(() => {
    if (timer.current && moving.current) {
      clearTimeout(timer.current);
      set((pos) =>
        featured.indexOf(
          Number(
            new URL(location.href).searchParams.get("volume") ?? featured[pos],
          ),
        ),
      );
      setPending(null);
      setOffset(0);
      setSettling(false);
      moving.current = false;
    }
  }, [en]);
  function down(e: ReactPointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    if (moving.current || !e.isPrimary || e.button !== 0) return;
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
    if (!g || g.id !== e.pointerId || moving.current) return;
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
      setOffset(Math.max(-width, Math.min(width, dx)));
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
      slide(Math.sign(dx) * (en ? -1 : 1));
    } else {
      setSettling(true);
      setOffset(0);
      moving.current = true;
      timer.current = setTimeout(() => {
        setSettling(false);
        moving.current = false;
      }, 340);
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
    const i = featured[wrap(pos + side * (en ? 1 : -1))];
    return (
      <div
        key={side}
        className="swipe-neighbor"
        aria-hidden="true"
        style={{ left: side * 100 + "%", ...depth(side) }}
      >
        <img
          className="pose"
          draggable={false}
          alt=""
          src={
            "/pose-" + (open ? (en ? "en" : "ar") : "shut") + "-" + i + ".webp"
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
        if (e.key === "Escape" && open) choose(pos, false);
      }}
    >
      <div
        className="panorama"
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
        <div className="stage" ref={stage}>
          <div
            className={
              "swipe-track" +
              (settling ? " settling" : "") +
              (dragging ? " dragging" : "") +
              (open ? " open" : "")
            }
            style={{ transform: "translate3d(" + offset + "px,0,0)" }}
            data-testid="hero-track"
            data-moving={settling || dragging}
          >
            {[-2, -1, 1, 2].map(neighbor)}
            <div className="centerpiece" style={depth(0)}>
              <Volume
                open={open}
                index={index}
                en={en}
                onOpen={() => {
                  if (!moving.current) choose(pos, true);
                }}
                onSelect={(i) => {
                  if (!moving.current) location.assign(p + "/book/" + i);
                }}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="legend">
        <div aria-live="polite" className="title">
          <h1>
            <a href={p + "/book/" + featured[selected]}>{b.title[l]}</a>
          </h1>
          <p>{b.author[l]}</p>
        </div>
        <div className="cta">
          {open ? (
            <>
              <a
                data-testid="hero-detail"
                className="print"
                href={p + "/book/" + featured[selected]}
              >
                {t("تفاصيل الكتاب", "View details")} <Arrow size={18} />
              </a>
              <button
                data-testid="close-book"
                aria-label={t("إغلاق الكتاب", "Close book")}
                onClick={() => {
                  if (!moving.current) choose(pos, false);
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
                if (!moving.current) choose(pos, true);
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
          <bdi dir="ltr">
            0{selected + 1}
            <span>
              <i style={{ width: (selected + 1) * 12.5 + "%" }} />
            </span>
            08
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
function Home() {
  const { l, p, en, t, Arrow } = useLocale(),
    [author, A] = useState(0),
    [i, bio] = bios[author];
  return (
    <>
      <Hero />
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
          name={t("مختارات دار العلم", "The editors’ shelf")}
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
            name={t("تصفّح حسب الموضوع", "Browse by subject")}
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
            name={t("تعرّف على مؤلفينا", "Our authors")}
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
        <h2>{t("مسيرتنا", "Our story")}</h2>
        <p>{intro[l]}</p>
        <a href={p + "/history"}>
          {t("تاريخ الدار", "Publisher history")}
          <Arrow size={18} />
        </a>
      </div>
      <section className="folio">
        <Heading
          name={t("ترشيحات للقراءة", "Reading recommendations")}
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
  const { p, l, t, en } = useLocale();
  return (
    <footer className="end">
      <div className="folio">
        <div className="newsform">
          <h2>{t("النشرة البريدية", "Letters from Beirut")}</h2>
          <Newsletter en={en} />
        </div>
        <div className="contacts">
          <div>
            <h3>{brand[l]}</h3>
            {[
              ["about", "عن الدار", "About"],
              ["history", "مسيرتنا", "History"],
              ["contact", "تواصل معنا", "Contact"],
              ["news", "الأخبار", "News"],
            ].map(([u, a, b]) => (
              <a key={u} href={p + "/" + u}>
                {t(a, b)}
              </a>
            ))}
            <a href="https://www.google.com/maps/search/?api=1&query=Dar+El+Ilm+Lilmalayin+Mar+Elias+Beirut">
              {t("موقعنا في بيروت", "Find us in Beirut")}
            </a>
          </div>
          {[0, 5, 9].map((n, j) => (
            <div key={n}>
              <h3>
                {
                  [
                    t("الفهارس والتواصل", "Catalogues & contact"),
                    t("المكتبات", "Bookshops"),
                    t("تابعنا", "Social"),
                  ][j]
                }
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
          {[
            ["privacy", "الخصوصية", "Privacy"],
            ["terms", "الشروط", "Terms"],
            ["shipping", "الشحن", "Shipping"],
            ["returns", "الإرجاع", "Returns"],
          ].map(([u, a, b]) => (
            <a key={u} href={p + "/" + u}>
              {t(a, b)}
            </a>
          ))}
          <span>© {brand[l]}</span>
        </div>
      </div>
    </footer>
  );
}
export default function Store(props: Route) {
  const [en, change] = useState(props.en);
  const { page } = props;
  props = { ...props, en };
  const [intro, show] = useState(false);
  const [leaving, fade] = useState(false);
  useEffect(() => {
    if (page !== "home") return;
    try {
      if (
        sessionStorage.getItem("imprint-foil") &&
        !new URL(location.href).searchParams.has("loading")
      )
        return;
    } catch {}
    show(true);
    let cancelled = false;
    let exitTimer: ReturnType<typeof setTimeout>;
    const end = () => {
      if (!cancelled) {
        clearTimeout(max);
        fade(true);
        exitTimer = setTimeout(() => show(false), 260);
        try {
          sessionStorage.setItem("imprint-foil", "1");
        } catch {}
      }
    };
    const max = setTimeout(end, 3500);
    const image = document.querySelector<HTMLImageElement>("[data-volume] img");
    Promise.all([
      document.fonts.ready,
      image?.decode().catch(() => {}),
      new Promise((resolve) =>
        setTimeout(
          resolve,
          matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1650,
        ),
      ),
    ]).then(end);
    return () => {
      cancelled = true;
      clearTimeout(max);
      clearTimeout(exitTimer);
    };
  }, [page]);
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
      {intro && <Imprint leaving={leaving} />}
      <Header page={page} change={change} />
      <main id="content" className={page === "home" ? "" : "interior"}>
        {page === "home" ? (
          <Home />
        ) : ["book", "wishlist", "cart", "checkout"].includes(page) ? (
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
      </main>
      <Footer />
    </Provider>
  );
}
