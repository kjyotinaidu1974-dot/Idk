import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";

const root = resolve(".");
const src = join(root, "src");
const allowed = new Set([".ts", ".tsx", ".js", ".jsx"]);
const failures = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (allowed.has(extname(name))) check(path);
  }
}

function check(file) {
  const text = readFileSync(file, "utf8");
  const re = /(?:from\s+|import\s*\(\s*)(["'])(\.[^"']*)\1/g;
  for (const match of text.matchAll(re)) {
    const spec = match[2];
    if (spec.endsWith("?url")) continue;
    const cleanSpec = spec.split("?")[0];
    const base = resolve(dirname(file), cleanSpec);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.jsx`, join(base, "index.ts"), join(base, "index.tsx")];
    if (!candidates.some(existsSync)) failures.push(`${file}: missing relative import ${spec}`);
  }
  if (/lovable|__l5e|assets-v1/i.test(text)) failures.push(`${file}: contains a Lovable asset/runtime reference`);
}

if (!existsSync(join(root, "package.json"))) failures.push("package.json is missing from repository root");
if (!existsSync(join(root, "vite.config.ts"))) failures.push("vite.config.ts is missing from repository root");
if (!existsSync(join(root, "src", "start.ts"))) failures.push("src/start.ts is missing");
walk(src);

if (failures.length) {
  console.error("Deployment verification failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("Deployment verification passed: root structure and relative imports are valid.");
