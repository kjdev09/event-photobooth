import { useEffect, useState } from "react";
import { uploadSession } from "../utils/uploadSession";
import { buildStrip } from "../utils/buildStrip";
import { DEFAULT_TEMPLATE } from "../utils/templates";
import QRCode from "qrcode";
import PrintPanel from "./PrintPanel";

export default function StripPreview({ photos, event, onBack }) {
  const [strip, setStrip] = useState(null);
  const [showPrint, setShowPrint] = useState(false);
  const [session, setSession] = useState({ status: "uploading" });

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const template = event?.template ?? DEFAULT_TEMPLATE;
      const vars = event
        ? { title: event.footer_text, subtitle: event.footer_subtext }
        : { title: "Anna & Ben", subtitle: "Our Wedding Day" };

      const url = await buildStrip(photos, template, vars);
      if (cancelled) return;
      setStrip(url);

      try {
        const result = await uploadSession(url, event?.id);
        const qr = await QRCode.toDataURL(result.link, { width: 300, margin: 2 });
        if (!cancelled) setSession({ status: "done", ...result, qr });
      } catch (err) {
        console.error("Upload failed:", err);
        if (!cancelled) setSession({ status: "error", message: err.message });
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [photos, event]);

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
        style={{ maxHeight: "70vh", maxWidth: "100%", boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}
      />

      <p style={{ fontSize: 16 }}>
        {session.status === "uploading" && "☁️ Saving to the cloud..."}
        {session.status === "done" && "✅ Saved to the cloud"}
        {session.status === "error" && `⚠️ Cloud upload failed: ${session.message}`}
      </p>

      {session.status === "done" && (
        <div style={{ margin: "16px 0" }}>
          <img src={session.qr} alt="QR code" style={{ width: 180 }} />
          <p style={{ fontSize: 18, margin: 4 }}>📱 Scan to get your photos</p>
        </div>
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