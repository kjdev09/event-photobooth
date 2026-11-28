import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export default function GuestPage({ id }) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data: rows, error } = await supabase.rpc("get_session", {
        p_id: id,
      });
      const data = rows?.[0];

      if (cancelled) return;
      if (error || !data) {
        setState({ status: "notfound" });
        return;
      }

      const bucket = supabase.storage.from("photos");
      const view = bucket.getPublicUrl(data.strip_path).data.publicUrl;
      // The download option makes the browser save the file instead of opening it
      const download = bucket.getPublicUrl(data.strip_path, {
        download: "wedding-photo-strip.jpg",
      }).data.publicUrl;

      setState({ status: "ready", view, download });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") return <p>Loading your photos...</p>;
  if (state.status === "notfound")
    return <p>Sorry, we couldn't find this photo session.</p>;

  return (
    <div style={{ textAlign: "center", padding: 16 }}>
      <h1>Thank you for celebrating with us! 💕</h1>
      <img
        src={state.view}
        alt="Your photo strip"
        style={{
          maxWidth: "100%",
          maxHeight: "70vh",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}
      />
      <div style={{ marginTop: 20 }}>
        <a href={state.download}>
          <button style={{ fontSize: 22, padding: "12px 28px" }}>
            Download
          </button>
        </a>
      </div>
    </div>
  );
}
