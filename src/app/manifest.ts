import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PIO XI Restaurante escolar", short_name: "PIO XI", start_url: "/ingreso/registrar",
    display: "standalone", background_color: "#f4f7f8", theme_color: "#1f4f5b",
    icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
