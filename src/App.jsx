import { useState } from "react";
import Camera from "./components/Camera";
import StripPreview from "./components/StripPreview";

export default function App() {
  const [photos, setPhotos] = useState(null); // null = still at the booth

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