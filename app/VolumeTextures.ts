import { CanvasTexture, SRGBColorSpace } from "three";
import { books } from "./data";

function texture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d")!);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function shadowMap() {
  return texture(512, 640, (ctx) => {
    // Several penumbra widths around the footprint, with a sharp occlusion core.
    for (const [dx, dy, blur, alpha] of [
      [25, 18, 29, 0.42],
      [10, 9, 9, 0.58],
      [2, 3, 4, 0.74],
    ]) {
      ctx.filter = `blur(${blur}px)`;
      ctx.fillStyle = `rgba(36,14,4,${alpha})`;
      ctx.fillRect(96 + dx, 88 + dy, 320, 464);
    }
  });
}

export function edges(vertical: boolean) {
  return texture(512, 512, (ctx) => {
    if (vertical) {
      ctx.translate(512, 0);
      ctx.rotate(Math.PI * 0.5);
    }
    const paper = ctx.createLinearGradient(0, 0, 0, 512);
    paper.addColorStop(0, "#ae906e");
    paper.addColorStop(0.12, "#f7ead6");
    paper.addColorStop(0.75, "#e8d8bf");
    paper.addColorStop(0.96, "#cab693");
    paper.addColorStop(1, "#8d765f");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 5 + Math.random() * 12) {
      ctx.fillStyle = `rgba(92,63,36,${0.17 + Math.random() * 0.42})`;
      ctx.fillRect(0, y, 512, 2 + Math.random() * 3);
      ctx.fillStyle = "#fff9ebaa";
      ctx.fillRect(0, y + 4, 512, 3);
    }
    const fade = ctx.createLinearGradient(0, 0, 512, 0);
    fade.addColorStop(0, "#3a10002a");
    fade.addColorStop(0.66, "#48210100");
    fade.addColorStop(1, "#42230633");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 512, 512);
  });
}

export function sleeve(image: HTMLImageElement) {
  return texture(image.width, image.height, (ctx) => {
    const w = image.width,
      h = image.height;
    ctx.drawImage(image, 0, 0);
    // The print stays intact. A narrow highlight follows the binding groove.
    const wash = ctx.createLinearGradient(0, 0, w, 0);
    for (const [t, c] of [
      [0, "#17090028"],
      [0.006, "#ffffff44"],
      [0.021, "#fff0"],
      [0.91, "#fff0"],
      [0.926, "#33110216"],
      [0.935, "#1d090755"],
      [0.942, "#ffffff55"],
      [0.954, "#fcf8f208"],
      [0.978, "#ffffff30"],
      [0.994, "#25070046"],
      [1, "#16070092"],
    ] as const)
      wash.addColorStop(t, c);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff4d";
    ctx.fillRect(0, 0, w, 1.5);
    ctx.fillStyle = "#35160766";
    ctx.fillRect(0, h - 2, w, 2);
  });
}

function leaf(right: boolean, print?: (ctx: CanvasRenderingContext2D) => void) {
  return texture(512, 768, (ctx) => {
    const paper = ctx.createLinearGradient(0, 0, 512, 768);
    paper.addColorStop(0, "#fffdf3");
    paper.addColorStop(1, "#f7efd9");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 10000; i++) {
      ctx.fillStyle = "#a5875615";
      ctx.fillRect(Math.random() * 512, Math.random() * 768, 1.5, 1);
    }
    ctx.save();
    print?.(ctx);
    ctx.restore();
    const fold = ctx.createLinearGradient(
      right ? 0 : 512,
      0,
      right ? 512 : 0,
      0,
    );
    fold.addColorStop(0, "#452312a8");
    fold.addColorStop(0.045, "#80472440");
    fold.addColorStop(0.15, "#ffffff18");
    fold.addColorStop(0.97, "#d39e6400");
    fold.addColorStop(1, "#71431b18");
    ctx.fillStyle = fold;
    ctx.fillRect(0, 0, 512, 768);
  });
}

export function spread(index: number, en: boolean, img: HTMLImageElement) {
  const b = books[index],
    l = en ? 1 : 0;
  const print = (ctx: CanvasRenderingContext2D) => {
    ctx.direction = en ? "ltr" : "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#a34426";
    ctx.font = '28px "IBM Plex Sans Arabic", "IBM Plex Sans", sans-serif';
    ctx.fillText(en ? "Publisher’s selection" : "مختارات الدار", 256, 90);
    ctx.fillRect(205, 126, 102, 2);
  };
  return {
    verso: leaf(false, (ctx) => {
      print(ctx);
      ctx.fillStyle = "#24202a";
      ctx.font = 'bold 46px Amiri,"EB Garamond",serif';
      ctx.fillText(b.title[l], 246, 235, 400);
      let lines: string[] = [];
      // Fit the complete description even while local literary fonts load.
      for (let size = 37; size >= 21; size--) {
        ctx.font = size + 'px Amiri,"EB Garamond",serif';
        lines = [""];
        for (const word of b.summary[l].split(" ")) {
          const last = lines.length - 1;
          const candidate = (lines[last] + " " + word).trim();
          if (ctx.measureText(candidate).width > 390) lines.push(word);
          else lines[last] = candidate;
        }
        if (lines.length <= 7) break;
      }
      lines.forEach((line, i) => ctx.fillText(line, 246, 310 + i * 49, 395));
      ctx.fillStyle = "#923619";
      ctx.font = 'bold 32px "IBM Plex Sans Arabic","IBM Plex Sans", sans-serif';
      ctx.fillText(en ? "View book details →" : "تفاصيل الكتاب ←", 246, 694);
    }),
    recto: leaf(true, (ctx) => {
      print(ctx);
      const h = 438,
        w = (h * img.width) / img.height;
      ctx.save();
      ctx.shadowColor = "#421c0077";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(img, 268 - w / 2, 178, w, h);
      ctx.restore();
      ctx.font = '38px Amiri,"EB Garamond",serif';
      ctx.fillStyle = "#24202a";
      ctx.fillText(b.author[l], 268, 695, 395);
    }),
  };
}

// Unprinted endpapers carry a restrained blind-stamped rosette, never fake text.
export function endpaper() {
  return leaf(true, (ctx) => {
    ctx.strokeStyle = "#ab8155";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(38, 35, 436, 698);
    ctx.strokeRect(43, 40, 426, 688);
    ctx.translate(256, 384);
    for (let k = 0; k < 16; k++) {
      ctx.rotate(Math.PI / 8);
      ctx.beginPath();
      ctx.ellipse(0, 37, 23, 63, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}
