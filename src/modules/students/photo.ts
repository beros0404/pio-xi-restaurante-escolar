import { createClient } from "@/lib/supabase/client";

// Recorta a 3:4 y reduce a 300x400 antes de subir
async function shrink(file: Blob) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const canvas = document.createElement("canvas");
  canvas.width = 300;
  canvas.height = 400;
  const scale = Math.max(300 / img.width, 400 / img.height);
  const w = img.width * scale, h = img.height * scale;
  canvas.getContext("2d")!.drawImage(img, (300 - w) / 2, (400 - h) / 2, w, h);
  img.close();
  const to = (type: string) => new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no()), type, 0.8));
  const webp = await to("image/webp");
  return webp.type === "image/webp" ? webp : to("image/jpeg");
}

export async function uploadPhoto(studentId: string, file: Blob) {
  const blob = await shrink(file);
  const db = createClient();
  const saved = await db.storage.from("student-photos").upload(studentId, blob, { upsert: true, contentType: blob.type });
  if (saved.error) throw saved.error;
  const row = await db.from("student_photos").upsert({ student_id: studentId, storage_path: studentId, updated_at: new Date().toISOString() });
  if (row.error) throw row.error;
}
