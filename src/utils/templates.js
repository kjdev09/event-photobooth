export const FONTS = [
  { label: "Georgia (classic)", value: "Georgia, serif" },
  { label: "Times New Roman", value: '"Times New Roman", serif' },
  { label: "Palatino", value: '"Palatino Linotype", Palatino, serif' },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Trebuchet", value: '"Trebuchet MS", sans-serif' },
  { label: "Courier", value: '"Courier New", monospace' },
  { label: "Script (Brush Script)", value: '"Brush Script MT", cursive' },
];

export const THEMES = [
  { name: "Classic white", background: "#ffffff", text: "#333333", border: "#333333" },
  { name: "Blush", background: "#f8e1e7", text: "#7a2e4a", border: "#c2185b" },
  { name: "Midnight", background: "#14213d", text: "#fca311", border: "#fca311" },
  { name: "Sage", background: "#e6ede3", text: "#3d5a40", border: "#6b8f71" },
  { name: "Black & gold", background: "#111111", text: "#d4af37", border: "#d4af37" },
];

// Sizes are in pixels at 300 DPI (600 px = 2 inches)
const LAYOUT_CONFIGS = {
  strip4: {
    label: "Classic strip: 4 photos (2×6 in)",
    width: 600, height: 1800, padding: 30, gap: 20, footer: 300,
    cols: 1, rows: 4, titleSize: 60, subtitleSize: 30,
  },
  strip3: {
    label: "Tall strip: 3 photos (2×6 in)",
    width: 600, height: 1800, padding: 30, gap: 20, footer: 300,
    cols: 1, rows: 3, titleSize: 60, subtitleSize: 30,
  },
  card4: {
    label: "Photo card: 4 photos in a grid (4×6 in)",
    width: 1200, height: 1800, padding: 40, gap: 24, footer: 300,
    cols: 2, rows: 2, titleSize: 96, subtitleSize: 44,
  },
};

export const LAYOUTS = Object.entries(LAYOUT_CONFIGS).map(([id, c]) => ({
  id,
  label: c.label,
}));

// Work out the photo slots and the footer positions for a layout
function buildLayout(id) {
  const c = LAYOUT_CONFIGS[id] ?? LAYOUT_CONFIGS.strip4;
  const slotW = (c.width - c.padding * 2 - c.gap * (c.cols - 1)) / c.cols;
  const slotH = (c.height - c.padding - c.footer - c.gap * (c.rows - 1)) / c.rows;

  const slots = [];
  for (let r = 0; r < c.rows; r++) {
    for (let col = 0; col < c.cols; col++) {
      slots.push({
        x: Math.round(c.padding + col * (slotW + c.gap)),
        y: Math.round(c.padding + r * (slotH + c.gap)),
        w: Math.round(slotW),
        h: Math.round(slotH),
      });
    }
  }

  const top = c.height - c.footer;
  const cx = c.width / 2;

  return {
    width: c.width,
    height: c.height,
    slots,
    logoBox: { x: cx, y: top + 65, maxW: c.width * 0.5, maxH: 90 },
    texts: [
      { id: "title", text: "{title}", x: cx, y: top + 170, size: c.titleSize, weight: "bold" },
      { id: "subtitle", text: "{subtitle}", x: cx, y: top + 245, size: c.subtitleSize, weight: "normal" },
    ],
  };
}

export function createTemplate(layoutId = "strip4", themeName = "Classic white") {
  const layout = buildLayout(layoutId);
  const theme = THEMES.find((t) => t.name === themeName) ?? THEMES[0];
  return {
    layoutId,
    width: layout.width,
    height: layout.height,
    slots: layout.slots,
    background: { color: theme.background, image: null },
    border: { width: 0, color: theme.border },
    logo: { url: null, ...layout.logoBox },
    texts: layout.texts.map((t) => ({
      ...t,
      color: theme.text,
      font: FONTS[0].value,
    })),
  };
}

// Switch to another layout but keep colors, fonts, text, background and logo
export function changeLayout(template, layoutId) {
  const layout = buildLayout(layoutId);
  return {
    ...template,
    layoutId,
    width: layout.width,
    height: layout.height,
    slots: layout.slots,
    logo: { ...template.logo, ...layout.logoBox },
    texts: layout.texts.map((t, i) => ({
      ...t,
      text: template.texts[i]?.text ?? t.text,
      color: template.texts[i]?.color ?? "#333333",
      font: template.texts[i]?.font ?? FONTS[0].value,
    })),
  };
}

// Replace {title} and {subtitle} with the event's text
export function fillTokens(text, vars = {}) {
  return String(text ?? "")
    .replace(/\{title\}/g, vars.title ?? "")
    .replace(/\{subtitle\}/g, vars.subtitle ?? "");
}

// Used when an event has no template
export const DEFAULT_TEMPLATE = createTemplate();