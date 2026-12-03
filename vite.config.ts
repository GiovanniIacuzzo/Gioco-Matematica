import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: { rollupOptions: { input: { valley: "index.html", archive: "archivio.html" } } },
  worker: { format: "es" },
  server: {
    host: "127.0.0.1",
    port: 8000,
    open: !process.env.CI && !process.env.RUSCELLO_NO_OPEN,
  },
});
