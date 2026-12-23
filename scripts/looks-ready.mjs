// Lists which example-photo rows are complete, so the wizard never shows a half-finished row.
// Run after adding photos to public/looks: node scripts/looks-ready.mjs
import { readdirSync, writeFileSync } from "node:fs";
const files = readdirSync("public/looks").filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4));
const NEED = {
  w: { style: 9, color: 15, body: 6, bust: 4, hips: 4, niche: 6, vibe: 5, mood: 6, eth: 11 },
  m: { style: 6, color: 15, face: 7, body: 3, niche: 6, mood: 6, eth: 11 },
};
const ready = Object.entries(NEED).flatMap(([who, kinds]) =>
  Object.entries(kinds).filter(([kind, n]) => files.filter((f) => f.startsWith(`${who}2-${kind}-`)).length >= n).map(([kind]) => `${who}2-${kind}`),
);
const old = files.filter((f) => /^[wm]-/.test(f)).sort();
writeFileSync("lib/looksReady.ts", `// Written by scripts/looks-ready.mjs. Do not edit by hand.\nexport const LOOK_ROWS_READY: string[] = ${JSON.stringify(ready)};\nexport const OLD_LOOKS: string[] = ${JSON.stringify(old)};\n`);
console.log("ready:", ready.join(" ") || "none", "| old:", old.length);
