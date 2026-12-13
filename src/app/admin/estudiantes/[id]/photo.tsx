"use client";
import { useState } from "react";
import { FilePicker } from "@/components/file-picker";
import { useRouter } from "next/navigation";
import { uploadPhoto } from "@/modules/students/photo";

export function PhotoUpload({ studentId, url }: { studentId: string; url?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("");

  async function upload(file: File) {
    setStatus("Subiendo…");
    try {
      await uploadPhoto(studentId, file);
      setStatus("Foto guardada.");
      router.refresh();
    } catch {
      setStatus("No se pudo subir la foto. Prueba con una imagen JPG o PNG.");
    }
  }

  return (
    <section className="mt-6">
      <h2 className="font-bold">Fotografía</h2>
      {/* eslint-disable-next-line @next/next/no-img-element -- enlace firmado temporal */}
      {url ? <img src={url} alt="Foto del estudiante" width={150} height={200} className="my-2 rounded" /> : <p>Sin foto.</p>}
      <FilePicker label={url ? "Cambiar foto" : "Subir foto"} accept="image/*" disabled={status === "Subiendo…"} onPick={upload} />
      <p role="status">{status}</p>
    </section>
  );
}
