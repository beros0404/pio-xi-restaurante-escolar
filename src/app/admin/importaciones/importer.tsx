"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { readSheet } from "read-excel-file/browser";
import type { RawRow, Result } from "@/modules/imports/validate";
import { importRows, preview } from "./actions";

const COLUMNS = ["codigo", "nombres", "apellidos", "grado", "activo"] as const;

async function parse(file: File): Promise<RawRow[]> {
  const [header = [], ...body] = await readSheet(file);
  const titles = header.map((h) => String(h ?? "").trim().toLowerCase());
  if (["nombres", "apellidos", "grado"].some((c) => !titles.includes(c))) throw new Error("columnas");
  return body
    .map((cells, i) => {
      const row = { line: i + 2 } as RawRow;
      for (const c of COLUMNS) row[c] = String(cells[titles.indexOf(c)] ?? "").trim();
      return row;
    })
    .filter((r) => COLUMNS.some((c) => r[c]));
}

export function Importer() {
  const router = useRouter();
  const [file, setFile] = useState<{ name: string; rows: RawRow[] }>();
  const [results, setResults] = useState<Result[]>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const count = (kind: Result["kind"]) => results?.filter((r) => r.kind === kind).length ?? 0;

  async function choose(input: HTMLInputElement) {
    const picked = input.files?.[0];
    input.value = "";
    if (!picked) return;
    setResults(undefined);
    setMessage("");
    setBusy(true);
    try {
      const rows = await parse(picked);
      setResults(await preview(rows));
      setFile({ name: picked.name, rows });
    } catch {
      setMessage("No se pudo leer. Usa la plantilla (.xlsx) sin cambiar los títulos.");
    }
    setBusy(false);
  }

  async function confirm() {
    if (!file) return;
    setBusy(true);
    try {
      const s = await importRows(file.rows, file.name);
      setMessage(`Nuevos: ${s.created}. Actualizados: ${s.updated}. Omitidos: ${s.skipped}. Con error: ${s.failed}.${s.logged ? "" : " No se guardó el historial."}`);
      setResults(undefined);
      router.refresh();
    } catch {
      setMessage("La importación se interrumpió. Revisa la lista de estudiantes antes de repetirla.");
    }
    setBusy(false);
  }

  return (
    <section className="my-4">
      <input type="file" accept=".xlsx" aria-label="Archivo Excel" disabled={busy} onChange={(e) => choose(e.currentTarget)} />
      {busy && <p>Procesando…</p>}
      <p role="status" className="font-semibold">{message}</p>
      {results && (
        <>
          <p className="my-2">Filas: {results.length}. Nuevos: {count("new")}. A actualizar: {count("update")}. Omitidos: {count("skip")}. Con error: {count("error")}.</p>
          <button disabled={busy || count("new") + count("update") === 0} onClick={confirm} className="rounded bg-blue-800 p-2 text-white disabled:opacity-50">Confirmar importación</button>
          <ul className="mt-3 max-h-96 overflow-auto text-sm">
            {results.map((r) => (
              <li key={r.line} className={r.kind === "error" ? "text-red-600" : ""}>
                Fila {r.line}: {r.name}. {"reason" in r ? r.reason : r.kind === "new" ? "Nuevo" : "Se actualiza"}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
