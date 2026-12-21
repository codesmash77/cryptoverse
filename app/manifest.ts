import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CryptoVerse",
    short_name: "CryptoVerse",
    description: "An installable digital-asset research terminal.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#101017",
    theme_color: "#101017",
    icons: [
      { src: "/icons/cryptoverse-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/cryptoverse-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/cryptoverse-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
