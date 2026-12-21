import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const webDir = resolve(import.meta.dirname, "../web");
const { build } = createRequire(resolve(webDir, "package.json"))("esbuild");
const output = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(webDir, "dist/index.html");

const result = await build({
  entryPoints: [resolve(webDir, "src/main.jsx")],
  bundle: true,
  minify: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});

const icon = readFileSync(resolve(webDir, "src/favicon.svg")).toString("base64");
const css = readFileSync(resolve(webDir, "src/style.css"), "utf8");
const html =
  `<!doctype html><html lang="en"><head>` +
  `<meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width,initial-scale=1">` +
  `<title>atuin-web-manage</title>` +
  `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}">` +
  `<style>${css}</style>` +
  `</head><body><div id="root"></div><script>${result.outputFiles[0].text}</script></body></html>`;

mkdirSync(dirname(output), { recursive: true });
if (!existsSync(output) || readFileSync(output, "utf8") !== html) {
  writeFileSync(output, html);
}
