"use client";
import { useState } from "react";

export function FilePicker({ label, accept, disabled, multiple, onPick }: {
  label: string; accept: string; disabled?: boolean; multiple?: boolean;
  onPick: ((files: File[]) => void) | ((file: File) => void);
}) {
  const [name, setName] = useState("");
  return (
    <div className="my-2 flex flex-wrap items-center gap-3">
      <label className={`btn cursor-pointer focus-within:outline-3 ${disabled ? "opacity-50" : ""}`}>
        {label}
        <input type="file" accept={accept} disabled={disabled} multiple={multiple} className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = ""; // permite volver a elegir el mismo archivo
            if (!files.length) return;
            setName(files.length > 1 ? `${files.length} archivos` : files[0].name);
            if (multiple) (onPick as (f: File[]) => void)(files);
            else (onPick as (f: File) => void)(files[0]);
          }} />
      </label>
      <span className="text-sm break-all">{name}</span>
    </div>
  );
}
