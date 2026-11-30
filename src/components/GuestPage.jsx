import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

const RETRY_MS = 5000; // check again every 5 seconds
const MAX_ATTEMPTS = 24; // about 2 minutes

export default function GuestPage({ id }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: "loading" });
  const [file, setFile] = useState(null); // the photo as a file, for the share sheet
  const [note, setNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timer;

    async function load() {
      const { data: rows, error } = await supabase.rpc("get_session", { p_id: id });
      if (cancelled) return;

      const data = rows?.[0];
      if (error || !data) {
        // The photos may still be uploading from the booth, so keep checking for a while
        setState({ status: "notfound", gaveUp: attempt >= MAX_ATTEMPTS });
        if (attempt < MAX_ATTEMPTS) {
          timer = setTimeout(() => setAttempt((a) => a + 1), RETRY_MS);
        }
        return;
      }

      const bucket = supabase.storage.from("photos");
      const view = bucket.getPublicUrl(data.strip_path).data.publicUrl;
      // The download option makes the browser save the file instead of opening it
      const download = bucket.getPublicUrl(data.strip_path, {
        download: "wedding-photo-strip.jpg",
      }).data.publicUrl;
      setState({ status: "ready", view, download });

      // Get the image ready for the share sheet. It must be ready before the tap,
      // because phones only allow sharing right after a tap.
      try {
        const blob = await (await fetch(view)).blob();
        if (!cancelled) {
          setFile(new File([blob], "wedding-photo-strip.jpg", { type: "image/jpeg" }));
        }
      } catch (err) {
        console.warn("Share is not available:", err);
      }
    }

    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, attempt]);

  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  async function share() {
    try {
      await navigator.share({ files: [file], title: "Our wedding photo strip" });
    } catch (err) {
      // Closing the share sheet is not an error
      if (err.name !== "AbortError") {
        setNote("Press and hold the photo to save it to your gallery.");
      }
    }
  }

  if (state.status === "loading") {
    return (
      <div className="guest">
        <div className="notice">
          <h2>Getting your photos...</h2>
        </div>
      </div>
    );
  }

  if (state.status === "notfound") {
    return (
      <div className="guest">
        <div className="notice">
          <h2>Your photos aren't ready yet</h2>
          {state.gaveUp ? (
            <p>
              We couldn't find them. Check that the link is complete, or ask the couple for
              help.
            </p>
          ) : (
            <p>They may still be uploading. This page checks again by itself.</p>
          )}
          <button className="primary" onClick={() => window.location.reload()}>
            Check again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="guest">
      <h1>Your photos are ready</h1>
      <p className="lede">Thank you for celebrating with us.</p>

      <div className="print-slot" />
      <div className="strip-window">
        <img className="strip-img" src={state.view} alt="Your photo strip" />
      </div>

      <div className="guest-actions">
        {canShare && (
          <button className="primary btn-big" onClick={share}>
            Save to photos
          </button>
        )}
        <button
          className={canShare ? "quiet" : "primary btn-big"}
          onClick={() => {
            window.location.href = state.download;
          }}
        >
          Download
        </button>
      </div>

      <p className="guest-note">
        {note || "Tip: press and hold the photo to save it to your gallery."}
      </p>
    </div>
  );
}