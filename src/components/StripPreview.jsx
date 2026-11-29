import { useEffect, useState } from "react";
import { newSession } from "../utils/uploadSession";
import { enqueue, flushQueue, isPending } from "../utils/uploadQueue";
import { buildStrip } from "../utils/buildStrip";
import { DEFAULT_TEMPLATE } from "../utils/templates";
import QRCode from "qrcode";
import PrintPanel from "./PrintPanel";

const IDLE_SECONDS = 120; // go back to the start screen after this long with no touches

export default function StripPreview({ photos, event, onBack }) {
  const [strip, setStrip] = useState(null);
  const [showPrint, setShowPrint] = useState(false);
  // status: "saving" | "saved" | "queued" | "error"
  const [session, setSession] = useState({ status: "saving" });

  // Build the strip, show the QR code, and save it for upload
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

      const { id, link } = newSession();
      const qr = await QRCode.toDataURL(link, { width: 300, margin: 2 });
      if (cancelled) return;
      setSession({ status: "saving", id, link, qr });

      try {
        await enqueue({ id, dataUrl: url, eventId: event?.id ?? null, createdAt: Date.now() });
        await flushQueue();
        const waiting = await isPending(id);
        if (!cancelled) setSession({ status: waiting ? "queued" : "saved", id, link, qr });
      } catch (err) {
        console.error("Saving failed:", err);
        if (!cancelled) setSession({ status: "error", message: err.message, id, link, qr });
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [photos, event]);

  // While waiting for the connection, check whether the upload has finished
  useEffect(() => {
    if (session.status !== "queued") return;
    const id = session.id;
    const timer = setInterval(async () => {
      if (!(await isPending(id))) setSession((s) => ({ ...s, status: "saved" }));
    }, 4000);
    return () => clearInterval(timer);
  }, [session.status, session.id]);

  // Start over if nobody touches the screen for a while
  useEffect(() => {
    let timer;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(onBack, IDLE_SECONDS * 1000);
    };
    reset();
    const events = ["pointerdown", "keydown"];
    events.forEach((name) => window.addEventListener(name, reset));
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [onBack]);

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
        {session.status === "saving" && "☁️ Saving to the cloud..."}
        {session.status === "saved" && "✅ Saved to the cloud"}
        {session.status === "queued" &&
          "📡 No connection yet. Your photos are safe and will upload automatically. Your QR link will work as soon as they do."}
        {session.status === "error" && `⚠️ Could not save: ${session.message}`}
      </p>

      {session.qr && session.status !== "error" && (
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