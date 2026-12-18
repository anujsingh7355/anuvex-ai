import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Anuvex AI — Personal AI Assistant",
    short_name: "Anuvex AI",
    description:
      "Bilingual personal AI productivity assistant and companion by Anuvex Technologies.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#070b14",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
