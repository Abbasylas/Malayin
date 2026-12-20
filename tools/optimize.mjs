import sharp from "sharp";
import { readdir } from "node:fs/promises";
const p = "public/";
for (const file of await readdir(p))
  if (file.endsWith(".jpg"))
    await sharp(p + file)
      .resize({
        width: file === "logo.jpg" ? 112 : 310,
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toFile(p + file + ".webp");
await sharp(p + "beirut.webp")
  .resize(1024)
  .webp({ quality: 64 })
  .toFile(p + "harbour.webp");
