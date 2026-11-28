import { useState } from "react";
import Camera from "./components/Camera";
import StripPreview from "./components/StripPreview";
import GuestPage from "./components/GuestPage";
import AdminPage from "./components/AdminPage";

export default function App() {
  const [photos, setPhotos] = useState(null);

  // If the URL has ?s=<id>, show the guest page instead of the booth
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("s");
  if (sessionId) return <GuestPage id={sessionId} />;
  if (params.has("admin")) return <AdminPage />;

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
