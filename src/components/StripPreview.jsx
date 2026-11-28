import { useEffect, useState } from "react";
import { buildStrip } from "../utils/buildStrip";
import PrintPanel from "./PrintPanel";
import { uploadSession } from "../utils/uploadSession";

export default function StripPreview({ photos, onBack }) {
  const [strip, setStrip] = useState(null);
  const [showPrint, setShowPrint] = useState(false);
  const [session, setSession] = useState({ status: "uploading" });

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const url = await buildStrip(photos);
      if (cancelled) return;
      setStrip(url);

      try {
        const result = await uploadSession(url);
        if (!cancelled) setSession({ status: "done", ...result });
      } catch (err) {
        console.error("Upload failed:", err);
        if (!cancelled) setSession({ status: "error", message: err.message });
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [photos]);

  const buttonStyle = { fontSize: 22, padding: "12px 28px", margin: "0 8px" };

  if (!strip) return <p>Creating your photo strip...</p>;
  if (showPrint) {
    return <PrintPanel strip={strip} onClose={() => setShowPrint(false)} />;
  }

  return (
    <div>
      <h2>Your photo strip!</h2>
      <img
        src={strip}
        alt="Photo strip"
        style={{
          maxHeight: "70vh",
          maxWidth: "100%",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}
      />
      <p style={{ fontSize: 16 }}>
        {session.status === "uploading" && "☁️ Saving to the cloud..."}
        {session.status === "done" && "✅ Saved to the cloud"}
        {session.status === "error" &&
          "⚠️ Cloud upload failed (you can still print or download)"}
      </p>
      {session.status === "done" && (
        <p style={{ fontSize: 14, wordBreak: "break-all" }}>{session.link}</p>
      )}
      <div style={{ marginTop: 20 }}>
        <a href={strip} download="photo-strip.jpg">
          <button style={buttonStyle}>Download</button>
        </a>
        <button onClick={() => setShowPrint(true)} style={buttonStyle}>
          Print
        </button>
        <button onClick={onBack} style={buttonStyle}>
          New session
        </button>
      </div>
    </div>
  );
}
