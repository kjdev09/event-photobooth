import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { formatBytes } from "../utils/format";
import Gallery from "./Gallery";

const FREE_LIMIT_BYTES = 1024 ** 3; // Supabase free plan: 1 GB of file storage

function Card({ label, children }) {
  return (
    <div
      style={{
        flex: "1 1 180px",
        border: "1px solid #ccc",
        borderRadius: 8,
        padding: 14,
        margin: 6,
      }}
    >
      <div style={{ fontSize: 14, color: "#666" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: "bold" }}>{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState("all");
  const [reloadKey, setReloadKey] = useState(0);
  const [stats, setStats] = useState(null); // { key, total, bytes, hourly, error }

  const key = `${eventId}:${reloadKey}`;
  const loading = !stats || stats.key !== key;

  // Load the event list for the filter
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase
        .from("events")
        .select("id, name, is_active")
        .order("created_at", { ascending: false });
      if (!cancelled) setEvents(data ?? []);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load the totals and the hourly chart
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const p_event = eventId === "all" ? null : eventId;
      const [s, h] = await Promise.all([
        supabase.rpc("admin_stats", { p_event }),
        supabase.rpc("admin_hourly", { p_event }),
      ]);
      if (cancelled) return;
      setStats({
        key,
        total: Number(s.data?.[0]?.total_sessions ?? 0),
        bytes: Number(s.data?.[0]?.total_bytes ?? 0),
        hourly: h.data ?? [],
        error: s.error?.message || h.error?.message,
      });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [eventId, key]);

  const hourly = (stats?.hourly ?? []).slice(-24);
  const maxCount = Math.max(1, ...hourly.map((h) => Number(h.sessions)));
  const peak = hourly.reduce(
    (best, h) => (Number(h.sessions) > Number(best?.sessions ?? 0) ? h : best),
    null
  );
  const usedPercent = Math.min(100, ((stats?.bytes ?? 0) / FREE_LIMIT_BYTES) * 100);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16, textAlign: "left" }}>
      <label style={{ fontSize: 18 }}>
        Event:{" "}
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          style={{ fontSize: 18, padding: 6 }}
        >
          <option value="all">All events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
              {ev.is_active ? " (active)" : ""}
            </option>
          ))}
        </select>
      </label>

      {stats?.error && <p style={{ color: "crimson" }}>{stats.error}</p>}

      <div style={{ display: "flex", flexWrap: "wrap", margin: "12px -6px" }}>
        <Card label="Sessions">{loading ? "..." : stats.total}</Card>
        <Card label="Storage used">
          {loading ? "..." : formatBytes(stats.bytes)}
          <div style={{ background: "#eee", height: 8, borderRadius: 4, marginTop: 6 }}>
            <div
              style={{
                width: `${usedPercent}%`,
                height: 8,
                borderRadius: 4,
                background: usedPercent > 80 ? "crimson" : "#4caf50",
              }}
            />
          </div>
          <div style={{ fontSize: 12, fontWeight: "normal", color: "#666" }}>
            of 1 GB free plan ({usedPercent.toFixed(1)}%)
          </div>
        </Card>
        <Card label="Busiest hour">
          {loading || !peak
            ? "—"
            : new Date(peak.hour).toLocaleTimeString([], { hour: "numeric" })}
          {peak && (
            <div style={{ fontSize: 12, fontWeight: "normal", color: "#666" }}>
              {peak.sessions} sessions
            </div>
          )}
        </Card>
      </div>

      <h2>Sessions per hour</h2>
      {hourly.length === 0 ? (
        <p>No data yet.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, minHeight: 160 }}>
            {hourly.map((h) => {
              const d = new Date(h.hour);
              return (
                <div key={h.hour} style={{ flex: 1, minWidth: 36, textAlign: "center" }}>
                  <div style={{ fontSize: 12 }}>{h.sessions}</div>
                  <div
                    style={{
                      height: (Number(h.sessions) / maxCount) * 100,
                      background: "#c2185b",
                      borderRadius: "3px 3px 0 0",
                    }}
                  />
                  <div style={{ fontSize: 11 }}>
                    {d.toLocaleTimeString([], { hour: "numeric" })}
                  </div>
                  <div style={{ fontSize: 10, color: "#888" }}>
                    {d.toLocaleDateString([], { month: "short", day: "numeric" })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Gallery
        key={eventId}
        eventId={eventId}
        onChanged={() => setReloadKey((k) => k + 1)}
      />
    </div>
  );
}