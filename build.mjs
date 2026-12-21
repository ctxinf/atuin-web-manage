import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
const result = await build({
  entryPoints: ["web/main.jsx"],
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const icon = readFileSync("web/terminal.svg").toString("base64");
mkdirSync("dist", { recursive: true });
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atuin • History</title><link rel="icon" href="data:image/svg+xml;base64,${icon}"><style>${readFileSync("web/style.css")}</style></head><body><div id="root"></div><script>${result.outputFiles[0].text}</script></body></html>`;
const output = "dist/index.html";
if (!existsSync(output) || readFileSync(output, "utf8") !== html) {
  writeFileSync(output, html);
}
