import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "API_TARGET");
  const proxy = {
    "/api": { target: env.API_TARGET || "http://127.0.0.1:3000" },
  };
  return {
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      proxy,
      fs: {
        allow: [import.meta.dirname, fileURLToPath(new URL("../shared/", import.meta.url))],
      },
    },
    preview: { proxy },
  };
});
