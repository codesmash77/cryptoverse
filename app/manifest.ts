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
      { src: "/icons/identity/cryptoverse-192-cf1d4303bf59540b.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/identity/cryptoverse-512-c2403d332e485712.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/identity/cryptoverse-maskable-512-d783601fb58354d7.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
