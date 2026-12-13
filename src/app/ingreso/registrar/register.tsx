"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as store from "@/lib/offline/store";
import { gradeLabel } from "@/modules/students/grade";

type Found = { eventId: string; code: string; name: string; grade: string; active: boolean; photo?: string };
type Notice = { ok: boolean; text: string };

const norm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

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

export function Register({ userId }: { userId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Found>();
  const [notice, setNotice] = useState<Notice>();
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<store.Student[]>([]);
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState("Actualizando estudiantes…");
  const [pending, setPending] = useState<store.Pending[]>([]);

  const refresh = useCallback(async () => {
    setOnline(navigator.onLine);
    await store.sync(userId);
    setPending(await store.queue());
  }, [userId]);

  useEffect(() => {
    async function start() {
      await refresh();
      try {
        await store.download();
      } catch {
        // Se sigue con la copia guardada
      }
      const saved = await store.students();
      setList(saved);
      const total = saved.length;
      setReady(total ? `${total} estudiantes guardados en este equipo` : "Conéctate a Internet para descargar los estudiantes");
      if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      // Lo que se cargó antes de activarse el service worker
      const assets = performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(`${location.origin}/_next/`) && !n.includes("?_rsc"));
      const cache = await caches.open("pio-v1");
      await Promise.allSettled([location.pathname, "/escudo.png", ...assets].map((u) => cache.add(u)));
    }
    void start();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, [refresh]);

  function show(ok: boolean, text: string) {
    setNotice({ ok, text });
    beep(ok);
  }

  function reset() {
    setFound(undefined);
    setCode("");
    input.current?.focus();
  }

  // Coincide por comienzo del código o por partes del nombre, en cualquier orden y sin tildes
  const term = norm(code);
  const matches = !term || found ? [] : list.filter((x) =>
    x.code.startsWith(term) || term.split(/\s+/).every((word) => norm(x.name).includes(word)));

  async function choose(student: store.Student) {
    setNotice(undefined);
    const saved = await store.photo(student.id);
    setCode(student.code);
    setFound({ ...student, eventId: uuid(), photo: saved && URL.createObjectURL(saved.blob) });
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!term || busy) return;
    let pick = list.find((x) => x.code === term) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!pick && !matches.length && navigator.onLine) {
      setBusy(true);
      await store.download().catch(() => {});
      const fresh = await store.students();
      setList(fresh);
      setBusy(false);
      pick = fresh.find((x) => x.code === term);
    }
    if (pick) await choose(pick);
    else if (!matches.length) show(false, "No hay coincidencias en este equipo.");
  }

  async function register() {
    if (!found || busy) return;
    setBusy(true);
    const item = { eventId: found.eventId, code: found.code, name: found.name, at: new Date().toISOString(), userId, deviceId: deviceId() };
    const day = (d: string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
    try {
      if (!navigator.onLine) throw new Error("sin red");
      const data = await store.send(item, false);
      const at = data.at ? new Date(data.at).toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit" }) : "";
      const messages: Record<string, string> = {
        confirmed: `Ingreso registrado: ${found.name}`,
        rejected_duplicate: `${found.name} ya ingresó hoy a las ${at}`,
        rejected_inactive: `${found.name} está inactivo`,
        device_blocked: "Este equipo está bloqueado",
      };
      show(data.status === "confirmed", messages[data.status] ?? "No se registró.");
    } catch {
      if (!found.active) show(false, `${found.name} está inactivo`);
      else if ((await store.queue()).some((p) => p.code === found.code && day(p.at) === day(item.at))) show(false, `${found.name} ya está en la lista de hoy`);
      else {
        await store.enqueue(item);
        show(true, `Guardado sin conexión: ${found.name}`);
      }
    }
    await refresh();
    setBusy(false);
    reset();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <b>{online ? "Con conexión" : "Sin conexión"}</b>. Por enviar: {pending.filter((p) => !p.problem).length}. {ready}.
      </p>
      <form onSubmit={search} className="flex gap-2">
        <input ref={input} autoFocus value={code} autoComplete="off" aria-label="Código o nombre del estudiante" placeholder="Código o nombre"
          onChange={(e) => { setCode(e.target.value); setFound(undefined); }} className="min-w-0 flex-1 text-2xl" />
        <button className="btn" disabled={busy}>Buscar</button>
      </form>
      {matches.length > 0 && (
        <ul className="card divide-y text-left">
          {matches.slice(0, 8).map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => choose(m)} className="w-full py-3 text-left">
                <b>{m.name}</b>
                <span className="block text-sm">{m.code}, {gradeLabel(m.grade)}{!m.active && ", inactivo"}</span>
              </button>
            </li>
          ))}
          {matches.length > 8 && <li className="py-2 text-sm">Hay {matches.length - 8} más. Escribe algo más para afinar.</li>}
        </ul>
      )}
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
      {pending.filter((p) => p.problem).map((p) => (
        <div key={p.eventId} className="card text-left text-red-700">
          {p.name}: {({ rejected_duplicate: "ya tenía ingreso", rejected_inactive: "inactivo", needs_review: "revisar hora", device_blocked: "equipo bloqueado" } as Record<string, string>)[p.problem!] ?? "no se registró"}{" "}
          <button className="underline" onClick={() => store.dismiss(p.eventId).then(refresh)}>Entendido</button>
        </div>
      ))}
    </div>
  );
}
