import { useEffect, useState } from "react";
import Camera from "./components/Camera";
import StripPreview from "./components/StripPreview";
import GuestPage from "./components/GuestPage";
import AdminPage from "./components/AdminPage";
import BoothStatus from "./components/BoothStatus";
import { supabase } from "./utils/supabase";
import { DEFAULT_TEMPLATE } from "./utils/templates";

export default function App() {
  const [photos, setPhotos] = useState(null);
  const [event, setEvent] = useState(undefined); // undefined = loading, null = none

  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("s");
  const isAdmin = params.has("admin");
  const isBooth = !sessionId && !isAdmin;

  // Booth only: load the active event (and its template)
  useEffect(() => {
    if (!isBooth) return;
    let cancelled = false;
    async function load() {
      const { data } = await supabase.rpc("get_active_event");
      if (!cancelled) setEvent(data?.[0] ?? null);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isBooth]);

  if (sessionId) return <GuestPage id={sessionId} />;
  if (isAdmin) return <AdminPage />;

  if (event === undefined) return <p>Loading...</p>;

  const template = event?.template ?? DEFAULT_TEMPLATE;
  const firstSlot = template.slots[0];

  return (
    <div
      style={{
        textAlign: "center",
        userSelect: "none",
        WebkitUserSelect: "none",
        touchAction: "manipulation", // stops double-tap zoom on tablets
      }}
    >
      <h1 className="booth-title">{event?.name ?? "Photo Booth"}</h1>
      {!event && (
        <div className="notice error">
          <p>
            No active event is set, so sessions won't be linked to an event.
            Choose one in the admin page, under Events.
          </p>
        </div>
      )}
      {photos ? (
        <StripPreview
          photos={photos}
          event={event}
          onBack={() => setPhotos(null)}
        />
      ) : (
        <Camera
          onDone={setPhotos}
          photoCount={template.slots.length}
          aspect={firstSlot.w / firstSlot.h}
        />
      )}
      <BoothStatus />
    </div>
  );
}
