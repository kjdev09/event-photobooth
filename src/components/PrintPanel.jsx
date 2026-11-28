import { useState } from "react";
import { PAPER_SIZES } from "../utils/paperSizes";

const STRIP_W = 2; // inches
const STRIP_H = 6; // inches

// ppi = pixels per inch. Preview uses a small value; printing uses 96 (CSS inch).
function Sheet({ paper, strip, ppi }) {
  return (
    <div
      style={{
        width: paper.width * ppi,
        height: paper.height * ppi,
        background: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: paper.copies }, (_, i) => (
        <img
          key={i}
          src={strip}
          alt=""
          style={{ width: STRIP_W * ppi, height: STRIP_H * ppi, display: "block" }}
        />
      ))}
    </div>
  );
}

export default function PrintPanel({ strip, onClose }) {
  const [paperKey, setPaperKey] = useState("4x6-two");
  const paper = PAPER_SIZES[paperKey];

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

      <label style={{ fontSize: 18 }}>
        Paper size:{" "}
        <select
          value={paperKey}
          onChange={(e) => setPaperKey(e.target.value)}
          style={{ fontSize: 18, padding: 6 }}
        >
          {Object.entries(PAPER_SIZES).map(([key, p]) => (
            <option key={key} value={key}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      <div style={{ margin: "20px 0" }}>
        <div
          style={{
            display: "inline-block",
            border: "1px solid #bbb",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        >
          <Sheet paper={paper} strip={strip} ppi={previewPpi} />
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
        <Sheet paper={paper} strip={strip} ppi={96} />
      </div>
    </div>
  );
}