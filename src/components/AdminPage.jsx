import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import EventsManager from "./EventsManager";
import TemplatesManager from "./TemplatesManager";

const TABS = [
  ["dashboard", "Dashboard"],
  ["events", "Events"],
  ["templates", "Templates"],
];

export default function AdminPage() {
  const [auth, setAuth] = useState(undefined); // undefined = still checking
  const [tab, setTab] = useState("dashboard");

  // Plain background on the admin pages
  useEffect(() => {
    document.body.classList.add("admin-mode");
    return () => document.body.classList.remove("admin-mode");
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (auth === undefined) return <p>Loading...</p>;
  if (!auth) return <AdminLogin />;

  return (
    <div className="admin">
      <header className="admin-head">
        <h1>Admin</h1>
        <div className="row">
          <nav className="tabs">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                className={"tab" + (tab === key ? " on" : "")}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>
          <button className="quiet" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>

      {tab === "dashboard" && <Dashboard />}
      {tab === "events" && <EventsManager />}
      {tab === "templates" && <TemplatesManager />}
    </div>
  );
}