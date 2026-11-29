import { useEffect, useState } from "react";
import { PAPER_SIZES, copiesFor } from "../utils/paperSizes";

const DPI = 300; // strip images are made at 300 pixels per inch

// ppi = pixels per inch. Preview uses a small value; printing uses 96 (CSS inch).
function Sheet({ paper, strip, size, ppi }) {
  const copies = copiesFor(paper, size);
  return (
    <div
      style={{
        width: paper.width * ppi,
        height: paper.height * ppi,
        background: "white",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: copies }, (_, i) => (
        <img
          key={i}
          src={strip}
          alt=""
          style={{
            width: size.w * ppi,
            height: size.h * ppi,
            display: "block",
            flexShrink: 0,
          }}
        />
      ))}
    </div>
  );
}

export default function PrintPanel({ strip, onClose }) {
  const [paperKey, setPaperKey] = useState(() => {
    try {
      const saved = localStorage.getItem("booth-paper");
      return PAPER_SIZES[saved] ? saved : "4x6";
    } catch {
      return "4x6";
    }
  });
  const [size, setSize] = useState(null); // design size in inches

  // Measure the image to find out its physical size
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled)
        setSize({ w: img.naturalWidth / DPI, h: img.naturalHeight / DPI });
    };
    img.src = strip;
    return () => {
      cancelled = true;
    };
  }, [strip]);

  if (!size) return <p>Preparing print preview...</p>;

  const paper = PAPER_SIZES[paperKey];
  const tooBig = size.w > paper.width + 0.01 || size.h > paper.height + 0.01;

  // Scale the on-screen preview so any paper size fits nicely
  const previewPpi = Math.min(80, 420 / paper.height);

  const buttonStyle = { fontSize: 22, padding: "12px 28px", margin: "0 8px" };

  return (
    <div>
      {/* Print-only CSS, updated whenever the paper size changes */}
      <style>{`
        @page { size: ${paper.width}in ${paper.height}in; margin: 0; }
        @media screen { #print-area { display: none; } }
        @media print {
          html, body { margin: 0; padding: 0; }
          #root { height: 0; overflow: hidden; }
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: fixed; left: 0; top: 0; }
        }
      `}</style>

      <h2>Print preview</h2>
      <p style={{ margin: 4, color: "#666" }}>
        Design size: {size.w.toFixed(1)} × {size.h.toFixed(1)} in
      </p>

      <label style={{ fontSize: 18 }}>
        Paper size:{" "}
        <select
          value={paperKey}
          onChange={(e) => {
            setPaperKey(e.target.value);
            try {
              localStorage.setItem("booth-paper", e.target.value);
            } catch (err) {
              console.warn("Could not remember paper size:", err);
            }
          }}
          style={{ fontSize: 18, padding: 6 }}
        >
          {Object.entries(PAPER_SIZES).map(([key, p]) => (
            <option key={key} value={key}>
              {p.label}: {copiesFor(p, size)} per sheet
            </option>
          ))}
        </select>
      </label>

      {tooBig && (
        <p style={{ color: "crimson" }}>
          This design is larger than the chosen paper and will be cut off.
        </p>
      )}

      <div style={{ margin: "20px 0" }}>
        <div
          style={{
            display: "inline-block",
            border: "1px solid #bbb",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        >
          <Sheet paper={paper} strip={strip} size={size} ppi={previewPpi} />
        </div>
      </div>

      <div>
        <button onClick={() => window.print()} style={buttonStyle}>
          Print
        </button>
        <button onClick={onClose} style={buttonStyle}>
          Back
        </button>
      </div>

      {/* Real-size copy used only when printing */}
      <div id="print-area">
        <Sheet paper={paper} strip={strip} size={size} ppi={96} />
      </div>
    </div>
  );
}
