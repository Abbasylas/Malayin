import { createRoot } from "react-dom/client";
import { offlinePath, href, asset, storage } from "./offline.mjs";
import { DefaultLoadingManager } from "three";
import "./global-preview.css";
import { books } from "../app/data";
import Store from "../app/Store";
import { introBootstrap } from "../app/intro";

DefaultLoadingManager.setURLModifier(asset);
if (!window.location.search && !window.location.hash && storage.getItem("language") === "en") {
  window.location.replace("#/en");
}
const review = new URLSearchParams(window.location.search).get("edition")==="foil3";
if(review && !window.location.hash) history.replaceState(null,"","#/en?loading=1");
const root = createRoot(document.getElementById("root"));
function render() {
  const route = offlinePath().split("?")[0].replace(/\/$/, "");
  const [, locale, page = "home", encoded = ""] = route.split("/");
  const en = locale === "en";
  let id;
  try {
    id = decodeURIComponent(encoded);
  } catch {
    window.location.replace("#/" + locale);
    return;
  }
  if (
    page === "book" &&
    (!/^\d+$/.test(id) || !books[+id] || books[+id].entry.demo)
  ) {
    window.location.replace("#/" + locale + "/browse");
    return;
  }
  document.documentElement.lang = locale;
  document.documentElement.dir = en ? "ltr" : "rtl";
  document.title = en
    ? "Dar El Ilm Lilmalayin · Offline preview"
    : "دار العلم للملايين · معاينة محليّة";
  if (page === "home" && !document.documentElement.hasAttribute("data-cinematic")) {
    new Function(introBootstrap)();
  }
  const query = new URLSearchParams(offlinePath().split("?")[1]);
  const volume = query.get("volume");
  root.render(<Store key={offlinePath()} en={en} page={page} id={id} initialVolume={volume !== null && /^\d+$/.test(volume) ? Number(volume) : undefined} initialSpread={query.has("spread")} />);
  // Restore a visitor's position when returning to a long catalogue.
  const y = history.state?.shelf || 0;
  requestAnimationFrame(() => requestAnimationFrame(() => review && page==="home" && !history.state?.shelf ? document.querySelector(".showcase")?.scrollIntoView() : scrollTo(0, y)));
}
history.scrollRestoration = "manual";
addEventListener("hashchange", render);
addEventListener(
  "click",
  (event) => {
    if (event.target.closest('a[href^="#/"]')) {
      history.replaceState({ ...history.state, shelf: scrollY }, "");
    }
  },
  true,
);
addEventListener("click", (event) => {
  if (event.target.closest('a[href="#content"]')) {
    event.preventDefault();
    const main = document.getElementById("content");
    main.tabIndex = -1;
    main.focus();
    main.scrollIntoView();
  }
});
addEventListener("submit", (e) => {
  const form = e.target;
  const action = form.getAttribute("action");
  if (e.defaultPrevented || !action?.startsWith("/")) return;
  e.preventDefault();
  window.location.hash = href(
    action + "?" + new URLSearchParams(new FormData(form)),
  );
});
render();
