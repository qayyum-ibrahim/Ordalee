import { getOptimizedImageUrl } from '@/lib/utils/cloudinaryImage';
import { RECEIPT_COLOR as COLOR, ReceiptContent } from './receiptContent';

const WIDTH = 360; // Like a phone. All sizes below are in this scale
const SCALE = 3;
const SIDE = 22;
const TOOTH = 8;
// WhatsApp shrinks pictures by their longest side. Taller than this, the text
// would be too small to read, so the caller sends the PDF.
const MAX_HEIGHT = 1250;

type Ctx = CanvasRenderingContext2D;

function setFont(ctx: Ctx, size: number, weight = 400) {
  ctx.font = `${weight} ${size}px "Inter Variable", system-ui, sans-serif`;
}

// Splits text into lines that fit. A single long word is split too.
function wrap(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (ctx.measureText(longer).width <= maxWidth) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const letter of word) {
        if (line && ctx.measureText(line + letter).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += letter;
      }
    }
    lines.push(line);
  }
  return lines;
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number | number[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

// Draws the receipt and returns its height.
function draw(ctx: Ctx, content: ReceiptContent, logo: HTMLImageElement | null, height: number): number {
  const inner = WIDTH - SIDE * 2;
  ctx.textBaseline = 'alphabetic';

  function text(value: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function rule(y: number) {
    ctx.fillStyle = COLOR.border;
    ctx.fillRect(SIDE, y, inner, 1);
  }

  // A label on the left and a value on the right. Returns the next y.
  function row(label: string, value: string, y: number, size: number, isStrong: boolean): number {
    setFont(ctx, size, isStrong ? 700 : 400);
    text(label, SIDE, y, isStrong ? COLOR.text : COLOR.muted);
    const room = inner - ctx.measureText(label).width - 16;
    setFont(ctx, size, isStrong ? 700 : 600);
    const lines = wrap(ctx, value, room);
    lines.forEach((line, i) => text(line, WIDTH - SIDE, y + i * size * 1.35, COLOR.text, 'right'));
    return y + (lines.length - 1) * size * 1.35;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, WIDTH, height);

  // Header. Measured first, because the blue goes behind the text.
  setFont(ctx, 22, 700);
  const nameLines = wrap(ctx, content.businessName, inner);
  setFont(ctx, 14);
  const contactLines = content.contacts.flatMap((line) => wrap(ctx, line, inner));
  const logoSpace = logo ? 58 : 0;
  const headerHeight = 24 + logoSpace + nameLines.length * 28 + contactLines.length * 20 + 64;
  box(ctx, 0, 0, WIDTH, headerHeight, [0, 0, 24, 24], COLOR.primary);
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(SIDE, 24, 46, 46, 11);
    ctx.clip();
    ctx.drawImage(logo, SIDE, 24, 46, 46);
    ctx.restore();
  }
  let y = 24 + logoSpace + 20;
  setFont(ctx, 22, 700);
  for (const line of nameLines) { text(line, SIDE, y, '#FFFFFF'); y += 28; }
  y -= 3;
  setFont(ctx, 14);
  for (const line of contactLines) { text(line, SIDE, y, '#FFFFFF'); y += 20; }

  // Total
  const cardTop = headerHeight - 46;
  ctx.save();
  ctx.shadowColor = 'rgba(22, 40, 110, 0.18)';
  ctx.shadowBlur = 24 * SCALE;
  ctx.shadowOffsetY = 8 * SCALE;
  box(ctx, 16, cardTop, WIDTH - 32, 128, 18, '#FFFFFF');
  ctx.restore();
  setFont(ctx, 12, 600);
  text('TOTAL', WIDTH / 2, cardTop + 28, COLOR.muted, 'center');
  let size = 38;
  setFont(ctx, size, 600);
  while (size > 16 && ctx.measureText(content.total).width > WIDTH - 72) setFont(ctx, --size, 600);
  text(content.total, WIDTH / 2, cardTop + 70, COLOR.text, 'center');
  setFont(ctx, 14, 600);
  const statusWidth = ctx.measureText(content.status.text).width + 28;
  box(ctx, (WIDTH - statusWidth) / 2, cardTop + 85, statusWidth, 27, 14, content.status.isOwed ? COLOR.owedSoft : COLOR.paidSoft);
  text(content.status.text, WIDTH / 2, cardTop + 103.5, content.status.isOwed ? COLOR.owed : COLOR.paid, 'center');

  y = cardTop + 128 + 34;
  for (const detail of content.details) y = row(detail.label, detail.value, y, 15, false) + 28;
  y -= 10;

  for (const item of content.items) {
    rule(y);
    y += 27;
    setFont(ctx, 16, 600);
    const totalWidth = ctx.measureText(item.total).width;
    text(item.total, WIDTH - SIDE, y, COLOR.text, 'right');
    for (const line of wrap(ctx, item.name, inner - totalWidth - 16)) { text(line, SIDE, y, COLOR.text); y += 21; }
    setFont(ctx, 14);
    text(item.sum, SIDE, y, COLOR.muted);
    y += 15;
  }

  rule(y);
  y += 29;
  for (const line of content.totals) y = row(line.label, line.value, y, line.isStrong ? 18 : 15, !!line.isStrong) + 27;
  y -= 8;

  if (content.notes) {
    rule(y);
    y += 25;
    setFont(ctx, 12, 600);
    text('NOTE', SIDE, y, COLOR.muted);
    y += 21;
    setFont(ctx, 14);
    for (const line of wrap(ctx, content.notes, inner)) { text(line, SIDE, y, COLOR.text); y += 20; }
  }

  y += 18;
  setFont(ctx, 15, 600);
  for (const line of wrap(ctx, content.thanks, inner)) { text(line, WIDTH / 2, y, COLOR.text, 'center'); y += 21; }
  setFont(ctx, 12);
  text(content.madeWith, WIDTH / 2, y, COLOR.muted, 'center');
  y += 24;

  // The torn paper edge
  ctx.fillStyle = COLOR.behind;
  ctx.beginPath();
  ctx.moveTo(0, y + TOOTH);
  for (let x = 0; x <= WIDTH; x += TOOTH) ctx.lineTo(x, y + ((x / TOOTH) % 2 ? 0 : TOOTH));
  ctx.lineTo(WIDTH, y + TOOTH * 2);
  ctx.lineTo(0, y + TOOTH * 2);
  ctx.fill();

  if (content.isVoid) {
    ctx.save();
    ctx.translate(WIDTH / 2, y * 0.62);
    ctx.rotate(-Math.PI / 7);
    setFont(ctx, 104, 700);
    text('VOID', 0, 36, COLOR.void, 'center');
    ctx.restore();
  }

  return Math.ceil(y + TOOTH * 2);
}

// With no internet, or a slow one, the receipt goes without the logo.
function loadLogo(url: string | undefined): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 2500);
    image.src = getOptimizedImageUrl(url, { width: 160, height: 160, format: 'jpg' });
  });
}

// Returns null when the receipt is too long to read as a picture.
export async function drawReceiptImage(content: ReceiptContent, logoUrl: string | undefined): Promise<Blob | null> {
  const [logo] = await Promise.all([
    loadLogo(logoUrl),
    ...[400, 600, 700].map((weight) => document.fonts.load(`${weight} 16px "Inter Variable"`, 'A₦').catch(() => [])),
  ]);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const height = draw(ctx, content, logo, 0); // Only to measure
  if (height > MAX_HEIGHT) return null;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  ctx.scale(SCALE, SCALE);
  draw(ctx, content, logo, height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
