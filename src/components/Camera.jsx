import { useEffect, useRef, useState } from "react";

const MIRROR_PHOTOS = true; // true = saved photo matches the mirrored preview

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Camera() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(null); // 3, 2, 1, or null
  const [photo, setPhoto] = useState(null); // captured image (data URL)

  // Start the camera (same as before)
  useEffect(() => {
    let stream;
    let cancelled = false;

    async function startCamera() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        videoRef.current.srcObject = s;
        await videoRef.current.play();
        setReady(true);
      } catch (err) {
        if (!cancelled) setError(err.name + ": " + err.message);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Draw the current video frame onto the canvas and return it as an image
  function takePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (MIRROR_PHOTOS) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", 0.92);
  }

  // 3-2-1 countdown, then capture
  async function startCountdown() {
    for (let n = 3; n >= 1; n--) {
      setCount(n);
      await sleep(1000);
    }
    setCount(null);
    setPhoto(takePhoto());
  }

  if (error) return <p style={{ color: "red" }}>Camera error: {error}</p>;

  return (
    <div style={{ position: "relative", maxWidth: 800, margin: "0 auto" }}>
      {/* Live video (hidden after a photo is taken, but kept running) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: "100%",
          background: "#000",
          transform: "scaleX(-1)",
          display: photo ? "none" : "block",
        }}
      />

      {/* Captured photo */}
      {photo && <img src={photo} alt="Captured" style={{ width: "100%" }} />}

      {/* Countdown number over the video */}
      {count && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 200,
            fontWeight: "bold",
            color: "white",
            textShadow: "0 0 20px rgba(0,0,0,0.7)",
          }}
        >
          {count}
        </div>
      )}

      {/* Hidden canvas used for capturing */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Buttons */}
      <div style={{ marginTop: 16 }}>
        {!photo ? (
          <button
            onClick={startCountdown}
            disabled={!ready || count !== null}
            style={{ fontSize: 24, padding: "12px 32px" }}
          >
            {ready ? "Start" : "Starting camera..."}
          </button>
        ) : (
          <button
            onClick={() => setPhoto(null)}
            style={{ fontSize: 24, padding: "12px 32px" }}
          >
            Retake
          </button>
        )}
      </div>
    </div>
  );
}