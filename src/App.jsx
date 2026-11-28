import { useState } from "react";
import Camera from "./components/Camera";
import StripPreview from "./components/StripPreview";
import GuestPage from "./components/GuestPage";

export default function App() {
  const [photos, setPhotos] = useState(null);

  // If the URL has ?s=<id>, show the guest page instead of the booth
  const sessionId = new URLSearchParams(window.location.search).get("s");
  if (sessionId) return <GuestPage id={sessionId} />;

  return (
    <div style={{ textAlign: "center" }}>
      <h1>Photo Booth</h1>
      {photos ? (
        <StripPreview photos={photos} onBack={() => setPhotos(null)} />
      ) : (
        <Camera onDone={setPhotos} />
      )}
    </div>
  );
}