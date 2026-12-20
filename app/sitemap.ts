import type { MetadataRoute } from "next";
import { books } from "./data";
import { siteOrigin } from "./site";

const stable = ["", "/browse", "/authors", "/children", "/categories", "/new", "/bestsellers", "/collections", "/dictionaries", "/news", "/history", "/about", "/contact", "/privacy", "/terms", "/shipping", "/returns"];
/**
 * Genuine, indexable routes only: never admin, account, cart, checkout, search or demo records.
 * The review build is private, so the list is empty until SITE_INDEXABLE=1 is set for an approved launch.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.SITE_INDEXABLE !== "1") return [];
  const origin = siteOrigin();
  const paths = [...stable, ...books.filter((b) => !b.entry.demo).map((b) => "/book/" + b.i)];
  return paths.map((path) => ({
    url: origin + "/ar" + path,
    alternates: { languages: { ar: origin + "/ar" + path, en: origin + "/en" + path } },
  }));
}
