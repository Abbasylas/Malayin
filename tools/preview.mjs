/**
 * Generate a self-contained offline preview from the same Store component.
 * Run from the project root with node tools/preview.mjs.
 */
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const base = fileURLToPath(new URL("../", import.meta.url));
const art = {};
for (const filename of await readdir(resolve(base, "public"), {
  recursive: true,
})) {
  if (!/\.(jpg|webp|png)$/.test(filename)) continue;
  const mime =
    extname(filename) === ".jpg" ? "jpeg" : extname(filename).slice(1);
  art["/" + filename] =
    "data:image/" +
    mime +
    ";base64," +
    (await readFile(resolve(base, "public", filename))).toString("base64");
}
const globals = resolve(base, "app/globals.css");
const styles = await postcss([tailwind({ base, optimize: true })]).process(
  await readFile(globals, "utf8"),
  { from: globals },
);
const offline = {
  name: "offline-preview",
  setup(build) {
    build.onResolve({ filter: /global-preview\.css$/ }, () => ({
      path: globals,
      namespace: "global",
    }));
    build.onLoad({ filter: /.*/, namespace: "global" }, () => ({
      contents: styles.css,
      loader: "css",
      resolveDir: base,
    }));
    build.onResolve({ filter: /^\// }, (args) => {
      if (args.kind === "url-token")
        return { path: resolve(base, "public", "." + args.path) };
    });
    build.onResolve({ filter: /^(next\/|preview\/)/ }, (args) => ({
      path: args.path,
      namespace: "adapter",
    }));
    build.onLoad({ filter: /.*/, namespace: "adapter" }, ({ path }) => {
      const modules = {
        "next/dynamic": `
          import { lazy, Suspense } from 'react'
          export default load => {
            const Component = lazy(() => load().then(m => (m && m.default ? m : { default: m })))
            return function Async(props) {
              return <Suspense fallback={null}><Component {...props}/></Suspense>
            }
          }`,
        "next/link": `export default function Link({prefetch,replace,scroll,...props}){return <a {...props}/>}`,
        "next/image": `export default function Image({priority,fill,unoptimized,quality,placeholder,...props}){return <img {...props}/>}`,
        "next/navigation": `
          import {navigation,session} from './tools/offline.mjs'
          export const useRouter = ()=>({push:path=>navigation.assign(path),replace:path=>navigation.replace(path),back:()=>session.back()})
          export const usePathname = ()=>navigation.pathname
          export const useSearchParams = ()=>new URLSearchParams(navigation.search)
          `,
        "preview/jsx-runtime": `
          import {jsx as native,Fragment} from 'react/jsx-runtime'
          import {asset,href} from './tools/offline.mjs'
          export {Fragment}
          export function jsx(type,props,key){
            if(type==='img') props={...props,src:asset(props.src)}
            if(type==='a') props={...props,href:href(props.href)}
            return native(type,props,key)
          }
          export {jsx as jsxs}`,
      };
      if (!modules[path]) throw Error("Missing offline adapter for " + path);
      return { contents: modules[path], loader: "jsx", resolveDir: base };
    });
    build.onLoad({ filter: /[\\/]app[\\/][^\\/]+\.tsx?$/ }, async ({ path }) => {
      if (!path.startsWith(base)) return;
      const source = (await readFile(path, "utf8"))
        .replace(/document\.cookie\s*=\s*/g, "void ")
        .replaceAll("new URL(location.href)", "new URL(location.current)")
        .replace(
          /import\s+(\w+)\s+from\s+(['"][^'"]+\.module\.css['"])/g,
          "import * as $1 from $2",
        )
        .replace(/window\.(location|history|fetch)\b/g, "$1");
      const prelude =
        "import {navigation as location, session as history, draft as fetch,storage as localStorage} from '../tools/offline.mjs';\n";
      return { contents: prelude + source, loader: "tsx" };
    });
  },
};
const result = await build({
  absWorkingDir: base,
  entryPoints: ["tools/preview-entry.jsx"],
  outfile: "preview.js",
  write: false,
  metafile: true,
  minify: true,
  target: "es2022",
  charset: "utf8",
  legalComments: "inline",
  bundle: true,
  jsx: "automatic",
  jsxImportSource: "preview",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_REVIEW_BUILD": '"offline-preview"',
  },
  loader: {
    ".module.css": "local-css",
    ".woff2": "dataurl",
    ".jpg": "dataurl",
    ".webp": "dataurl",
    ".png": "dataurl",
  },
  plugins: [offline],
});
const output = (ext) =>
  result.outputFiles.find((f) => f.path.endsWith(ext)).text;
// Include the notices for bundled libraries and all local font licenses.
const packages = new Set(
  Object.keys(result.metafile.inputs)
    .map((input) => input.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0])
    .filter(Boolean),
);
const notices = [];
for (const dir of [...packages, "public/fonts"]) {
  const names = await readdir(resolve(base, dir));
  for (const name of names.filter((n) =>
    dir.startsWith("public")
      ? n.endsWith(".txt")
      : /^licen[cs]e(\.(txt|md))?$/i.test(n),
  )) {
    notices.push(
      dir +
        "/" +
        name +
        "\n" +
        (await readFile(resolve(base, dir, name), "utf8")),
    );
  }
}
const html = `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>دار العلم للملايين · معاينة محليّة</title>
<style>${output(".css")}</style></head><body>
<div id="root"></div><noscript>يرجى تفعيل جافاسكريبت لتصفّح الكتب. Please enable JavaScript to explore this preview.</noscript>
<script type="application/json" id="licenses">${JSON.stringify(notices).replaceAll("<", "\\u003c")}</script>
<script>window.previewArt=${JSON.stringify(art)};${output(".js")}</script></body></html>`;
const destination = resolve(base, "../Malayin-Preview.html");
await writeFile(destination, html);
console.log(destination, (Buffer.byteLength(html) / 1e6).toFixed(1) + " MB");
