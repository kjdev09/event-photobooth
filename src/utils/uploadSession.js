import { supabase } from "./supabase";

export async function uploadSession(stripDataUrl, eventId = null) {
  const id = crypto.randomUUID();

  // Convert the data URL into a file-like blob
  const blob = await (await fetch(stripDataUrl)).blob();

  // 1. Upload the image
  const path = `${id}/strip.jpg`;
  const { error: uploadError } = await supabase.storage
    .from("photos")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (uploadError) throw uploadError;

  // 2. Record the session
  const { error: dbError } = await supabase
  .from("sessions")
  .insert({ id, strip_path: path, event_id: eventId, size_bytes: blob.size });
  if (dbError) throw dbError;

  // 3. Build the links
  const { data } = supabase.storage.from("photos").getPublicUrl(path);

  return {
    id,
    imageUrl: data.publicUrl, // direct link to the image
    link: `${window.location.origin}/?s=${id}`, // the guest page link
  };
}