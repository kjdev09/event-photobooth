import { useEffect, useState } from "react";
import { flushQueue, pendingCount } from "../utils/uploadQueue";

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

export default function BoothStatus() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);

  // Retry waiting uploads every 15 seconds and whenever the connection returns
  useEffect(() => {
    let cancelled = false;

    async function tick() {
      await flushQueue();
      const n = await pendingCount();
      if (!cancelled) setPending(n);
    }

    const goOnline = () => {
      setOnline(true);
      tick();
    };
    const goOffline = () => setOnline(false);

    tick();
    const timer = setInterval(tick, 15000);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Keep the screen from going to sleep
  useEffect(() => {
    let lock = null;

    async function request() {
      try {
        if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen");
      } catch (err) {
        console.warn("Screen wake lock unavailable:", err);
      }
    }

    request();
    const onVisible = () => {
      if (document.visibilityState === "visible") request();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release();
    };
  }, []);

  return (
    <div style={{ margin: "24px 0", fontSize: 14, color: "#666" }}>
      {!online && (
        <p style={{ color: "crimson", margin: 4 }}>
          📡 No internet. Photos are still being saved on this device.
        </p>
      )}
      {pending > 0 && (
        <p style={{ color: "#b26a00", margin: 4 }}>
          ⏳ {pending} {pending === 1 ? "session is" : "sessions are"} waiting to upload.
          They will upload automatically.
        </p>
      )}
      <button onClick={toggleFullscreen} style={{ fontSize: 14, padding: "4px 12px" }}>
        ⛶ Fullscreen
      </button>
    </div>
  );
}