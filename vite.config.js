import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["favicon.png", "apple-touch-icon.png"],
            manifest: {
                name: "Sprinty",
                short_name: "Sprinty",
                description: "Practice smarter with focused learning sprints.",
                theme_color: "#147a50",
                background_color: "#f4f7f3",
                display: "standalone",
                orientation: "portrait",
                scope: "/",
                start_url: "/",
                icons: [
                    { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
                    { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
                    { src: "/pwa-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
                ]
            },
            workbox: {
                globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
                navigateFallback: "index.html"
            },
            devOptions: { enabled: true }
        })
    ]
});
