import { DEFAULT_TEMPLATE, fillTokens } from "./templates";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Needed so images from Supabase don't block exporting the canvas
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load an image"));
    img.src = src;
  });
}

// Fill a box, cropping the edges (like CSS object-fit: cover)
function drawCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// Fit inside a box without cropping, centered on (cx, cy)
function drawContain(ctx, img, cx, cy, maxW, maxH) {
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

export async function buildStrip(photoUrls, template = DEFAULT_TEMPLATE, vars = {}) {
  const { width, height, slots, texts, background, border, logo } = template;

  // Photos are required. The background and logo are optional,
  // so if they fail to load (for example offline) the strip is still made.
  const [photos, bgImage, logoImage] = await Promise.all([
    Promise.all(photoUrls.map(loadImage)),
    background.image ? loadImage(background.image).catch(() => null) : null,
    logo?.url ? loadImage(logo.url).catch(() => null) : null,
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = background.color;
  ctx.fillRect(0, 0, width, height);
  if (bgImage) drawCover(ctx, bgImage, 0, 0, width, height);

  // Photos
  slots.forEach((slot, i) => {
    if (photos[i]) drawCover(ctx, photos[i], slot.x, slot.y, slot.w, slot.h);
  });

  // Logo
  if (logoImage) drawContain(ctx, logoImage, logo.x, logo.y, logo.maxW, logo.maxH);

  // Texts
  texts.forEach((t) => {
    const content = fillTokens(t.text, vars);
    if (!content) return;
    ctx.fillStyle = t.color;
    ctx.font = `${t.weight || "normal"} ${t.size}px ${t.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(content, t.x, t.y, width - 60); // squeezes long text to fit
  });

  // Border
  if (border.width > 0) {
    ctx.strokeStyle = border.color;
    ctx.lineWidth = border.width;
    ctx.strokeRect(
      border.width / 2,
      border.width / 2,
      width - border.width,
      height - border.width
    );
  }

  return canvas.toDataURL("image/jpeg", 0.95);
}