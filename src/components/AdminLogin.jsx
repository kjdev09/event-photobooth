import { useState } from "react";
import { supabase } from "../utils/supabase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setBusy(false);
  }

  const input = { fontSize: 18, padding: 10, width: 280, maxWidth: "90%", margin: 6 };

  return (
    <div style={{ textAlign: "center", padding: 24 }}>
      <h1>Admin login</h1>
      <input type="email" placeholder="Email" value={email}
        onChange={(e) => setEmail(e.target.value)} style={input} />
      <br />
      <input type="password" placeholder="Password" value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && login()} style={input} />
      <br />
      <button onClick={login} disabled={busy || !email || !password}
        style={{ fontSize: 20, padding: "10px 28px", marginTop: 10 }}>
        {busy ? "Signing in..." : "Sign in"}
      </button>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </div>
  );
}