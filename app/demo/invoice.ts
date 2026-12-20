import type { Order } from "./domain";
import { digits, num, orderRef, usd, when } from "./format";
// Draw the bilingual invoice using the browser's native Arabic shaping and embed each page as a PDF image.
export async function invoice(order: Order, en = false) {
  const n = (v: string | number) => digits(v, en);
  await document.fonts.ready;
  const pages: Uint8Array[] = [];
  for (let start = 0; start < order.lines.length; start += 12) {
    const canvas = document.createElement("canvas");
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fdfaf3";
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = "#12294a";
    const line = (
      t: string,
      x: number,
      y: number,
      dir: CanvasDirection = "ltr",
      size = 27,
      max = 1080,
    ) => {
      ctx.direction = dir;
      ctx.textAlign = dir === "rtl" ? "right" : "left";
      ctx.font = `${size}px Amiri, Arial, serif`;
      ctx.fillText(t, x, y, max);
    };
    // Draw separately shaped runs left to right so mixed Arabic digits, symbols and Latin text keep their order.
    const runs = (items: string[], x: number, y: number, size = 27) => {
      ctx.font = `${size}px Amiri, Arial, serif`;
      ctx.textAlign = "left";
      for (const item of items) {
        ctx.direction = en || !/[٠-٩]/.test(item) || /[A-Za-z]/.test(item) ? "ltr" : "rtl";
        ctx.fillText(item, x, y);
        x += ctx.measureText(item).width + 14;
      }
    };
    line("Dar El Ilm Lilmalayin", 80, 110, "ltr", 44);
    line("دار العلم للملايين", 1160, 110, "rtl", 44);
    line("DEMO INVOICE · فاتورة تجريبية", 80, 185, "ltr", 35);
    runs(["Order · الطلب", n(orderRef(order.id)), "·", when(order.at, en)], 80, 228);
    runs([order.contact.name, "·", order.contact.city, "·", n(order.contact.phone)], 80, 270);
    line(
      "Cash on delivery (simulation) · الدفع عند الاستلام (تجريبي)",
      80,
      315,
    );
    line(
      "Demonstration only: no real order, payment or email · عرض تجريبي فقط: لا طلب ولا دفع ولا رسالة حقيقية",
      80,
      356,
      "ltr",
      22,
    );
    let y = 390;
    for (const item of order.lines.slice(start, start + 12)) {
      line(item.title[0], 1160, y, "rtl", 29, 900);
      line(item.title[1], 80, y + 35, "ltr", 24, 840);
      runs([num(item.quantity, en), "×", usd(item.cents, en)], 80, y + 68, 25);
      line(usd(item.cents * item.quantity, en), 1160, y + 68, "rtl", 25);
      y += 98;
    }
    if (start + 12 >= order.lines.length) {
      line("Subtotal · المجموع الفرعي", 80, 1600);
      line(usd(order.subtotal, en), 1160, 1600, "rtl");
      line("Delivery · التوصيل", 80, 1640);
      line(usd(order.shipping, en), 1160, 1640, "rtl");
      line("Total · الإجمالي", 80, 1690, "ltr", 38);
      line(usd(order.total, en), 1160, 1690, "rtl", 38);
    }
    pages.push(
      new Uint8Array(
        await (
          await new Promise<Blob>((resolve) =>
            canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.92),
          )
        ).arrayBuffer(),
      ),
    );
  }
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  let length = 0;
  const offsets = [0];
  const add = (s: string | Uint8Array) => {
    const bytes = typeof s === "string" ? enc.encode(s) : s;
    parts.push(bytes);
    length += bytes.length;
  };
  const obj = (id: number, body: string) => {
    offsets[id] = length;
    add(`${id} 0 obj\n${body}\nendobj\n`);
  };
  add("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(
    2,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`,
  );
  pages.forEach((img, i) => {
    const id = 3 + i * 3;
    obj(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
    );
    offsets[id + 1] = length;
    add(
      `${id + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`,
    );
    add(img);
    add("\nendstream\nendobj\n");
    const stream = "q 595 0 0 842 0 0 cm /Im Do Q";
    obj(id + 2, `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  const xref = length;
  add(
    `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join(
        "",
      )}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`,
  );
  const all = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  const url = URL.createObjectURL(new Blob([all], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `Malayin-demo-${orderRef(order.id)}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
