import type { MetadataRoute } from "next";

// Its own installable app (separate from the haiLaTăticu hub app): own id and scope "/pokerbydorobantu", so on Android
// it gets its own icon and opens straight into the game, full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PokerByDorobantu",
    short_name: "Dorobanțu", // launcher label: "PokerByDorobantu" (16 chars) gets cut on Android home screens
    description: "Poker de seară, solo: mâini de poker, talismane românești, mese tot mai grele. Fără reclame, merge și fără internet.",
    id: "/pokerbydorobantu/",
    start_url: "/pokerbydorobantu",
    scope: "/pokerbydorobantu",
    display: "standalone",
    orientation: "any",
    lang: "ro",
    background_color: "#5a1a2a",
    theme_color: "#5a1a2a",
    icons: [
      { src: "/pokerbydorobantu/pwa-icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pokerbydorobantu/pwa-icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pokerbydorobantu/pwa-icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
