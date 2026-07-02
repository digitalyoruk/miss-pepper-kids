import fontkit from "@pdf-lib/fontkit";
import { readFile } from "fs/promises";
import path from "path";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import { getMediaImageUrl, getOriginalMediaUrl } from "@/lib/media-image";
import type { OrderDetail } from "@/lib/actions/orders";
import { formatPrice } from "@/lib/cart";

const FONT_FILE = path.join(
  process.cwd(),
  "src/lib/pdf/fonts/NotoSans-Regular.ttf"
);

function resolveImageUrl(
  image: string | null | undefined,
  origin: string
): { primary: string; fallback: string } | null {
  if (image == null || typeof image !== "string") return null;
  const t = image.trim();
  if (!t) return null;
  if (t.startsWith("http://") || t.startsWith("https://")) {
    const original = getOriginalMediaUrl(t);
    const optimized = getMediaImageUrl(t, "pdf");
    return { primary: optimized, fallback: original };
  }
  if (t.startsWith("/")) {
    const local = `${origin}${t}`;
    return { primary: local, fallback: local };
  }
  return null;
}

async function tryEmbedFromUrl(pdfDoc: PDFDocument, url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) return null;
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length < 4) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return pdfDoc.embedJpg(buf);
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return pdfDoc.embedPng(buf);
  }
  return null;
}

async function embedRemoteImage(
  pdfDoc: PDFDocument,
  urls: { primary: string; fallback: string }
) {
  try {
    return (
      (await tryEmbedFromUrl(pdfDoc, urls.primary)) ??
      (urls.fallback !== urls.primary
        ? await tryEmbedFromUrl(pdfDoc, urls.fallback)
        : null)
    );
  } catch {
    return null;
  }
}

function wrapLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, fontSize) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) {
      lines.push(line);
      line = "";
    }
    if (font.widthOfTextAtSize(w, fontSize) <= maxWidth) {
      line = w;
      continue;
    }
    let chunk = "";
    for (const ch of w) {
      const trial = chunk + ch;
      if (font.widthOfTextAtSize(trial, fontSize) <= maxWidth) chunk = trial;
      else {
        if (chunk) lines.push(chunk);
        chunk = ch;
      }
    }
    line = chunk;
  }
  if (line) lines.push(line);
  return lines;
}

