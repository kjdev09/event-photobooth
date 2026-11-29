import TemplatesManager from "./TemplatesManager";
import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import EventsManager from "./EventsManager";

export default function AdminPage() {
  const [auth, setAuth] = useState(undefined); // undefined = still checking
  const [tab, setTab] = useState("dashboard");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (auth === undefined) return <p>Loading...</p>;
  if (!auth) return <AdminLogin />;

  const tabStyle = (name) => ({
    fontSize: 18,
    padding: "8px 24px",
    margin: 4,
    fontWeight: tab === name ? "bold" : "normal",
    borderBottom: tab === name ? "3px solid #c2185b" : "3px solid transparent",
  });

  return (
    <div style={{ padding: 16, textAlign: "center" }}>
      <h1>Admin</h1>
      <div>
        <button
          style={tabStyle("dashboard")}
          onClick={() => setTab("dashboard")}
        >
          Dashboard
        </button>
        <button style={tabStyle("events")} onClick={() => setTab("events")}>
          Events
        </button>
        <button
          style={tabStyle("templates")}
          onClick={() => setTab("templates")}
        >
          Templates
        </button>
        <button
          style={{ fontSize: 18, padding: "8px 24px", margin: 4 }}
          onClick={() => supabase.auth.signOut()}
        >
          Sign out
        </button>
      </div>

      {tab === "dashboard" && <Dashboard />}
      {tab === "events" && <EventsManager />}
      {tab === "templates" && <TemplatesManager />}
    </div>
  );
}
