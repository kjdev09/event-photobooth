import { useEffect, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Group,
  Rect,
  Text,
  Line,
  Image as KonvaImage,
  Transformer,
} from "react-konva";
import { changeLayout, fillTokens } from "../utils/templates";

const PALETTE = [
  ["#f6d365", "#fda085"],
  ["#a1c4fd", "#c2e9fb"],
  ["#d4fc79", "#96e6a1"],
  ["#fbc2eb", "#a6c1ee"],
  ["#fccb90", "#d57eeb"],
  ["#84fab0", "#8fd3f4"],
];
const ALL_ANCHORS = [
  "top-left", "top-center", "top-right", "middle-right",
  "middle-left", "bottom-left", "bottom-center", "bottom-right",
];
const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];
const MAX_SLOTS = 6;

// Load an image for the canvas. Returns null until it is ready.
function useLoadedImage(url) {
  const [loaded, setLoaded] = useState({ url: null, img: null });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setLoaded({ url, img });
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);
  return loaded.url === url ? loaded.img : null;
}

function coverCrop(img, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  return { x: (img.width - sw) / 2, y: (img.height - sh) / 2, width: sw, height: sh };
}

function containBox(img, maxW, maxH) {
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  return { x: (maxW - w) / 2, y: (maxH - h) / 2, width: w, height: h };
}

