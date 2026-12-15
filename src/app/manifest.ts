import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MaxStats — Analista de fútbol con IA",
    short_name: "MaxStats",
    description:
      "Probabilidades de fútbol con modelo Dixon-Coles e IA. Analiza partidos, registra tus apuestas y sigue los resultados en vivo.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#050913",
    theme_color: "#050913",
    lang: "es",
    dir: "ltr",
    categories: ["sports", "utilities", "entertainment"],
    prefer_related_applications: false,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      {
        src: "/screenshots/narrow.png",
        sizes: "540x960",
        type: "image/png",
        form_factor: "narrow",
        label: "Análisis de partido con probabilidades 1X2 y xG",
      },
      {
        src: "/screenshots/wide.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
        label: "MaxStats en pantalla ancha",
      },
    ],
    shortcuts: [
      {
        name: "Analizar partido",
        short_name: "Ligas",
        url: "/ligas?source=shortcut",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Mis apuestas",
        short_name: "Apuestas",
        url: "/apuestas?source=shortcut",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
