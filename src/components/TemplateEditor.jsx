import CanvasEditor from "./CanvasEditor";
import { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { buildStrip } from "../utils/buildStrip";
import { samplePhotos } from "../utils/samplePhotos";
import { uploadAsset } from "../utils/uploadAsset";
import {
  createTemplate,
  changeLayout,
  LAYOUTS,
  THEMES,
  FONTS,
} from "../utils/templates";

const TOKEN_HELP =
  "Tip: {title} and {subtitle} are replaced by the event's strip text.";

function Section({ title, children }) {
  return (
    <div style={{ borderTop: "1px solid #ddd", padding: "10px 0" }}>
      <b>{title}</b>
      <div style={{ marginTop: 6 }}>{children}</div>
    </div>
  );
}

export default function TemplateEditor({ initial, vars, onDone }) {
  const [name, setName] = useState(initial?.name ?? "New template");
  const [spec, setSpec] = useState(() => initial?.spec ?? createTemplate());
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [view, setView] = useState("preview"); // "preview" | "canvas"

  // Redraw the preview whenever the design changes
  useEffect(() => {
    let cancelled = false;
    buildStrip(samplePhotos(), spec, vars)
      .then((url) => {
        if (!cancelled) setPreview(url);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [spec, vars]);

  const setBackground = (patch) =>
    setSpec((s) => ({ ...s, background: { ...s.background, ...patch } }));
  const setBorder = (patch) =>
    setSpec((s) => ({ ...s, border: { ...s.border, ...patch } }));
  const setLogo = (patch) =>
    setSpec((s) => ({ ...s, logo: { ...s.logo, ...patch } }));
  const setText = (i, patch) =>
    setSpec((s) => ({
      ...s,
      texts: s.texts.map((t, j) => (j === i ? { ...t, ...patch } : t)),
    }));
  const setAllTexts = (patch) =>
    setSpec((s) => ({ ...s, texts: s.texts.map((t) => ({ ...t, ...patch })) }));

  function applyTheme(theme) {
    setSpec((s) => ({
      ...s,
      background: { ...s.background, color: theme.background },
      border: { ...s.border, color: theme.border },
      texts: s.texts.map((t) => ({ ...t, color: theme.text })),
    }));
  }

  async function pickImage(file, apply) {
    if (!file) return;
    setMessage("");
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setMessage("Please choose an image file under 5 MB.");
      return;
    }
    setBusy(true);
    try {
      apply(await uploadAsset(file));
    } catch (err) {
      setMessage("Upload failed: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setMessage("");
    const row = { name: name.trim() || "Untitled", spec };
    const { error } = initial?.id
      ? await supabase.from("templates").update(row).eq("id", initial.id)
      : await supabase.from("templates").insert(row);
    setBusy(false);
    if (error) setMessage(error.message);
    else onDone(true);
  }

  const input = {
    fontSize: 16,
    padding: 6,
    margin: "4px 0",
    width: "100%",
    boxSizing: "border-box",
  };
  const small = { fontSize: 15, padding: "6px 14px", margin: 4 };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 24,
        maxWidth: 900,
        margin: "0 auto",
        padding: 16,
        textAlign: "left",
      }}
    >
      {/* Controls */}
      <div style={{ flex: "1 1 320px" }}>
        <h2>{initial ? "Edit template" : "New template"}</h2>

        <label>
          Template name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={input}
          />
        </label>

        <Section title="Layout">
          <select
            value={spec.layoutId}
            onChange={(e) => setSpec((s) => changeLayout(s, e.target.value))}
            style={input}
          >
            {LAYOUTS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </Section>

        <Section title="Theme">
          {THEMES.map((t) => (
            <button
              key={t.name}
              onClick={() => applyTheme(t)}
              style={{
                ...small,
                background: t.background,
                color: t.text,
                border: `2px solid ${t.border}`,
              }}
            >
              {t.name}
            </button>
          ))}
        </Section>

        <Section title="Background">
          Color:{" "}
          <input
            type="color"
            value={spec.background.color}
            onChange={(e) => setBackground({ color: e.target.value })}
          />
          <div style={{ marginTop: 6 }}>
            Image (optional):{" "}
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(e) => {
                pickImage(e.target.files[0], (url) =>
                  setBackground({ image: url }),
                );
                e.target.value = "";
              }}
            />
            {spec.background.image && (
              <button
                style={small}
                onClick={() => setBackground({ image: null })}
              >
                Remove image
              </button>
            )}
          </div>
        </Section>

        <Section title="Border">
          Width: {spec.border.width}px{" "}
          <input
            type="range"
            min="0"
            max="24"
            value={spec.border.width}
            onChange={(e) => setBorder({ width: Number(e.target.value) })}
          />{" "}
          <input
            type="color"
            value={spec.border.color}
            onChange={(e) => setBorder({ color: e.target.value })}
          />
        </Section>

        <Section title="Text">
          {spec.texts.map((t, i) => (
            <input
              key={t.id}
              value={t.text}
              onChange={(e) => setText(i, { text: e.target.value })}
              style={input}
            />
          ))}
          <p style={{ fontSize: 13, color: "#666", margin: "4px 0" }}>
            {TOKEN_HELP}
          </p>
          <select
            value={spec.texts[0]?.font}
            onChange={(e) => setAllTexts({ font: e.target.value })}
            style={input}
          >
            {FONTS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          Text color:{" "}
          <input
            type="color"
            value={spec.texts[0]?.color ?? "#333333"}
            onChange={(e) => setAllTexts({ color: e.target.value })}
          />
        </Section>

        <Section title="Logo (optional)">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              pickImage(e.target.files[0], (url) => setLogo({ url }));
              e.target.value = "";
            }}
          />
          {spec.logo.url && (
            <button style={small} onClick={() => setLogo({ url: null })}>
              Remove logo
            </button>
          )}
        </Section>

        {message && <p style={{ color: "crimson" }}>{message}</p>}
        {busy && <p>Working...</p>}

        <div style={{ marginTop: 12 }}>
          <button
            onClick={save}
            disabled={busy}
            style={{ fontSize: 18, padding: "10px 28px", margin: 4 }}
          >
            Save template
          </button>
          <button
            onClick={() => onDone(false)}
            style={{ fontSize: 18, padding: "10px 28px", margin: 4 }}
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Right side: preview or drag-and-drop canvas */}
      <div style={{ flex: "1 1 260px", textAlign: "center" }}>
        <div style={{ marginBottom: 8 }}>
          <button
            onClick={() => setView("preview")}
            style={{
              fontSize: 16,
              padding: "6px 18px",
              fontWeight: view === "preview" ? "bold" : "normal",
              borderBottom:
                view === "preview"
                  ? "3px solid #c2185b"
                  : "3px solid transparent",
            }}
          >
            Preview
          </button>
          <button
            onClick={() => setView("canvas")}
            style={{
              fontSize: 16,
              padding: "6px 18px",
              fontWeight: view === "canvas" ? "bold" : "normal",
              borderBottom:
                view === "canvas"
                  ? "3px solid #c2185b"
                  : "3px solid transparent",
            }}
          >
            Move &amp; resize
          </button>
        </div>

        {view === "canvas" ? (
          <CanvasEditor spec={spec} onChange={setSpec} vars={vars} />
        ) : preview ? (
          <img
            src={preview}
            alt="Template preview"
            style={{
              maxHeight: "75vh",
              maxWidth: "100%",
              boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
            }}
          />
        ) : (
          <p>Drawing...</p>
        )}
      </div>
    </div>
  );
}
