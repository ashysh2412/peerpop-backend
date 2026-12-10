import { shortTitle } from "./rules";

/**
 * Draws a featured creator's Peerpop Spotlight Story card (1080 × 1920) in the browser.
 * It's an honour first: the photo and the achievement are big, the follower count is a small line.
 * Drawn on the creator's own phone, so it costs no server time.
 */
export type CardInput = {
  name: string;
  photoUrl: string | null;
  title: string;
  category: string;
  date: string;
  audience: string | null;
  fontFamily: string;
};

const W = 1080;
const H = 1920;
const YELLOW = "#f0b100";
const INK = "#111111";

function loadImage(url: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Wraps text into at most `max` lines that fit `width`. */
function lines(ctx: CanvasRenderingContext2D, text: string, width: number, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) line = next;
    else {
      out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  if (out.length > max) {
    out.length = max;
    out[max - 1] = `${out[max - 1].replace(/\s+\S*$/, "")}…`;
  }
  return out;
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

export async function drawSpotlightCard(canvas: HTMLCanvasElement, c: CardInput) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const font = (weight: number, size: number) => `${weight} ${size}px ${c.fontFamily}`;

  // Black, with a soft Peerpop-yellow glow behind the photo.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 760, 60, W / 2, 760, 760);
  glow.addColorStop(0, "rgba(240,177,0,0.28)");
  glow.addColorStop(1, "rgba(240,177,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // A thin yellow frame.
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Header: star + PEERPOP SPOTLIGHT.
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.arc(W / 2, 230, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  star(ctx, W / 2, 233, 28);
  ctx.fillStyle = YELLOW;
  ctx.font = font(800, 46);
  ctx.letterSpacing = "12px";
  ctx.fillText("PEERPOP SPOTLIGHT", W / 2 + 6, 350);
  ctx.letterSpacing = "0px";

  // The photo, big, in a yellow ring.
  const cx = W / 2;
  const cy = 760;
  const r = 300;
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fill();
  const img = c.photoUrl ? await loadImage(c.photoUrl) : null;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) {
    const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
    ctx.drawImage(img, cx - (img.width * s) / 2, cy - (img.height * s) / 2, img.width * s, img.height * s);
  } else {
    ctx.fillStyle = "#2a2a2a";
    ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    ctx.fillStyle = YELLOW;
    ctx.font = font(800, 260);
    ctx.textBaseline = "middle";
    ctx.fillText(c.name.charAt(0).toUpperCase(), cx, cy + 10);
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();
  // Star medal on the ring.
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.arc(cx + r * 0.72, cy + r * 0.72, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  star(ctx, cx + r * 0.72, cy + r * 0.72 + 3, 38);

  // Name, then the honour.
  let y = 1190;
  ctx.fillStyle = "#ffffff";
  ctx.font = font(800, 84);
  for (const l of lines(ctx, c.name, 880, 2)) {
    ctx.fillText(l, W / 2, y);
    y += 96;
  }
  y += 10;
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = font(500, 38);
  ctx.fillText("Featured in the Peerpop Spotlight", W / 2, y);
  y += 90;
  ctx.fillStyle = YELLOW;
  ctx.font = font(800, 66);
  const title = shortTitle(c.title);
  for (const l of lines(ctx, title, 900, 2)) {
    ctx.fillText(l, W / 2, y);
    y += 78;
  }
  if (c.category && c.category.toLowerCase() !== title.toLowerCase()) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = font(600, 40);
    ctx.fillText(c.category, W / 2, y + 4);
    y += 60;
  }

  // Date and (small) audience.
  y = Math.max(y + 30, 1560);
  ctx.fillStyle = YELLOW;
  ctx.fillRect(W / 2 - 60, y - 40, 120, 4);
  ctx.fillStyle = "#ffffff";
  ctx.font = font(600, 38);
  ctx.fillText(`Awarded ${c.date}`, W / 2, y + 20);
  if (c.audience) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = font(500, 30);
    ctx.fillText(`${c.audience} at the time of recognition`, W / 2, y + 70);
  }

  // Brand.
  ctx.fillStyle = YELLOW;
  ctx.font = font(800, 48);
  ctx.fillText("peerpop.in", W / 2, H - 130);
}

export function cardBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}
