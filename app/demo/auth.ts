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

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
/**
 * Same-origin guard for the demo endpoints. A request is trusted when its Origin host equals the host the
 * request was addressed to (Host / forwarded host), or when both are loopback hosts on the same port, so
 * localhost, 127.0.0.1 and [::1] all work in development. Anything else is cross-origin and rejected.
 */
export function trustedOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host).split(",")[0].trim().toLowerCase();
  if (o.host.toLowerCase() === host) return true;
  const [hName, hPort = ""] = host.startsWith("[") ? [host.slice(0, host.indexOf("]") + 1), host.slice(host.indexOf("]") + 2)] : host.split(":");
  return LOOPBACK.has(o.hostname.toLowerCase()) && LOOPBACK.has(hName) && o.port === hPort;
}
