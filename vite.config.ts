import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { localBackend } from "./scripts/vite-backend";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["PORT", "HOST"]);
  const port = process.env.PORT || env.PORT || "3001";
  const host = process.env.HOST || env.HOST || "127.0.0.1";
  const connectHost = host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;
  const target = "http://" + connectHost + ":" + port;
  return {
    plugins: [react(), tailwindcss(), localBackend(target)],
    server: { proxy: { "/api": target } },
    preview: { proxy: { "/api": target } },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  };
});
