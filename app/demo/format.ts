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
