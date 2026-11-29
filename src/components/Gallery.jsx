import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { formatBytes } from "../utils/format";
import PrintPanel from "./PrintPanel";

const PAGE_SIZE = 24;

const photoUrl = (path, options) =>
  supabase.storage.from("photos").getPublicUrl(path, options).data.publicUrl;

export default function Gallery({ eventId, onChanged }) {
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null); // { key, rows, total, error }
  const [selected, setSelected] = useState(null);
  const [showPrint, setShowPrint] = useState(false);
  const [message, setMessage] = useState("");

  const key = `${page}:${reloadKey}`;
  const loading = !result || result.key !== key;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const from = page * PAGE_SIZE;
      let query = supabase
        .from("sessions")
        .select("id, created_at, strip_path, size_bytes", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (eventId !== "all") query = query.eq("event_id", eventId);

      const { data, count, error } = await query;
      if (cancelled) return;
      setResult({ key, rows: data ?? [], total: count ?? 0, error: error?.message });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [eventId, page, key]);

  async function copyLink(row) {
    await navigator.clipboard.writeText(`${window.location.origin}/?s=${row.id}`);
    setMessage("Guest link copied.");
  }

  async function remove(row) {
    const ok = window.confirm(
      "Delete this session permanently? The guest's QR link will stop working."
    );
    if (!ok) return;

    const { data, error } = await supabase.storage.from("photos").remove([row.strip_path]);
    // Storage returns an empty list (not an error) when a policy blocks the delete
    if (error || !data?.length) {
      setMessage("Could not delete the photo file. Check the storage delete policy.");
      return;
    }
    const { error: dbError } = await supabase.from("sessions").delete().eq("id", row.id);
    if (dbError) {
      setMessage(dbError.message);
      return;
    }

    setSelected(null);
    setMessage("");
    if (result.rows.length === 1 && page > 0) setPage(page - 1);
    else setReloadKey((k) => k + 1);
    onChanged();
  }

  const button = { fontSize: 16, padding: "8px 18px", margin: 4 };

  // Reprint screen
  if (selected && showPrint) {
    return <PrintPanel strip={photoUrl(selected.strip_path)} onClose={() => setShowPrint(false)} />;
  }

  // Detail screen
  if (selected) {
    return (
      <div style={{ textAlign: "center" }}>
        <img
          src={photoUrl(selected.strip_path)}
          alt="Photo strip"
          style={{ maxHeight: "60vh", maxWidth: "100%", boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}
        />
        <p style={{ color: "#666" }}>
          {new Date(selected.created_at).toLocaleString()} · {formatBytes(selected.size_bytes)}
        </p>
        {message && <p style={{ color: "crimson" }}>{message}</p>}
        <div>
          <a href={photoUrl(selected.strip_path, { download: "photo-strip.jpg" })}>
            <button style={button}>Download</button>
          </a>
          <button style={button} onClick={() => setShowPrint(true)}>Reprint</button>
          <button style={button} onClick={() => copyLink(selected)}>Copy guest link</button>
          <button style={button} onClick={() => remove(selected)}>Delete</button>
          <button style={button} onClick={() => { setSelected(null); setMessage(""); }}>Back</button>
        </div>
      </div>
    );
  }

  // Grid screen
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE));

  return (
    <div>
      <h2>Gallery</h2>
      {result?.error && <p style={{ color: "crimson" }}>{result.error}</p>}
      {loading ? (
        <p>Loading photos...</p>
      ) : result.rows.length === 0 ? (
        <p>No sessions yet.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
            gap: 10,
          }}
        >
          {result.rows.map((row) => (
            <img
              key={row.id}
              src={photoUrl(row.strip_path)}
              alt="Session"
              loading="lazy"
              onClick={() => setSelected(row)}
              style={{
                width: "100%",
                aspectRatio: "1 / 3",
                objectFit: "cover",
                cursor: "pointer",
                borderRadius: 4,
                boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
              }}
            />
          ))}
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <button style={button} disabled={page === 0} onClick={() => setPage(page - 1)}>
          ← Newer
        </button>
        <span>Page {page + 1} of {totalPages}</span>
        <button style={button} disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
          Older →
        </button>
      </div>
    </div>
  );
}