export default function CanvasEditor({ spec, onChange, vars }) {
  const [selected, setSelected] = useState(null); // { type: "slot" | "text" | "logo", index }
  const [guide, setGuide] = useState(false);
  const nodes = useRef({});
  const trRef = useRef(null);

  const bgImg = useLoadedImage(spec.background.image);
  const logoImg = useLoadedImage(spec.logo.url);

  // Ignore a selection that no longer exists (for example after changing layout)
  const valid =
    selected &&
    ((selected.type === "slot" && selected.index < spec.slots.length) ||
      (selected.type === "text" && selected.index < spec.texts.length) ||
      (selected.type === "logo" && !!spec.logo.url));
  const sel = valid ? selected : null;

  // Fit the strip on screen
  const scale = Math.min(420 / spec.width, 620 / spec.height);

  // Texts are positioned by their center, so offset each node by half its size
  useEffect(() => {
    spec.texts.forEach((_, i) => {
      const n = nodes.current[`text-${i}`];
      if (n) {
        n.offsetX(n.width() / 2);
        n.offsetY(n.height() / 2);
      }
    });
    trRef.current?.getLayer()?.batchDraw();
  });

  // Attach the resize handles to the selected item
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const node = sel ? nodes.current[`${sel.type}-${sel.index}`] : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [sel, spec]);

  // ---- updaters ----
  const updateSlot = (i, patch) =>
    onChange((s) => ({
      ...s,
      slots: s.slots.map((sl, j) => (j === i ? { ...sl, ...patch } : sl)),
    }));
  const updateText = (i, patch) =>
    onChange((s) => ({
      ...s,
      texts: s.texts.map((t, j) => (j === i ? { ...t, ...patch } : t)),
    }));
  const updateLogo = (patch) =>
    onChange((s) => ({ ...s, logo: { ...s.logo, ...patch } }));

  function addSlot() {
    setSelected({ type: "slot", index: spec.slots.length });
    onChange((s) => {
      if (s.slots.length >= MAX_SLOTS) return s;
      const w = Math.round(s.width * 0.5);
      const h = Math.round(w * 0.75);
      return {
        ...s,
        slots: [...s.slots, { x: Math.round((s.width - w) / 2), y: 40, w, h }],
      };
    });
  }

  function removeSlot(i) {
    setSelected(null);
    onChange((s) =>
      s.slots.length <= 1 ? s : { ...s, slots: s.slots.filter((_, j) => j !== i) }
    );
  }

  function centerSelected() {
    if (!sel) return;
    if (sel.type === "slot") {
      updateSlot(sel.index, { x: Math.round((spec.width - spec.slots[sel.index].w) / 2) });
    } else if (sel.type === "text") {
      updateText(sel.index, { x: spec.width / 2 });
    } else {
      updateLogo({ x: spec.width / 2 });
    }
  }

  // Snap to the middle of the strip while dragging, and show a guide line
  function snapToCenter(node, halfWidth) {
    const mid = spec.width / 2;
    if (Math.abs(node.x() + halfWidth - mid) < 12) {
      node.x(mid - halfWidth);
      setGuide(true);
    } else {
      setGuide(false);
    }
  }

  const clearIfBackground = (e) => {
    if (e.target === e.target.getStage() || e.target.name() === "bg") setSelected(null);
  };

  const small = { fontSize: 15, padding: "6px 14px", margin: 4 };

  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          display: "inline-block",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          touchAction: "none",
        }}
      >
        <Stage
          width={spec.width * scale}
          height={spec.height * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={clearIfBackground}
          onTouchStart={clearIfBackground}
        >
          <Layer>
            {/* Background */}
            <Rect name="bg" width={spec.width} height={spec.height} fill={spec.background.color} />
            {bgImg && (
              <KonvaImage
                image={bgImg}
                width={spec.width}
                height={spec.height}
                crop={coverCrop(bgImg, spec.width, spec.height)}
                listening={false}
              />
            )}

            {/* Photo slots */}
            {spec.slots.map((s, i) => {
              const [c1, c2] = PALETTE[i % PALETTE.length];
              return (
                <Group
                  key={`slot-${i}`}
                  ref={(n) => {
                    nodes.current[`slot-${i}`] = n;
                  }}
                  x={s.x}
                  y={s.y}
                  draggable
                  onClick={() => setSelected({ type: "slot", index: i })}
                  onTap={() => setSelected({ type: "slot", index: i })}
                  onDragStart={() => setSelected({ type: "slot", index: i })}
                  onDragMove={(e) => snapToCenter(e.target, s.w / 2)}
                  onDragEnd={(e) => {
                    setGuide(false);
                    updateSlot(i, {
                      x: Math.round(e.target.x()),
                      y: Math.round(e.target.y()),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const n = e.target;
                    const sx = n.scaleX();
                    const sy = n.scaleY();
                    n.scaleX(1);
                    n.scaleY(1);
                    updateSlot(i, {
                      x: Math.round(n.x()),
                      y: Math.round(n.y()),
                      w: Math.round(Math.max(40, s.w * sx)),
                      h: Math.round(Math.max(40, s.h * sy)),
                    });
                  }}
                >
                  <Rect
                    width={s.w}
                    height={s.h}
                    fillLinearGradientStartPoint={{ x: 0, y: 0 }}
                    fillLinearGradientEndPoint={{ x: s.w, y: s.h }}
                    fillLinearGradientColorStops={[0, c1, 1, c2]}
                  />
                  <Text
                    width={s.w}
                    height={s.h}
                    text={String(i + 1)}
                    align="center"
                    verticalAlign="middle"
                    fontSize={Math.min(s.w, s.h) * 0.4}
                    fontStyle="bold"
                    fill="rgba(255,255,255,0.85)"
                    listening={false}
                  />
                </Group>
              );
            })}

            {/* Logo (only when one has been uploaded) */}
            {spec.logo.url && (
              <Group
                ref={(n) => {
                  nodes.current["logo-0"] = n;
                }}
                x={spec.logo.x - spec.logo.maxW / 2}
                y={spec.logo.y - spec.logo.maxH / 2}
                draggable
                onClick={() => setSelected({ type: "logo", index: 0 })}
                onTap={() => setSelected({ type: "logo", index: 0 })}
                onDragStart={() => setSelected({ type: "logo", index: 0 })}
                onDragMove={(e) => snapToCenter(e.target, spec.logo.maxW / 2)}
                onDragEnd={(e) => {
                  setGuide(false);
                  updateLogo({
                    x: Math.round(e.target.x() + spec.logo.maxW / 2),
                    y: Math.round(e.target.y() + spec.logo.maxH / 2),
                  });
                }}
                onTransformEnd={(e) => {
                  const n = e.target;
                  const sx = n.scaleX();
                  const sy = n.scaleY();
                  n.scaleX(1);
                  n.scaleY(1);
                  const maxW = Math.round(Math.max(40, spec.logo.maxW * sx));
                  const maxH = Math.round(Math.max(30, spec.logo.maxH * sy));
                  updateLogo({
                    maxW,
                    maxH,
                    x: Math.round(n.x() + maxW / 2),
                    y: Math.round(n.y() + maxH / 2),
                  });
                }}
              >
                <Rect
                  width={spec.logo.maxW}
                  height={spec.logo.maxH}
                  fill="rgba(0,0,0,0.04)"
                  stroke="#c2185b"
                  strokeWidth={3}
                  dash={[10, 6]}
                />
                {logoImg && (
                  <KonvaImage
                    image={logoImg}
                    {...containBox(logoImg, spec.logo.maxW, spec.logo.maxH)}
                    listening={false}
                  />
                )}
              </Group>
            )}

            {/* Texts */}
            {spec.texts.map((t, i) => (
              <Text
                key={`text-${i}`}
                ref={(n) => {
                  nodes.current[`text-${i}`] = n;
                }}
                x={t.x}
                y={t.y}
                text={fillTokens(t.text, vars) || t.text || " "}
                fontSize={t.size}
                fontFamily={t.font}
                fontStyle={t.weight === "bold" ? "bold" : "normal"}
                fill={t.color}
                draggable
                onClick={() => setSelected({ type: "text", index: i })}
                onTap={() => setSelected({ type: "text", index: i })}
                onDragStart={() => setSelected({ type: "text", index: i })}
                onDragMove={(e) => snapToCenter(e.target, 0)}
                onDragEnd={(e) => {
                  setGuide(false);
                  updateText(i, {
                    x: Math.round(e.target.x()),
                    y: Math.round(e.target.y()),
                  });
                }}
                onTransformEnd={(e) => {
                  const n = e.target;
                  const k = n.scaleY();
                  n.scaleX(1);
                  n.scaleY(1);
                  updateText(i, {
                    size: Math.round(Math.max(12, t.size * k)),
                    x: Math.round(n.x()),
                    y: Math.round(n.y()),
                  });
                }}
              />
            ))}

            {/* Border */}
            {spec.border.width > 0 && (
              <Rect
                x={spec.border.width / 2}
                y={spec.border.width / 2}
                width={spec.width - spec.border.width}
                height={spec.height - spec.border.width}
                stroke={spec.border.color}
                strokeWidth={spec.border.width}
                listening={false}
              />
            )}

            {/* Center guide (only while dragging near the middle) */}
            {guide && (
              <Line
                points={[spec.width / 2, 0, spec.width / 2, spec.height]}
                stroke="#e53935"
                strokeWidth={3}
                dash={[14, 10]}
                listening={false}
              />
            )}

            <Transformer
              ref={trRef}
              rotateEnabled={false}
              keepRatio={sel?.type === "text"}
              enabledAnchors={sel?.type === "text" ? CORNERS : ALL_ANCHORS}
              boundBoxFunc={(oldBox, newBox) =>
                newBox.width < 14 || newBox.height < 14 ? oldBox : newBox
              }
              borderStroke="#c2185b"
              anchorStroke="#c2185b"
              anchorSize={12}
            />
          </Layer>
        </Stage>
      </div>

      {/* Tools for the selected item */}
      <div style={{ marginTop: 12, minHeight: 90 }}>
        {!sel && (
          <p style={{ color: "#666", margin: 4 }}>
            Click an item to select it, then drag it or use the handles to resize.
          </p>
        )}

        {sel?.type === "slot" && (
          <div>
            <b>Photo {sel.index + 1}</b>
            <div>
              <button style={small} onClick={centerSelected}>Center horizontally</button>
              <button
                style={small}
                disabled={spec.slots.length <= 1}
                onClick={() => removeSlot(sel.index)}
              >
                Remove this slot
              </button>
            </div>
          </div>
        )}

        {sel?.type === "text" && (
          <div>
            <b>Text</b>
            <div>
              <input
                value={spec.texts[sel.index].text}
                onChange={(e) => updateText(sel.index, { text: e.target.value })}
                style={{ fontSize: 16, padding: 6, width: 200, maxWidth: "90%" }}
              />
            </div>
            <div>
              Size:{" "}
              <input
                type="number"
                min="12"
                max="300"
                value={spec.texts[sel.index].size}
                onChange={(e) =>
                  updateText(sel.index, {
                    size: Math.min(300, Math.max(12, Number(e.target.value) || 12)),
                  })
                }
                style={{ fontSize: 16, padding: 4, width: 70 }}
              />
              <button style={small} onClick={centerSelected}>Center horizontally</button>
            </div>
          </div>
        )}

        {sel?.type === "logo" && (
          <div>
            <b>Logo</b>
            <div>
              <button style={small} onClick={centerSelected}>Center horizontally</button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 8 }}>
          <button style={small} disabled={spec.slots.length >= MAX_SLOTS} onClick={addSlot}>
            + Add photo slot
          </button>
          <button
            style={small}
            onClick={() => {
              setSelected(null);
              onChange((s) => changeLayout(s, s.layoutId));
            }}
          >
            Reset positions
          </button>
        </div>
        <p style={{ fontSize: 13, color: "#666", margin: 4 }}>
          The booth takes one photo per slot ({spec.slots.length} now, up to {MAX_SLOTS}).
        </p>
      </div>
    </div>
  );
}