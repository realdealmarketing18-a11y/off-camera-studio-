// Builds the iPhone version (a static Claude artifact) into out/.
// A static export can't contain server routes or middleware, so they're moved aside for
// the build and always put back, even if the build fails.
import { execSync } from "child_process";
import { existsSync, renameSync } from "fs";

const aside = [
  ["app/api", ".phone-build-aside/api"],
  ["middleware.ts", ".phone-build-aside/middleware.ts"],
];
execSync("mkdir -p .phone-build-aside");
for (const [from, to] of aside) if (existsSync(from)) renameSync(from, to);
try {
  execSync("next build", { stdio: "inherit", env: { ...process.env, PHONE_BUILD: "1" } });
} finally {
  for (const [from, to] of aside) if (existsSync(to)) renameSync(to, from);
  execSync("rmdir .phone-build-aside");
}
execSync("node scripts/relativize.mjs out", { stdio: "inherit" });
