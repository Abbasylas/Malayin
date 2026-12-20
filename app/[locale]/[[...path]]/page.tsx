import { introBootstrap } from "../../intro";
import Store from "../../Store";
import { books, brand, topics, authors, type Pair } from "../../data";
import { notFound } from "next/navigation";
import { siteOrigin } from "../../site";
type Props = { params: Promise<{ locale: string; path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const titles: Record<string, Pair> = {
  admin: ["الإدارة", "Admin"],
  account: ["الحساب", "Account"],
  home: ["الرئيسية", "Home"],
  browse: ["الكتب", "Books"],
  new: ["أحدث الإصدارات", "New releases"],
  bestsellers: ["الأكثر مبيعاً", "Bestsellers"],
  collections: ["مختارات", "Collections"],
  authors: ["المؤلفون", "Authors"],
  categories: ["المواضيع", "Subjects"],
  children: ["الأطفال", "Children"],
  dictionaries: ["المعاجم", "Dictionaries"],
  cart: ["السلة", "Cart"],
  checkout: ["إتمام الطلب", "Checkout"],
  wishlist: ["المفضلة", "Wishlist"],
  news: ["أخبار", "News"],
  article: ["من أرشيف الدار", "From the archive"],
  privacy: ["الخصوصية", "Privacy"],
  terms: ["الشروط", "Terms"],
  shipping: ["الشحن", "Shipping"],
  returns: ["الإرجاع", "Returns"],
  history: ["مسيرتنا", "History"],
  about: ["عن الدار", "About"],
  contact: ["تواصل معنا", "Contact"],
  search: ["البحث", "Search"],
};
async function read({ params }: Props) {
  const { locale, path = [] } = await params;
  const [page = "home", raw = ""] = path;
  let id = "";
  try {
    id = decodeURIComponent(raw);
  } catch {
    notFound();
  }
  const title =
    page === "book"
      ? /^\d+$/.test(id) && !books[+id]?.entry.demo
        ? books[+id]?.title
        : undefined
      : page === "category"
        ? topics.get(id)
        : page === "author"
          ? books[authors.get(id)?.[0] ?? -1]?.author
          : Object.hasOwn(titles, page)
            ? titles[page]
            : undefined;
  if (
    !["en", "ar"].includes(locale) ||
    !title ||
    path.length > 2 ||
    (id && !["book", "author", "category", "article"].includes(page)) ||
    (page === "article" && !["catalogue-2025", "riyadh-2021"].includes(id))
  )
    notFound();
  return { page, id, en: locale === "en", title };
}
const blurbs: Record<string, Pair> = {
  home: ["دار العلم للملايين، بيروت منذ ١٩٤٥: كتب ومعاجم وأدب عربي ومترجم، ونسخة تجريبية للمراجعة.", "Dar El Ilm Lilmalayin, Beirut since 1945: Arabic and translated books, dictionaries and literature. Review build."],
  browse: ["تصفّح فهرس الدار وصفّه بحسب الموضوع أو المؤلف أو الفئة العمرية.", "Browse the publisher's catalogue by subject, author or reading age."],
  new: ["أحدث الإصدارات في فهرس دار العلم للملايين.", "The latest titles in the Dar El Ilm Lilmalayin catalogue."],
  bestsellers: ["الكتب الأكثر طلباً في فهرس الدار.", "The most requested titles in the publisher's catalogue."],
  collections: ["مختارات من فهرس الدار مجموعة حول الموضوعات والمؤلفين.", "Collections from the catalogue grouped by theme and author."],
  authors: ["دليل مؤلفي الدار وأعمالهم.", "A directory of the publisher's authors and their works."],
  categories: ["مواضيع فهرس دار العلم للملايين.", "Subjects in the Dar El Ilm Lilmalayin catalogue."],
  children: ["كتب الأطفال والناشئة من فهرس الدار.", "Children's and young readers' books from the catalogue."],
  dictionaries: ["معاجم الدار وموسوعاتها المرجعية.", "The publisher's dictionaries and reference works."],
  cart: ["سلة التسوق التجريبية. الدفع عند الاستلام، ولا يُحصَّل أي مبلغ.", "The demo shopping cart. Cash on delivery; nothing is charged."],
  checkout: ["إتمام طلب تجريبي في خطوتين. بيانات وهمية فقط.", "A two-step demo checkout. Fictional details only."],
  history: ["مسيرة الدار منذ تأسيسها في بيروت عام ١٩٤٥.", "The publisher's story since its founding in Beirut in 1945."],
  about: ["تعرّف إلى دار العلم للملايين وتاريخها وعملها.", "About Dar El Ilm Lilmalayin, its history and its work."],
  contact: ["عناوين التواصل الرسمية مع الدار.", "Official ways to contact the publisher."],
  news: ["أخبار الدار ومنشورات من أرشيفها.", "News and archive pieces from the publisher."],
};
const clip = (t: string, n = 158) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);
export async function generateMetadata(p: Props) {
  const { title, en, page, id } = await read(p);
  const { locale, path = [] } = await p.params;
  const l = +en;
  const origin = siteOrigin();
  const book = page === "book" ? books[+id] : undefined;
  const description = book
    ? clip((book.summary?.[l] || "") || `${book.title[l]} · ${book.author[l]} · ${brand[l]}`)
    : blurbs[page]?.[l] ?? (page === "author" || page === "category"
        ? (en ? `${title[l]} in the Dar El Ilm Lilmalayin catalogue.` : `${title[l]} في فهرس دار العلم للملايين.`)
        : en ? "Discover the books, writers and dictionaries of Dar El Ilm Lilmalayin, Beirut." : "استكشف كتب دار العلم للملايين ومؤلفيها ومعاجمها في بيروت.");
  const tail = path.map((x) => "/" + x.split("/").map(encodeURIComponent).join("/")).join("");
  const at = (lang: string) => `${origin}/${lang}${tail}`;
  const heading = page === "home" ? brand[l] : title[l] + " | " + brand[l];
  return {
    metadataBase: new URL(origin),
    title: heading,
    description,
    alternates: { canonical: at(locale), languages: { ar: at("ar"), en: at("en"), "x-default": at("ar") } },
    openGraph: {
      type: page === "book" ? "book" : "website",
      siteName: brand[l],
      title: heading,
      description,
      url: at(locale),
      locale: en ? "en_US" : "ar_AR",
      alternateLocale: en ? "ar_AR" : "en_US",
      images: [{ url: origin + "/beirut.webp", alt: brand[l] }],
    },
    twitter: { card: "summary_large_image", title: heading, description, images: [origin + "/beirut.webp"] },
    // The review build stays private: protected deployment + noindex. A launch switches this by environment.
    robots: process.env.SITE_INDEXABLE === "1" ? { index: true, follow: true } : { index: false, follow: false },
    icons: { icon: "/logo.jpg" },
  };
}
export default async function Page(p: Props) {
  const { page, id, en } = await read(p);
  const query = page === "home" ? await p.searchParams : {};
  const initialVolume = typeof query.volume === "string" && /^\d+$/.test(query.volume) ? Number(query.volume) : undefined;
  const origin = siteOrigin();
  const lang = en ? "en" : "ar";
  // WebSite + Organization only. (Google retired the sitelinks search box, so no SearchAction is claimed.)
  const structuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": origin + "/#publisher",
        name: brand[+en],
        alternateName: brand[+!en],
        foundingDate: "1945",
        foundingLocation: "Beirut",
        logo: origin + "/logo.jpg",
      },
      { "@type": "WebSite", name: brand[+en], url: origin + "/" + lang, inLanguage: lang, publisher: { "@id": origin + "/#publisher" } },
    ],
  }).replace(/</g, "\\u003c");
  return (
    <>
      {page === "home" && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
          <script dangerouslySetInnerHTML={{ __html: introBootstrap }} />
          <link
            rel="preload"
            as="image"
            href="/harbour.webp"
            media="(max-width: 1050px)"
            fetchPriority="high"
          />
          <link
            rel="preload"
            as="image"
            href="/beirut.webp"
            media="(min-width: 1051px)"
            fetchPriority="high"
          />
        </>
      )}
      <Store page={page} id={id} en={en} initialVolume={initialVolume} initialSpread={query.spread !== undefined} />
    </>
  );
}
