// Hash URLs isolate file:// navigation from the Next.js paths in the site.
export const offlinePath = () => {
  const hash = window.location.hash.slice(1);
  return /^\/(ar|en)([/?]|$)/.test(hash) ? hash : "/ar";
};
const current = () => new URL(offlinePath(), "https://offline.invalid");
export function href(path) {
  if (path instanceof URL) path = path.pathname + path.search;
  if (typeof path !== "string") return path;
  if (path.startsWith("/catalogue-2018.pdf"))
    return "https://drive.google.com/file/d/1P3I90GZGc7smapJxa29UOEObu1957cPZ/view";
  if (path.startsWith("?")) return "#" + current().pathname + path;
  return path.startsWith("/") && !path.startsWith("//") ? "#" + path : path;
}
export const navigation = {
  get current() {
    return current().href;
  },
  get pathname() {
    return current().pathname;
  },
  get search() {
    return current().search;
  },
  get hash() {
    return current().hash;
  },
  get href() {
    return window.location.href;
  },
  set href(path) {
    window.location.href = href(path);
  },
  assign(path) {
    this.href = path;
  },
  replace(path) {
    window.location.replace(href(path));
  },
  reload() {
    window.location.reload();
  },
};
export const session = {
  get state() {
    return history.state;
  },
  back() {
    history.back();
  },
  pushState(state, title, path) {
    history.pushState(state, title, href(path));
  },
  replaceState(state, title, path) {
    history.replaceState(state, title, href(path));
  },
};
// Same contract as the site when DATABASE_URL is unset. No financial or personal data leaves the file.
export async function draft() {
  return new Response('{"status":"draft"}', {
    headers: { "Content-Type": "application/json" },
  });
}
export const asset = (path) =>
  Object.hasOwn(window.previewArt, path) ? window.previewArt[path] : path;

// Keep a session copy for mobile document viewers that disallow local storage.
const values = new Map();
export const storage = {
  getItem(key) {
    if (values.has(key)) return values.get(key);
    try {
      return window.localStorage.getItem("malayin-preview-" + key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    values.set(key, value);
    try {
      window.localStorage.setItem("malayin-preview-" + key, value);
    } catch {
      /* sandboxed view */
    }
  },
};
