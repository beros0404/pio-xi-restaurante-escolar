import { del, delMany, get, keys, set, update } from "idb-keyval";
import { createClient } from "@/lib/supabase/client";

export type Student = { id: string; code: string; name: string; grade: string; active: boolean };
export type Pending = { eventId: string; code: string; name: string; at: string; userId: string; deviceId: string; problem?: string };

export const students = async () => (await get<Student[]>("students")) ?? [];
export const photo = (id: string) => get<{ version: string; blob: Blob }>(`photo:${id}`);
export const queue = async () => (await get<Pending[]>("queue")) ?? [];
export const enqueue = (item: Pending) => update<Pending[]>("queue", (q = []) => [...q, item]);
const patch = (id: string, problem?: string) =>
  update<Pending[]>("queue", (q = []) =>
    q.flatMap((p) => (p.eventId !== id ? [p] : problem ? [{ ...p, problem }] : [])));
export const dismiss = (id: string) => patch(id);

// Guarda en el equipo solo lo necesario para registrar sin conexión
export async function download() {
  const db = createClient();
  const list: Student[] = [];
  const photos: { id: string; version: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("students")
      .select("id, student_code, first_name, last_name, active, grades(name), student_photos(updated_at)")
      .order("id").range(from, from + 999);
    if (error) throw error;
    for (const s of data) {
      list.push({ id: s.id, code: s.student_code, name: `${s.first_name} ${s.last_name}`, active: s.active, grade: (s.grades as unknown as { name: string }).name });
      const p = [s.student_photos].flat()[0] as { updated_at: string } | null;
      if (p && s.active) photos.push({ id: s.id, version: p.updated_at });
    }
    if (data.length < 1000) break;
  }
  await set("students", list);
  const wanted = new Set(photos.map((p) => `photo:${p.id}`));
  await delMany((await keys()).filter((k) => String(k).startsWith("photo:") && !wanted.has(String(k))));
  for (const p of photos) {
    if ((await photo(p.id))?.version === p.version) continue;
    const { data } = await db.storage.from("student-photos").download(p.id);
    if (data) await set(`photo:${p.id}`, { version: p.version, blob: data });
  }
}

export async function send(p: Pending, offline: boolean) {
  const { data, error } = await createClient()
    .rpc("register_attendance", { p_event_id: p.eventId, p_code: p.code, p_device_id: p.deviceId, p_captured_at: offline ? p.at : null })
    .abortSignal(AbortSignal.timeout(5000));
  if (error) throw error;
  return data as { status: string; at?: string };
}

let syncing = false;
export async function sync(userId: string) {
  if (syncing || !navigator.onLine) return;
  syncing = true;
  try {
    for (const p of await queue()) {
      if (p.problem || p.userId !== userId) continue;
      const { status } = await send(p, true);
      await patch(p.eventId, status === "confirmed" ? undefined : status);
    }
  } catch {
    // Sin red: se reintenta después
  } finally {
    syncing = false;
  }
}

export async function wipe() {
  await del("students");
  await delMany((await keys()).filter((k) => String(k).startsWith("photo:")));
  await caches?.delete("pio-v1");
}
