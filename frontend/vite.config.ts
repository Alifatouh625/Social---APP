import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The backend runs on port 3000. Set API_URL to point somewhere else.
const target = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig({
    plugins: [react()],
    server: {
        port: Number(process.env.PORT) || 5173,
        proxy: {
            "/api": target,
            "/uploads": target
        }
    }
});
