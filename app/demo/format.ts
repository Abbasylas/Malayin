// One formatter for every number shown in the cart, checkout, orders and invoice.
// Arabic mode renders Arabic-Indic digits; English mode renders Latin digits.
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
const persianDigits = "۰۱۲۳۴۵۶۷۸۹";

const locale = (en: boolean) => (en ? "en-US" : "ar-EG-u-nu-arab");

/** Replace every ASCII digit in a string with Arabic-Indic digits (Arabic mode only). */
export function digits(value: string | number, en: boolean) {
  const text = String(value);
  return en
    ? text
    : text.replace(/[0-9]/g, (d) => arabicDigits[+d]);
}

/** Convert Arabic-Indic and Persian digits (and the Arabic decimal/thousands marks) to Latin digits. */
export function latinDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");
}

/** A whole or decimal number in the active locale. */
export function num(n: number, en: boolean, fraction = 0) {
  return new Intl.NumberFormat(locale(en), {
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(n);
}

/** USD from integer cents, e.g. $3.00 or ٣٫٠٠ $. */
export function usd(cents: number, en: boolean) {
  const value = num(cents / 100, en, 2);
  return en ? "$" + value : value + " $";
}

/** Dates and times in the active locale and numbering system. */
export function when(iso: string, en: boolean) {
  return new Date(iso).toLocaleString(locale(en), {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Short numeric order reference derived deterministically from the order id (digits only, so it localises cleanly). */
export function orderRef(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return "ML-" + String((h >>> 0) % 100000000).padStart(8, "0");
}

/** Plural-aware phrase. Arabic uses singular / dual / 3-10 plural / 11+ singular accusative forms. */
export function plural(
  n: number,
  en: boolean,
  forms: { en: [string, string]; ar: [string, string, string, string] },
) {
  if (en) return `${num(n, true)} ${n === 1 ? forms.en[0] : forms.en[1]}`;
  if (n === 1) return forms.ar[0];
  if (n === 2) return forms.ar[1];
  return `${num(n, false)} ${n >= 3 && n <= 10 ? forms.ar[2] : forms.ar[3]}`;
}
/** "3 copies" / "نسخة واحدة". */
export const copies = (n: number, en: boolean) =>
  plural(n, en, { en: ["copy", "copies"], ar: ["نسخة واحدة", "نسختان", "نسخ", "نسخة"] });
/** "2 titles" / "عنوانان". */
export const titles = (n: number, en: boolean) =>
  plural(n, en, { en: ["title", "titles"], ar: ["عنوان واحد", "عنوانان", "عناوين", "عنواناً"] });
/** Badge text capped at 99+, localized digits. */
export const badge = (n: number, en: boolean) => (n > 99 ? num(99, en) + "+" : num(n, en));
