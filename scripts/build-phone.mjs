// Builds the iPhone version (a static Claude artifact) into out/.
// A static export can't contain server routes or middleware, so they're moved aside for
// the build and always put back, even if the build fails.
import { execSync } from "child_process";
import { createHash } from "crypto";
import { existsSync, readFileSync, renameSync } from "fs";

// The fan side's own files get a code from their content in the name (fan/app.1a2b3c4d.js).
const fan = ["app.css", "data.js", "cards.js", "app.js"];
const hash = createHash("sha256");
for (const f of fan) hash.update(readFileSync(`public/fan/${f}`));
const v = "." + hash.digest("hex").slice(0, 8);

const aside = [
  ["app/api", ".phone-build-aside/api"],
  ["middleware.ts", ".phone-build-aside/middleware.ts"],
];
execSync("mkdir -p .phone-build-aside");
for (const [from, to] of aside) if (existsSync(from)) renameSync(from, to);
try {
  execSync("next build", { stdio: "inherit", env: { ...process.env, PHONE_BUILD: "1", NEXT_PUBLIC_FAN_V: v } });
} finally {
  for (const [from, to] of aside) if (existsSync(to)) renameSync(to, from);
  execSync("rmdir .phone-build-aside");
}
for (const f of fan) renameSync(`out/fan/${f}`, `out/fan/${f.replace(".", v + ".")}`);
execSync("node scripts/relativize.mjs out", { stdio: "inherit" });
