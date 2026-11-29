import { useEffect, useMemo, useState } from "react";
import { supabase } from "../utils/supabase";
import TemplateEditor from "./TemplateEditor";
import TemplateThumb from "./TemplateThumb";

export default function TemplatesManager() {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState(null); // { key, templates, events, error }
  const [editing, setEditing] = useState(null); // null = list, { initial } = editor
  const [message, setMessage] = useState("");

  const loading = !result || result.key !== reloadKey;
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [t, e] = await Promise.all([
        supabase.from("templates").select("*").order("created_at", { ascending: false }),
        supabase
          .from("events")
          .select("id, name, is_active, template_id, footer_text, footer_subtext"),
      ]);
      if (cancelled) return;
      setResult({
        key: reloadKey,
        templates: t.data ?? [],
        events: e.data ?? [],
        error: t.error?.message || e.error?.message,
      });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const active = result?.events.find((e) => e.is_active);

  // Text shown in previews comes from the active event
  const vars = useMemo(
    () => ({
      title: active?.footer_text || "Anna & Ben",
      subtitle: active?.footer_subtext ?? "Our Wedding Day",
    }),
    [active]
  );

  async function assignToActive(template) {
    setMessage("");
    if (!active) return setMessage("There is no active event. Activate one in the Events tab.");
    const { error } = await supabase
      .from("events")
      .update({ template_id: template.id })
      .eq("id", active.id);
    if (error) return setMessage(error.message);
    reload();
  }

  async function duplicate(template) {
    setMessage("");
    const { error } = await supabase
      .from("templates")
      .insert({ name: `${template.name} (copy)`, spec: template.spec });
    if (error) return setMessage(error.message);
    reload();
  }

  async function remove(template) {
    const ok = window.confirm(
      `Delete "${template.name}"? Events using it will go back to the default strip.`
    );
    if (!ok) return;
    const { error } = await supabase.from("templates").delete().eq("id", template.id);
    if (error) return setMessage(error.message);
    reload();
  }

  if (editing) {
    return (
      <TemplateEditor
        initial={editing.initial}
        vars={vars}
        onDone={(saved) => {
          setEditing(null);
          if (saved) reload();
        }}
      />
    );
  }

  const small = { fontSize: 15, padding: "6px 14px", margin: 4 };

  return (
    <div style={{ maxWidth: 900, margin: "24px auto", textAlign: "left" }}>
      <h2>Templates</h2>
      <p style={{ color: "#666" }}>
        Active event: <b>{active?.name ?? "none"}</b>. Events without a template use the
        built-in classic strip.
      </p>

      <button
        onClick={() => setEditing({ initial: null })}
        style={{ fontSize: 18, padding: "8px 24px" }}
      >
        + New template
      </button>

      {(message || result?.error) && (
        <p style={{ color: "crimson" }}>{message || result.error}</p>
      )}

      {loading ? (
        <p>Loading templates...</p>
      ) : result.templates.length === 0 ? (
        <p>No templates yet. Create your first one.</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16 }}>
          {result.templates.map((t) => {
            const users = result.events.filter((e) => e.template_id === t.id);
            const inUse = users.some((e) => e.is_active);
            return (
              <div
                key={t.id}
                style={{
                  border: "1px solid #ccc",
                  borderRadius: 8,
                  padding: 12,
                  background: inUse ? "#eefbea" : "transparent",
                }}
              >
                <TemplateThumb spec={t.spec} vars={vars} />
                <div style={{ marginTop: 8 }}>
                  <b>{t.name}</b>
                  {inUse && <span> ✅ Active event</span>}
                </div>
                <div style={{ fontSize: 13, color: "#666" }}>
                  Used by: {users.length ? users.map((e) => e.name).join(", ") : "no event"}
                </div>
                <div style={{ marginTop: 6 }}>
                  <button style={small} onClick={() => setEditing({ initial: t })}>
                    Edit
                  </button>
                  <button style={small} onClick={() => duplicate(t)}>
                    Duplicate
                  </button>
                  {!inUse && (
                    <button style={small} onClick={() => assignToActive(t)}>
                      Use for active event
                    </button>
                  )}
                  <button style={small} onClick={() => remove(t)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}