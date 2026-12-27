import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Duke Islam",
    short_name: "Duke Islam",
    description: "Duke Islam: Campus prayer times, halal dining, and Muslim Life events at Duke University.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6fa",
    theme_color: "#f4f6fa",
    shortcuts: [
      { name: "Prayer times", url: "/prayers" },
      { name: "Halal food", url: "/food" },
      { name: "Dining map", url: "/food/map" },
      { name: "Events", url: "/events" },
    ],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
