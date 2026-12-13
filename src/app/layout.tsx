import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PIO XI | Restaurante escolar",
  description: "Registro de ingresos al restaurante escolar",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}
