import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

const emptyForm = { name: "", footer_text: "", footer_subtext: "", event_date: "" };

export default function EventsManager() {
  const [events, setEvents] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      // Count sessions for each event
      const entries = await Promise.all(
        data.map(async (ev) => {
          const { count } = await supabase
            .from("sessions")
            .select("*", { count: "exact", head: true })
            .eq("event_id", ev.id);
          return [ev.id, count ?? 0];
        })
      );
      if (cancelled) return;

      setEvents(data);
      setCounts(Object.fromEntries(entries));
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function createEvent() {
    setError("");
    const { error } = await supabase.from("events").insert({
      name: form.name.trim(),
      footer_text: form.footer_text.trim() || form.name.trim(),
      footer_subtext: form.footer_subtext.trim(),
      event_date: form.event_date || null,
      is_active: events.length === 0, // the first event becomes active automatically
    });
    if (error) return setError(error.message);
    setForm(emptyForm);
    reload();
  }

  async function makeActive(id) {
    setError("");
    const { error } = await supabase.rpc("set_active_event", { p_id: id });
    if (error) return setError(error.message);
    reload();
  }

  async function removeEvent(ev) {
    const ok = window.confirm(
      `Delete "${ev.name}"? Its photos stay saved, but they will no longer belong to an event.`
    );
    if (!ok) return;
    const { error } = await supabase.from("events").delete().eq("id", ev.id);
    if (error) return setError(error.message);
    reload();
  }

  const input = { fontSize: 16, padding: 8, margin: 4, width: 240, maxWidth: "90%" };
  const small = { fontSize: 15, padding: "6px 14px", marginLeft: 8 };

  return (
    <div style={{ maxWidth: 700, margin: "24px auto", textAlign: "left" }}>
      <h2>Events</h2>
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {loading ? (
        <p>Loading events...</p>
      ) : events.length === 0 ? (
        <p>No events yet. Create your first one below.</p>
      ) : (
        events.map((ev) => (
          <div
            key={ev.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: 8,
              padding: 12,
              margin: "10px 0",
              background: ev.is_active ? "#eefbea" : "transparent",
            }}
          >
            <b style={{ fontSize: 18 }}>{ev.name}</b>
            {ev.is_active && <span style={{ marginLeft: 8 }}>✅ Active</span>}
            <div style={{ fontSize: 14, color: "#666", margin: "4px 0" }}>
              {ev.event_date ?? "No date"} · {counts[ev.id] ?? 0} sessions
              <br />
              Strip text: "{ev.footer_text}" / "{ev.footer_subtext}"
            </div>
            {!ev.is_active && (
              <button onClick={() => makeActive(ev.id)} style={small}>
                Make active
              </button>
            )}
            <button onClick={() => removeEvent(ev)} style={{ ...small, marginLeft: ev.is_active ? 0 : 8 }}>
              Delete
            </button>
          </div>
        ))
      )}

      <h3>New event</h3>
      <input placeholder="Event name (e.g. Anna & Ben's Wedding)" value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })} style={input} />
      <input placeholder="Strip title (e.g. Anna & Ben)" value={form.footer_text}
        onChange={(e) => setForm({ ...form, footer_text: e.target.value })} style={input} />
      <input placeholder="Strip subtitle (e.g. 12.06.2027)" value={form.footer_subtext}
        onChange={(e) => setForm({ ...form, footer_subtext: e.target.value })} style={input} />
      <input type="date" value={form.event_date}
        onChange={(e) => setForm({ ...form, event_date: e.target.value })} style={input} />
      <br />
      <button onClick={createEvent} disabled={!form.name.trim()}
        style={{ fontSize: 18, padding: "8px 24px", margin: 4 }}>
        Create event
      </button>
    </div>
  );
}