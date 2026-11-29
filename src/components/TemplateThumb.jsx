import { useEffect, useState } from "react";
import { buildStrip } from "../utils/buildStrip";
import { samplePhotos } from "../utils/samplePhotos";

export default function TemplateThumb({ spec, vars, height = 220 }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    buildStrip(samplePhotos(), spec, vars)
      .then((u) => {
        if (!cancelled) setUrl(u);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [spec, vars]);

  if (!url) {
    return (
      <div style={{ height, width: (height * spec.width) / spec.height, background: "#eee" }} />
    );
  }
  return (
    <img
      src={url}
      alt=""
      style={{ height, display: "block", boxShadow: "0 2px 10px rgba(0,0,0,0.3)" }}
    />
  );
}