import { useEffect, useState } from "react";
import { buildStrip } from "../utils/buildStrip";

export default function StripPreview({ photos, onBack }) {
  const [strip, setStrip] = useState(null);

  useEffect(() => {
    let cancelled = false;
    buildStrip(photos).then((url) => {
      if (!cancelled) setStrip(url);
    });
    return () => {
      cancelled = true;
    };
  }, [photos]);

  const buttonStyle = { fontSize: 22, padding: "12px 28px", margin: "0 8px" };

  if (!strip) return <p>Creating your photo strip...</p>;

  return (
    <div>
      <h2>Your photo strip!</h2>
      <img
        src={strip}
        alt="Photo strip"
        style={{ maxHeight: "70vh", maxWidth: "100%", boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}
      />
      <div style={{ marginTop: 20 }}>
        <a href={strip} download="photo-strip.jpg">
          <button style={buttonStyle}>Download</button>
        </a>
        <button onClick={onBack} style={buttonStyle}>
          New session
        </button>
      </div>
    </div>
  );
}