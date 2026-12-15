import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Dev only: forward /api/v1/* to the FastAPI backend on port 8000, so the
    // frontend can call relative URLs locally with no CORS setup. In
    // production set VITE_API_URL to the deployed backend's /api/v1 URL.
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
});
