"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { gradeLabel } from "@/modules/students/grade";

type Found = { eventId: string; code: string; name: string; grade: string; active: boolean; photo?: string };
type Notice = { ok: boolean; text: string };

// randomUUID solo existe en HTTPS o localhost
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

function deviceId() {
  try {
    const saved = localStorage.getItem("pio-device") ?? uuid();
    localStorage.setItem("pio-device", saved);
    return saved;
  } catch {
    return uuid();
  }
}

function beep(ok: boolean) {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    tone.frequency.value = ok ? 880 : 220;
    tone.connect(audio.destination);
    tone.onended = () => void audio.close();
    tone.start();
    tone.stop(audio.currentTime + (ok ? 0.15 : 0.5));
  } catch {
    // Sin audio: queda el aviso visual
  }
}

export function Register() {
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Found>();
  const [notice, setNotice] = useState<Notice>();
  const [busy, setBusy] = useState(false);

  function show(ok: boolean, text: string) {
    setNotice({ ok, text });
    beep(ok);
  }

  function reset() {
    setFound(undefined);
    setCode("");
    input.current?.focus();
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setNotice(undefined);
    setFound(undefined);
    const db = createClient();
    const { data, error } = await db.from("students")
      .select("id, student_code, first_name, last_name, active, grades(name)")
      .eq("student_code", code.trim()).maybeSingle();
    if (error) show(false, "No se pudo consultar. Revisa la conexión.");
    else if (!data) show(false, "No existe un estudiante con ese código.");
    else {
      const signed = await db.storage.from("student-photos").createSignedUrl(data.id, 120);
      setFound({
        eventId: uuid(), code: data.student_code, name: `${data.first_name} ${data.last_name}`,
        grade: (data.grades as unknown as { name: string }).name, active: data.active, photo: signed.data?.signedUrl,
      });
    }
    setBusy(false);
  }

  async function register() {
    if (!found || busy) return;
    setBusy(true);
    const { data, error } = await createClient().rpc("register_attendance", {
      p_event_id: found.eventId, p_code: found.code, p_device_id: deviceId(),
    });
    setBusy(false);
    if (error) return show(false, "No se registró. Revisa la conexión y vuelve a intentar.");
    const at = data.at ? new Date(data.at).toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit" }) : "";
    const messages: Record<string, string> = {
      confirmed: `Ingreso registrado: ${found.name}`,
      rejected_duplicate: `${found.name} ya ingresó hoy a las ${at}`,
      rejected_inactive: `${found.name} está inactivo`,
      device_blocked: "Este equipo está bloqueado",
    };
    show(data.status === "confirmed", messages[data.status] ?? "No se registró.");
    reset();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="flex gap-2">
        <input ref={input} autoFocus value={code} inputMode="numeric" autoComplete="off" aria-label="Código del estudiante" placeholder="Código"
          onChange={(e) => { setCode(e.target.value); setFound(undefined); }} className="min-w-0 flex-1 text-2xl" />
        <button className="btn" disabled={busy}>Buscar</button>
      </form>
      {notice && (
        <p role="alert" className={`rounded-xl p-4 text-xl font-bold text-white ${notice.ok ? "bg-green-700" : "bg-red-700"}`}>{notice.text}</p>
      )}
      {found && (
        <div className="card">
          {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado temporal */}
          {found.photo ? <img src={found.photo} alt="Foto del estudiante" width={210} height={280} className="mx-auto rounded-lg" /> : <p>Sin foto</p>}
          <p className="mt-2 text-2xl font-bold">{found.name}</p>
          <p>{gradeLabel(found.grade)}{!found.active && ", INACTIVO"}</p>
          <button autoFocus onClick={register} disabled={busy} className="btn mt-3 w-full py-4 text-2xl disabled:opacity-50">Registrar</button>
          <button onClick={reset} className="mt-3 underline">Cancelar</button>
        </div>
      )}
    </div>
  );
}
