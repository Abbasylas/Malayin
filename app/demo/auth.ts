import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
const secret = () =>
  process.env.DEMO_SESSION_SECRET ||
  (process.env.VERCEL ? "" : "local-demo-development-only");
export function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}
export function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export async function isAdmin() {
  const value = (await cookies()).get("malayin-admin")?.value?.split(".");
  return (
    !!secret() &&
    !!value &&
    value.length === 2 &&
    Number(value[0]) > Date.now() &&
    equal(sign(value[0]), value[1])
  );
}
