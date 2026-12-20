import catalogue from "../../../sources/catalogue.json";
import { record } from "../../../database/store";
import { validEmail, validLine } from "../../validation";

export const runtime = "nodejs";
const reject = (status = 400) =>
  Response.json({ status: "invalid" }, { status });
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && !URL.canParse(origin)) return reject(403);
  if (
    origin &&
    new URL(req.url).host !== new URL(origin).host &&
    new URL(origin).host !== req.headers.get("host")
  )
    return reject(403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reject(415);
  if (Number(req.headers.get("content-length")) > 8192) return reject(413);
  const reader = req.body?.getReader();
  if (!reader) return reject();
  const buffer = new Uint8Array(8192);
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.byteLength > buffer.length) {
      await reader.cancel();
      return reject(413);
    }
    buffer.set(value, size);
    size += value.byteLength;
  }
  const raw = new TextDecoder().decode(buffer.subarray(0, size));
  const value = await Promise.resolve(raw)
    .then((x) => JSON.parse(x))
    .catch(() => null);
  if (
    !value ||
    !["ar", "en"].includes(value.locale) ||
    !validEmail(value.email)
  )
    return reject();
  const { locale, name, city, bag, kind } = value;
  const email = value.email.trim().toLowerCase();
  let details;
  if (kind === "inquiry") {
    if (
      !validLine(name) ||
      !validLine(city) ||
      !bag ||
      typeof bag !== "object" ||
      Array.isArray(bag)
    )
      return reject();
    const entries = Object.entries(bag);
    if (!entries.length || entries.length > 100) return reject();
    const titles = [];
    for (const [key, quantity] of entries) {
      const i = Number(key);
      if (
        String(i) !== key ||
        !Number.isInteger(i) ||
        !catalogue[i] ||
        !catalogue[i].code ||
        ("demo" in catalogue[i] && catalogue[i].demo) ||
        typeof quantity !== "number" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      )
        return reject();
      titles.push({
        i,
        code: catalogue[i].code,
        title: catalogue[i].title,
        quantity,
      });
    }
    details = { name: name.trim(), city: city.trim(), titles };
  } else if (kind !== "newsletter") return reject();
  try {
    return Response.json({ status: await record({ locale, email, details }) });
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }
}
