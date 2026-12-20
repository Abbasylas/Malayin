import { cookies } from "next/headers";
import { equal, isAdmin, sign } from "../../../demo/auth";
export async function GET() {
  return Response.json({ admin: await isAdmin() });
}
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin)
      return Response.json({}, { status: 403 });
    const body = await req.json();
    const jar = await cookies();
    if (body.logout) {
      jar.delete("malayin-admin");
      return Response.json({ admin: false });
    }
    const password =
      process.env.DEMO_ADMIN_PASSWORD ||
      (process.env.VERCEL ? "" : "review-local");
    const user = process.env.DEMO_ADMIN_USER || "malayin";
    if (
      !password ||
      (!process.env.DEMO_SESSION_SECRET && process.env.VERCEL) ||
      typeof body.password !== "string" ||
      typeof body.username !== "string" ||
      !equal(body.username.trim().toLowerCase(), user.toLowerCase()) ||
      !equal(body.password, password)
    )
      return Response.json({ admin: false }, { status: 401 });
    const expires = String(Date.now() + 8 * 3600000);
    jar.set("malayin-admin", expires + "." + sign(expires), {
      httpOnly: true,
      sameSite: "strict",
      secure: !!process.env.VERCEL,
      path: "/",
      maxAge: 28800,
    });
    return Response.json({ admin: true });
  } catch {
    return Response.json({}, { status: 400 });
  }
}
