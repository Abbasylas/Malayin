// Test-only loader: lets Node import the app's extensionless TypeScript modules and JSON without import attributes.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    if (error?.code !== "ERR_MODULE_NOT_FOUND" || !/^\.{1,2}\//.test(specifier)) throw error;
    return next(specifier + ".ts", context);
  }
}
export async function load(url, context, next) {
  if (url.endsWith(".json"))
    return {
      format: "json",
      source: readFileSync(fileURLToPath(url), "utf8"),
      shortCircuit: true,
    };
  return next(url, context);
}
