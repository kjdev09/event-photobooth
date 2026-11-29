const COLORS = [
  ["#f6d365", "#fda085"],
  ["#a1c4fd", "#c2e9fb"],
  ["#d4fc79", "#96e6a1"],
  ["#fbc2eb", "#a6c1ee"],
];

let cache = null;

function makeOne(i) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 960, 540);
  gradient.addColorStop(0, COLORS[i][0]);
  gradient.addColorStop(1, COLORS[i][1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "bold 220px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(i + 1), 480, 280);
  return canvas.toDataURL("image/jpeg", 0.8);
}

// Four placeholder photos, made once and reused
export function samplePhotos() {
  if (!cache) cache = COLORS.map((_, i) => makeOne(i));
  return cache;
}