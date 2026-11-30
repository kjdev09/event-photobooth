import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { formatBytes } from "../utils/format";
import Gallery from "./Gallery";

const FREE_LIMIT_BYTES = 1024 ** 3; // Supabase free plan: 1 GB of file storage

function Stat({ label, tone, children }) {
  return (
    <div className={`stat ${tone}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{children}</div>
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
    <div>
      <label className="field inline">
        Event
        <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="all">All events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
              {ev.is_active ? " (active)" : ""}
            </option>
          ))}
        </select>
      </label>

      {stats?.error && <p className="msg error">{stats.error}</p>}

      <div className="stats">
        <Stat label="Sessions" tone="sky">
          {loading ? "..." : stats.total}
        </Stat>

        <Stat label="Storage used" tone="sun">
          {loading ? "..." : formatBytes(stats.bytes)}
          <div className="meter">
            <div
              className={"meter-fill" + (usedPercent > 80 ? " hot" : "")}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
          <div className="stat-sub">of 1 GB free plan ({usedPercent.toFixed(1)}%)</div>
        </Stat>

        <Stat label="Busiest hour" tone="mint">
          {loading || !peak
            ? "None yet"
            : new Date(peak.hour).toLocaleTimeString([], { hour: "numeric" })}
          {peak && <div className="stat-sub">{peak.sessions} sessions</div>}
        </Stat>
      </div>

      <section className="panel">
        <h2>Sessions per hour</h2>
        {hourly.length === 0 ? (
          <p className="empty">
            No sessions yet. Run a session on the booth and it will show up here.
          </p>
        ) : (
          <div className="chart">
            {hourly.map((h) => {
              const d = new Date(h.hour);
              return (
                <div className="bar-col" key={h.hour}>
                  <div className="bar-count">{h.sessions}</div>
                  <div
                    className="bar"
                    style={{ height: Math.max(6, (Number(h.sessions) / maxCount) * 100) }}
                  />
                  <div className="bar-time">
                    {d.toLocaleTimeString([], { hour: "numeric" })}
                  </div>
                  <div className="bar-date">
                    {d.toLocaleDateString([], { month: "short", day: "numeric" })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <Gallery
          key={eventId}
          eventId={eventId}
          onChanged={() => setReloadKey((k) => k + 1)}
        />
      </section>
    </div>
  );
}