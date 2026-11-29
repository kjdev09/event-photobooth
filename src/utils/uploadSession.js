import { supabase } from "./supabase";

// Make the ID and guest link up front, so the QR code can show immediately
export function newSession() {
  const id = crypto.randomUUID();
  return { id, link: `${window.location.origin}/?s=${id}` };
}

const isDuplicate = (err) =>
  String(err.statusCode) === "409" || /already exists/i.test(err.message ?? "");

// Upload one saved session. Safe to run again after a partial failure.
export async function uploadItem({ id, dataUrl, eventId }) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${id}/strip.jpg`;

  const { error: uploadError } = await supabase.storage
    .from("photos")
    .upload(path, blob, { contentType: "image/jpeg" });
  // "Already exists" means an earlier attempt got this far, which is fine
  if (uploadError && !isDuplicate(uploadError)) throw uploadError;

  const { error: dbError } = await supabase
    .from("sessions")
    .insert({ id, strip_path: path, event_id: eventId, size_bytes: blob.size });
  // 23505 = this session row already exists, which is also fine
  if (dbError && dbError.code !== "23505") throw dbError;
}