import { useEffect, useRef, useState } from "react";

const COUNTDOWN_SECONDS = 3;
const PAUSE_AFTER_SHOT = 700; // ms

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Camera({ onDone, photoCount = 4, aspect }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const [facingMode, setFacingMode] = useState("user"); // "user" = front, "environment" = rear
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const [phase, setPhase] = useState("live"); // "live" | "capturing" | "review"
  const [count, setCount] = useState(null);
  const [currentShot, setCurrentShot] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [flash, setFlash] = useState(false);

  // Only mirror the front camera (rear camera should look natural)
  const mirror = facingMode === "user";

  // Start (or restart) the camera whenever facingMode changes
  useEffect(() => {
    let stream;
    let cancelled = false;

    async function startCamera() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        videoRef.current.srcObject = s;
        await videoRef.current.play();

        // Labels/devices are only listed after permission is granted
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((d) => d.kind === "videoinput");
        setHasMultipleCameras(cams.length > 1);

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
  }, [facingMode]);

  function takePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.92);
  }

  async function runCountdown() {
    for (let n = COUNTDOWN_SECONDS; n >= 1; n--) {
      setCount(n);
      await sleep(1000);
    }
    setCount(null);
  }

  // Capture the shots at the given slot numbers, e.g. [0,1,2,3] or just [2]
  async function captureShots(slots) {
    setPhase("capturing");
    for (const slot of slots) {
      setCurrentShot(slot);
      await runCountdown();

      const image = takePhoto();
      setPhotos((prev) => {
        const next = [...prev];
        next[slot] = image;
        return next;
      });

      // Quick white flash so guests know the photo was taken
      setFlash(true);
      await sleep(150);
      setFlash(false);
      await sleep(PAUSE_AFTER_SHOT);
    }
    setPhase("review");
  }

  function startSession() {
    setPhotos([]);
    captureShots(Array.from({ length: photoCount }, (_, i) => i));
  }

  function retakeOne(slot) {
    captureShots([slot]);
  }

  function switchCamera() {
    setReady(false); // the new camera isn't ready yet
    setFacingMode((m) => (m === "user" ? "environment" : "user"));
  }

  if (error) return <p style={{ color: "red" }}>Camera error: {error}</p>;

  const buttonStyle = { fontSize: 22, padding: "12px 28px", margin: "0 8px" };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      {/* Live preview area (hidden during review, but stays mounted) */}
      <div
        style={{
          position: "relative",
          display: phase === "review" ? "none" : "block",
          overflow: "hidden",
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: "100%",
            background: "#000",
            display: "block",
            transform: mirror ? "scaleX(-1)" : "none",
          }}
        />
        {/* Framing guide: shows what part of the picture ends up in the photo */}
        {aspect && (
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              aspectRatio: String(aspect),
              maxWidth: "100%",
              boxSizing: "border-box",
              border: "3px dashed rgba(255,255,255,0.9)",
              boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
              pointerEvents: "none",
            }}
          />
        )}
        {/* Countdown number */}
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

        {/* Progress label */}
        {phase === "capturing" && (
          <div
            style={{
              position: "absolute",
              top: 12,
              left: 0,
              right: 0,
              color: "white",
              fontSize: 28,
              textShadow: "0 0 8px rgba(0,0,0,0.8)",
            }}
          >
            Photo {currentShot + 1} of {photoCount}
          </div>
        )}

        {/* White flash */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "white",
            opacity: flash ? 0.9 : 0,
            transition: "opacity 0.15s",
            pointerEvents: "none",
          }}
        />
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Live controls */}
      {phase === "live" && (
        <div style={{ marginTop: 16 }}>
          <button onClick={startSession} disabled={!ready} style={buttonStyle}>
            {ready ? "Start" : "Starting camera..."}
          </button>
          {hasMultipleCameras && (
            <button
              onClick={switchCamera}
              disabled={!ready}
              style={buttonStyle}
            >
              Switch camera
            </button>
          )}
        </div>
      )}

      {/* Review screen */}
      {phase === "review" && (
        <div>
          <h2>Happy with your photos?</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
            }}
          >
            {photos.map((src, i) => (
              <div key={i}>
                <img
                  src={src}
                  alt={`Photo ${i + 1}`}
                  style={{ width: "100%" }}
                />
                <button
                  onClick={() => retakeOne(i)}
                  style={{ fontSize: 16, padding: "6px 16px", marginTop: 6 }}
                >
                  Retake this one
                </button>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 20 }}>
            <button onClick={startSession} style={buttonStyle}>
              Retake all
            </button>
            <button onClick={() => onDone(photos)} style={buttonStyle}>
              Looks good!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
