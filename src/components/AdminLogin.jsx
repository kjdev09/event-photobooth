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

  return (
    <div className="login">
      <div className="panel">
        <h1>Admin login</h1>

        <label className="field">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label className="field">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
          />
        </label>

        <button className="primary" onClick={login} disabled={busy || !email || !password}>
          {busy ? "Signing in..." : "Sign in"}
        </button>

        {error && <p className="msg error">{error}</p>}
      </div>
    </div>
  );
}