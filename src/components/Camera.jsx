import { useEffect, useRef, useState } from "react";

export default function Camera() {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let stream;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError(err.name + ": " + err.message);
      }
    }

    startCamera();

    // Cleanup: turn the camera off when the component goes away
    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (error) return <p style={{ color: "red" }}>Camera error: {error}</p>;

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      style={{ width: "100%", maxWidth: 800, transform: "scaleX(-1)" }}
    />
  );
}