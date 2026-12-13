"use client";
import { useState } from "react";

export function FilePicker({ label, accept, disabled, onPick }: {
  label: string; accept: string; disabled?: boolean; onPick: (file: File) => void;
}) {
  const [name, setName] = useState("");
  return (
    <div className="my-2 flex flex-wrap items-center gap-3">
      <label className={`btn cursor-pointer focus-within:outline-3 ${disabled ? "opacity-50" : ""}`}>
        {label}
        <input type="file" accept={accept} disabled={disabled} className="sr-only"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = ""; // permite volver a elegir el mismo archivo
            if (!file) return;
            setName(file.name);
            onPick(file);
          }} />
      </label>
      <span className="text-sm break-all">{name}</span>
    </div>
  );
}
