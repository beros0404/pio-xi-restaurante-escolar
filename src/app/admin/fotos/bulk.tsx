"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { unzipSync } from "fflate";
import { FilePicker } from "@/components/file-picker";
import { uploadPhoto } from "@/modules/students/photo";

type Student = { id: string; code: string; name: string; has: boolean };
type Item = { file: string; blob: Blob; student?: Student; problem?: string };
const IMAGE = /\.(jpe?g|png|webp)$/i;

async function expand(files: File[]) {
  const out: { name: string; blob: Blob }[] = [];
  for (const f of files) {
    if (!/\.zip$/i.test(f.name)) {
      out.push({ name: f.name, blob: f });
      continue;
    }
    if (f.size > 200e6) throw new Error("zip");
    const entries = unzipSync(new Uint8Array(await f.arrayBuffer()), {
      filter: (e) => !e.name.endsWith("/") && !/(^|\/)(\.|__MACOSX)/.test(e.name) && e.originalSize < 15e6,
    });
    for (const [path, data] of Object.entries(entries)) out.push({ name: path.split("/").pop()!, blob: new Blob([data as BlobPart]) });
  }
  return out;
}

export function BulkPhotos({ students }: { students: Student[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = items.filter((i) => i.student && !i.problem);

  async function choose(files: File[]) {
    setBusy(true);
    setItems([]);
    setMessage("Leyendo…");
    try {
      const byCode = new Map(students.map((s) => [s.code, s]));
      const seen = new Set<string>();
      setItems((await expand(files)).map(({ name, blob }) => {
        const code = name.replace(IMAGE, "").trim();
        const item: Item = { file: name, blob, student: byCode.get(code) };
        if (!IMAGE.test(name)) item.problem = "Formato no permitido (usa JPG, PNG o WebP)";
        else if (!item.student) item.problem = "Ningún estudiante activo tiene ese código";
        else if (seen.has(code)) item.problem = "Archivo repetido para este código";
        else if (blob.size > 15e6) item.problem = "La imagen pesa más de 15 MB";
        seen.add(code);
        return item;
      }));
      setMessage("");
    } catch {
      setMessage("No se pudo leer el ZIP (máximo 200 MB).");
    }
    setBusy(false);
  }

  async function uploadAll() {
    setBusy(true);
    const failed: string[] = [];
    for (const [n, item] of ready.entries()) {
      setMessage(`Subiendo ${n + 1} de ${ready.length}…`);
      try {
        await uploadPhoto(item.student!.id, item.blob);
      } catch {
        failed.push(item.file);
      }
    }
    setMessage(`Fotos guardadas: ${ready.length - failed.length}.${failed.length ? ` Fallaron: ${failed.join(", ")}` : ""}`);
    setItems([]);
    setBusy(false);
    router.refresh();
  }

  return (
    <section>
      <FilePicker label="Elegir fotos o ZIP" accept="image/*,.zip" multiple disabled={busy} onPick={choose} />
      <p role="status" className="font-semibold">{message}</p>
      {items.length > 0 && (
        <>
          <p className="my-2">Listas: {ready.length}. Con problema: {items.length - ready.length}. Reemplazan una foto: {ready.filter((i) => i.student!.has).length}.</p>
          <button className="btn disabled:opacity-50" disabled={busy || !ready.length} onClick={uploadAll}>Subir fotos</button>
          <ul className="card mt-3 max-h-96 overflow-auto text-sm">
            {items.map((i, n) => (
              <li key={n} className={i.problem ? "text-red-600" : ""}>{i.file}: {i.problem ?? i.student!.name}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
