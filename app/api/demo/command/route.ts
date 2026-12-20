import { apply, type Demo, type Command } from "../../../demo/domain";
import { isAdmin } from "../../../demo/auth";
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin)
      return Response.json({}, { status: 403 });
    const text = await req.text();
    if (text.length > 3000000)
      return Response.json(
        { error: "Demo workspace too large" },
        { status: 413 },
      );
    const { state, command, admin } = JSON.parse(text) as {
      state: Demo;
      command: Command;
      admin?: boolean;
    };
    if (
      !state ||
      !Number.isInteger(state.version) ||
      !state.products ||
      !Array.isArray(state.orders) ||
      !command ||
      ![
        "place",
        "status",
        "product",
        "settings",
        "content",
        "media",
        "register",
        "quote",
        "reset",
      ].includes(command.type)
    )
      throw Error("Invalid command");
    return Response.json({ state: apply(state, command, admin === true && (await isAdmin())) });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Invalid command" },
      { status: 400 },
    );
  }
}
