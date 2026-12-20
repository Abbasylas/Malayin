import { introBootstrap } from "../../intro";
import Store from "../../Store";
import { books, brand, topics, authors, type Pair } from "../../data";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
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
export async function generateMetadata(p: Props) {
  const { title, en } = await read(p);
  const l = +en;
  return {
    title: title[l] + " | " + brand[l],
    description: en
      ? "Discover the books, writers and dictionaries of Dar El Ilm Lilmalayin, Beirut."
      : "استكشف كتب دار العلم للملايين ومؤلفيها ومعاجمها في بيروت.",
    robots: {index:false,follow:false},
    icons: { icon: "/logo.jpg" },
  };
}
export default async function Page(p: Props) {
  const { page, id, en } = await read(p);
  const query = page === "home" ? await p.searchParams : {};
  const initialVolume = typeof query.volume === "string" && /^\d+$/.test(query.volume) ? Number(query.volume) : undefined;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const origin = (h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")) + "://" + host;
  const lang = en ? "en" : "ar";
  // WebSite + sitelinks search box. Escape "<" so the JSON can never close the script element.
  const structuredData = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand[+en],
    alternateName: brand[+!en],
    url: origin + "/" + lang,
    inLanguage: lang,
    publisher: { "@type": "Organization", name: brand[+en], foundingDate: "1945", foundingLocation: "Beirut" },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: origin + "/" + lang + "/search?q={search_term_string}" },
      "query-input": "required name=search_term_string",
    },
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
