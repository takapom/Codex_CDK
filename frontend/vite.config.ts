import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
    root: path.resolve(__dirname),
    plugins: [react()],
    resolve: {
        alias: {
            "@generated": path.resolve(__dirname, "../out/frontend"),
        },
    },
    server: {
        port: 5173,
        strictPort: true,
        open: true,
        fs: {
            allow: [
                path.resolve(__dirname),
                path.resolve(__dirname, ".."),
                path.resolve(__dirname, "../out"),
            ],
        },
    },
});
