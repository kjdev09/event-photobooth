import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import AdminLogin from "./AdminLogin";
import EventsManager from "./EventsManager";

export default function AdminPage() {
  const [auth, setAuth] = useState(undefined); // undefined = still checking
  const [count, setCount] = useState(null);

  // Keep track of whether someone is logged in
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Once logged in, load the number of sessions
  useEffect(() => {
    if (!auth) return;
    let cancelled = false;
    async function load() {
      const { count } = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true });
      if (!cancelled) setCount(count);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [auth]);

  if (auth === undefined) return <p>Loading...</p>;
  if (!auth) return <AdminLogin />;

  return (
    <div style={{ padding: 24, textAlign: "center" }}>
      <h1>Admin dashboard</h1>
      <p style={{ fontSize: 24 }}>
        Total sessions: <b>{count ?? "..."}</b>
      </p>
      <EventsManager />
      <button onClick={() => supabase.auth.signOut()}
        style={{ fontSize: 18, padding: "8px 20px" }}>
        Sign out
      </button>
    </div>
  );
}