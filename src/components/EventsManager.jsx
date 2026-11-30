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

  return (
    <div>
      <section className="panel">
        <h2>Events</h2>
        {error && <p className="msg error">{error}</p>}

        {loading ? (
          <p>Loading events...</p>
        ) : events.length === 0 ? (
          <p className="empty">No events yet. Create your first one below.</p>
        ) : (
          events.map((ev) => (
            <div key={ev.id} className={"item" + (ev.is_active ? " active" : "")}>
              <h3>{ev.name}</h3>
              {ev.is_active && <span className="pill">Active</span>}
              <p className="meta">
                {ev.event_date ?? "No date"} · {counts[ev.id] ?? 0} sessions
                <br />
                Strip text: "{ev.footer_text}" and "{ev.footer_subtext}"
              </p>
              <div className="buttons">
                {!ev.is_active && (
                  <button onClick={() => makeActive(ev.id)}>Make active</button>
                )}
                <button className="quiet" onClick={() => removeEvent(ev)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="panel">
        <h2>New event</h2>
        <div className="form-grid">
          <label className="field">
            Event name
            <input
              placeholder="Kenneth & Vanessa's wedding"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="field">
            Strip title
            <input
              placeholder="Kenneth & Vanessa"
              value={form.footer_text}
              onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
            />
          </label>
          <label className="field">
            Strip subtitle
            <input
              placeholder="12.12.2026"
              value={form.footer_subtext}
              onChange={(e) => setForm({ ...form, footer_subtext: e.target.value })}
            />
          </label>
          <label className="field">
            Event date
            <input
              type="date"
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
            />
          </label>
        </div>
        <button className="primary" onClick={createEvent} disabled={!form.name.trim()}>
          Create event
        </button>
      </section>
    </div>
  );
}