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
      title: active?.footer_text || "Kenneth & Vanessa",
      subtitle: active?.footer_subtext ?? "12.12.2026",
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

  return (
    <section className="panel">
      <h2>Templates</h2>
      <p className="empty">
        Active event: <b>{active?.name ?? "none"}</b>. Events without a template use the
        built-in classic strip.
      </p>

      <button className="primary" onClick={() => setEditing({ initial: null })}>
        New template
      </button>

      {(message || result?.error) && <p className="msg error">{message || result.error}</p>}

      {loading ? (
        <p>Loading templates...</p>
      ) : result.templates.length === 0 ? (
        <p className="empty">No templates yet. Create your first one.</p>
      ) : (
        <div className="template-grid">
          {result.templates.map((t) => {
            const users = result.events.filter((e) => e.template_id === t.id);
            const inUse = users.some((e) => e.is_active);
            return (
              <div key={t.id} className={"item" + (inUse ? " active" : "")}>
                <TemplateThumb spec={t.spec} vars={vars} />
                <p className="meta" style={{ marginBottom: 6 }}>
                  <b style={{ color: "var(--ink)" }}>{t.name}</b>
                  {inUse && <span className="pill">Active event</span>}
                  <br />
                  Used by: {users.length ? users.map((e) => e.name).join(", ") : "no event"}
                </p>
                <div className="buttons">
                  <button onClick={() => setEditing({ initial: t })}>Edit</button>
                  <button className="quiet" onClick={() => duplicate(t)}>
                    Duplicate
                  </button>
                  {!inUse && (
                    <button className="quiet" onClick={() => assignToActive(t)}>
                      Use for active event
                    </button>
                  )}
                  <button className="quiet" onClick={() => remove(t)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}