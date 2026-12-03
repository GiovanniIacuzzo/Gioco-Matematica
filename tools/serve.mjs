import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const portArgument = process.argv[2] ?? "8000";
const port = Number(portArgument);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Indica una porta intera tra 1 e 65535.");
  process.exit(1);
}

const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  png: "image/png",
  svg: "image/svg+xml",
  js: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  mjs: "text/javascript; charset=utf-8"
};

const server = createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  const file = path === "/" ? "index.html" :
    /^\/src\/(?:web|core|levels)\/[a-z][a-z0-9-]*\.(?:mjs|css|png|svg)$/.test(path) ? path.slice(1) : null;
  const asset = /^\/src\/web\/vendor\/(?:three\.(?:module|core)\.min\.js|katex(?:\.min\.css|\.mjs)|fonts\/[A-Za-z0-9_-]+\.woff2)$/.test(path) ? path.slice(1) : null;
  const target = file ?? asset;
  if (!target) {
    response.writeHead(404).end("File non trovato");
    return;
  }
  try {
    const body = await readFile(new URL(`../${target}`, import.meta.url));
    response.writeHead(200, {
      "Content-Type": types[target.split(".").at(-1)],
      "Cache-Control": "no-store"
    }).end(body);
  } catch {
    response.writeHead(404).end("File non trovato");
  }
});
server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `Porta ${port} in uso. Prova npm start -- ${port + 1}.` : error.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Ruscello: http://localhost:${port}`);
});
