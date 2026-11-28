// All the layout numbers live here so templates can change them later
export const DEFAULT_LAYOUT = {
  width: 600, // 2 inches at 300 DPI
  height: 1800, // 6 inches at 300 DPI
  padding: 30,
  gap: 20,
  footerHeight: 240,
  background: "#ffffff",
  textColor: "#333333",
  footerText: "VJ & KJ", // change to your names
  footerSubtext: "Our Wedding Day",
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Draw an image into a box, cropping the edges so it fills without stretching
function drawCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale; // how much of the source to use
  const sh = h / scale;
  const sx = (img.width - sw) / 2; // center the crop
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export async function buildStrip(photoUrls, layout = DEFAULT_LAYOUT) {
  const { width, height, padding, gap, footerHeight } = layout;

  const images = await Promise.all(photoUrls.map(loadImage));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Background
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, width, height);

  // Work out the size of each photo slot
  const count = images.length;
  const photoW = width - padding * 2;
  const photoH =
    (height - padding - footerHeight - gap * (count - 1)) / count;

  // Draw each photo
  images.forEach((img, i) => {
    const y = padding + i * (photoH + gap);
    drawCover(ctx, img, padding, y, photoW, photoH);
  });

  // Footer text
  const footerTop = height - footerHeight;
  ctx.fillStyle = layout.textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText(layout.footerText, width / 2, footerTop + footerHeight * 0.4);

  ctx.font = "32px Georgia, serif";
  ctx.fillText(layout.footerSubtext, width / 2, footerTop + footerHeight * 0.7);

  return canvas.toDataURL("image/jpeg", 0.95);
}