import { useEffect, useRef, useState } from "react";

const COUNTDOWN_SECONDS = 3;
const PAUSE_AFTER_SHOT = 700; // ms

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Size of the framing guide as a share of the visible camera window.
// slot = photo slot shape, frame = full camera picture, stage = visible window.
function guideStyle(slot, frame, stage) {
  // Work in units where the window is 1 wide and 1/stage tall.
  // The video fills the window (object-fit: cover), so the whole camera
  // picture is at least as big as the window in both directions.
  const frameW = frame <= stage ? 1 : frame / stage;
  const frameH = frame <= stage ? 1 / frame : 1 / stage;

  // The strip crops the picture to the slot shape, centered
  const guideW = slot > frame ? frameW : frameH * slot;
  const guideH = slot > frame ? frameW / slot : frameH;

  return {
    width: `${Math.min(100, guideW * 100)}%`,
    height: `${Math.min(100, guideH * stage * 100)}%`,
  };
}

export default function Camera({ onDone, photoCount = 4, aspect }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);

  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const [facingMode, setFacingMode] = useState("user"); // "user" = front, "environment" = rear
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const [phase, setPhase] = useState("live"); // "live" | "capturing" | "review"
  const [count, setCount] = useState(null);
  const [currentShot, setCurrentShot] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [flash, setFlash] = useState(false);

  const [videoAspect, setVideoAspect] = useState(16 / 9); // shape of the camera picture
  const [stageAspect, setStageAspect] = useState(16 / 9); // shape of the visible window

  // Only mirror the front camera (the rear camera should look natural)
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

  // Keep track of the camera picture's shape (changes when the camera
  // starts, switches, or the phone rotates)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const update = () => {
      if (video.videoWidth && video.videoHeight) {
        setVideoAspect(video.videoWidth / video.videoHeight);
      }
    };

    video.addEventListener("loadedmetadata", update);
    video.addEventListener("resize", update);
    return () => {
      video.removeEventListener("loadedmetadata", update);
      video.removeEventListener("resize", update);
    };
  }, []);

  // Measure the visible camera window (changes with screen size and rotation)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) {
        setStageAspect(el.clientWidth / el.clientHeight);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  if (error) {
    return (
      <div className="notice error">
        <h2>The camera isn't available</h2>
        <p>
          Allow camera access with the lock icon in the address bar, close any
          other app that is using the camera, then reload this page.
        </p>
        <p className="detail">{error}</p>
      </div>
    );
  }

  return (
    <div className="booth">
      {/* Camera window: hidden during review, but kept mounted so the camera keeps running */}
      <div
        ref={stageRef}
        className="stage"
        style={{ display: phase === "review" ? "none" : "block" }}
      >
        <video
          ref={videoRef}
          className="stage-video"
          autoPlay
          playsInline
          muted
          style={{ transform: mirror ? "scaleX(-1)" : "none" }}
        />

        {/* Framing guide: shows what part of the picture ends up in the photo */}
        {aspect && (
          <div
            className="frame-guide"
            style={guideStyle(aspect, videoAspect, stageAspect)}
          />
        )}

        {phase === "capturing" && (
          <div className="badge">
            Photo {currentShot + 1} of {photoCount}
          </div>
        )}

        {/* The key restarts the pop animation on every number */}
        {count && (
          <div className="countdown">
            <span key={count}>{count}</span>
          </div>
        )}

        <div className="flash" style={{ opacity: flash ? 0.9 : 0 }} />
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />

      {phase === "capturing" && (
        <div className="dots" aria-hidden="true">
          {Array.from({ length: photoCount }, (_, i) => (
            <span
              key={i}
              className={
                "dot" + (i === currentShot ? " now" : photos[i] ? " done" : "")
              }
            />
          ))}
        </div>
      )}

      {phase === "live" && (
        <div className="controls">
          <p className="hint">
            You'll get {photoCount} photos, with a {COUNTDOWN_SECONDS}-second
            countdown before each.
          </p>
          <button
            className="primary btn-big"
            onClick={startSession}
            disabled={!ready}
          >
            {ready ? "Start photos" : "Starting camera..."}
          </button>
          {hasMultipleCameras && (
            <button className="quiet" onClick={switchCamera} disabled={!ready}>
              Switch camera
            </button>
          )}
        </div>
      )}

      {phase === "review" && (
        <div>
          <h2>Happy with your photos?</h2>
          <div className="review-grid">
            {photos.map((src, i) => (
              <figure key={i}>
                <img
                  src={src}
                  alt={`Photo ${i + 1}`}
                  style={
                    aspect
                      ? { aspectRatio: String(aspect), objectFit: "cover" }
                      : undefined
                  }
                />
                <button className="quiet" onClick={() => retakeOne(i)}>
                  Retake photo {i + 1}
                </button>
              </figure>
            ))}
          </div>
          <div className="controls">
            <button className="primary btn-big" onClick={() => onDone(photos)}>
              Looks good
            </button>
            <button className="quiet" onClick={startSession}>
              Retake all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