/** pdf-lib: origin bottom-left; y is baseline. */
export async function renderOrderPdfBuffer(
  order: OrderDetail,
  origin: string
): Promise<Uint8Array> {
  const fontBytes = await readFile(FONT_FILE);
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const font = await pdfDoc.embedFont(fontBytes);

  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 44;
  const imgBox = 48;
  const nameMaxW = 230;
  const colQty = 352;
  const colUnit = 412;
  const colTot = 472;
  const minY = margin + 20;

  let page = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - margin;

  const drawLine = (size: number, t: string, color = rgb(0.12, 0.12, 0.12)) => {
    page.drawText(t, { x: margin, y: y - size, size, font, color });
    y -= size + 4;
  };

  const ensureSpace = (need: number) => {
    if (y - need >= minY) return;
    page = pdfDoc.addPage([pageW, pageH]);
    y = pageH - margin;
  };

  drawLine(16, "Sipariş özeti", rgb(0.05, 0.05, 0.05));
  y -= 4;

  const created = new Date(order.created_at).toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const blocks = [
    `Referans: ${order.reference_number}`,
    `Firma / İsim: ${order.name}`,
    `Telefon: ${order.phone}`,
    ...(order.email ? [`E-posta: ${order.email}`] : []),
    ...(order.address ? [`Adres: ${order.address}`] : []),
    `Tarih: ${created}`,
    ...(order.note ? [`Sipariş notu: ${order.note}`] : []),
  ];

  for (const block of blocks) {
    for (const ln of wrapLines(block, font, 10, pageW - 2 * margin)) {
      ensureSpace(16);
      drawLine(10, ln);
    }
  }

  y -= 8;
  ensureSpace(36);
  drawLine(11, "Ürünler", rgb(0, 0, 0));
  y -= 2;

  const hdrSize = 9;
  const hdrColor = rgb(0.35, 0.35, 0.35);
  ensureSpace(22);
  page.drawText("Görsel", {
    x: margin,
    y: y - hdrSize,
    size: hdrSize,
    font,
    color: hdrColor,
  });
  page.drawText("Ürün", {
    x: margin + imgBox + 8,
    y: y - hdrSize,
    size: hdrSize,
    font,
    color: hdrColor,
  });
  page.drawText("Adet", {
    x: colQty,
    y: y - hdrSize,
    size: hdrSize,
    font,
    color: hdrColor,
  });
  page.drawText("Birim", {
    x: colUnit,
    y: y - hdrSize,
    size: hdrSize,
    font,
    color: hdrColor,
  });
  page.drawText("Tutar", {
    x: colTot,
    y: y - hdrSize,
    size: hdrSize,
    font,
    color: hdrColor,
  });
  y -= hdrSize + 4;
  page.drawLine({
    start: { x: margin, y: y + 2 },
    end: { x: pageW - margin, y: y + 2 },
    thickness: 0.4,
    color: rgb(0.78, 0.78, 0.78),
  });
  y -= 8;

  const body = 9.5;

  for (const item of order.items) {
    const qtyN = Number(item.quantity);
    const qStr =
      Number.isFinite(qtyN) ? String(Math.floor(qtyN)) : String(item.quantity);
    const lineTotal = Number(item.price) * (Number.isFinite(qtyN) ? qtyN : 0);
    const unitStr = formatPrice(item.price);
    const totStr = formatPrice(String(lineTotal));

    const nameLines = wrapLines(item.name, font, body, nameMaxW);
    const textBlockH = nameLines.length * (body + 2);
    const rowH = Math.max(imgBox + 14, textBlockH + 12);

    ensureSpace(rowH + 4);

    const rowTop = y;
    const imgX = margin;
    const imgBottom = rowTop - imgBox - 6;

    const url = resolveImageUrl(item.image, origin);
    let embedded = url ? await embedRemoteImage(pdfDoc, url) : null;
    if (embedded) {
      const iw = embedded.width;
      const ih = embedded.height;
      const sc = Math.min(imgBox / iw, imgBox / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      const ix = imgX + (imgBox - dw) / 2;
      const iy = imgBottom + (imgBox - dh) / 2;
      page.drawImage(embedded, { x: ix, y: iy, width: dw, height: dh });
    } else {
      page.drawRectangle({
        x: imgX,
        y: imgBottom,
        width: imgBox,
        height: imgBox,
        borderColor: rgb(0.88, 0.88, 0.88),
        borderWidth: 0.4,
        color: rgb(0.96, 0.96, 0.96),
      });
    }

    let ty = rowTop;
    const nameX = margin + imgBox + 10;
    for (const nl of nameLines) {
      page.drawText(nl, {
        x: nameX,
        y: ty - body,
        size: body,
        font,
        color: rgb(0.1, 0.1, 0.1),
      });
      ty -= body + 2;
    }

    const numY = rowTop - body;
    page.drawText(qStr, {
      x: colQty,
      y: numY,
      size: body,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText(unitStr, {
      x: colUnit,
      y: numY,
      size: body,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText(totStr, {
      x: colTot,
      y: numY,
      size: body,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });

    y = rowTop - rowH;
  }

  y -= 6;
  ensureSpace(40);
  page.drawLine({
    start: { x: margin, y: y + 2 },
    end: { x: pageW - margin, y: y + 2 },
    thickness: 0.4,
    color: rgb(0.78, 0.78, 0.78),
  });
  y -= 12;
  drawLine(10, `Toplam adet: ${order.totalQuantity}`);
  drawLine(11, `Genel toplam: ${formatPrice(String(order.totalPrice))}`, rgb(0, 0, 0));

  return pdfDoc.save();
}
