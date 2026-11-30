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
        await enqueue({
          id,
          dataUrl: url,
          eventId: event?.id ?? null,
          createdAt: Date.now(),
        });
        await flushQueue();
        const waiting = await isPending(id);
        if (!cancelled)
          setSession({ status: waiting ? "queued" : "saved", id, link, qr });
      } catch (err) {
        console.error("Saving failed:", err);
        if (!cancelled)
          setSession({ status: "error", message: err.message, id, link, qr });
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
      if (!(await isPending(id)))
        setSession((s) => ({ ...s, status: "saved" }));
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

  if (!strip) {
    return (
      <div className="notice">
        <h2>Making your photo strip...</h2>
      </div>
    );
  }

  if (showPrint) {
    return <PrintPanel strip={strip} onClose={() => setShowPrint(false)} />;
  }

  return (
    <div className="result">
      <div>
        {/* The strip slides out from under this slot */}
        <div className="print-slot" />
        <div className="strip-window">
          <img className="strip-img" src={strip} alt="Your photo strip" />
        </div>
      </div>

      <div className="side">
        <h2>Your photo strip!</h2>

        {session.qr && session.status !== "error" && (
          <div className="qr-card">
            <img src={session.qr} alt="QR code for your photos" />
            <p>Scan to get your photos</p>
          </div>
        )}

        <div className={`status ${session.status}`}>
          {session.status === "saving" && "Saving to the cloud..."}
          {session.status === "saved" && "Saved to the cloud"}
          {session.status === "queued" &&
            "No connection yet. Your photos are safe and will upload automatically. Your QR link will work as soon as they do."}
          {session.status === "error" && `Could not save: ${session.message}`}
        </div>

        <div className="actions">
          <button className="primary" onClick={() => setShowPrint(true)}>
            Print
          </button>
          <a href={strip} download="photo-strip.jpg">
            <button className="quiet">Download</button>
          </a>
          <button className="quiet" onClick={onBack}>
            New session
          </button>
        </div>
      </div>
    </div>
  );
}
