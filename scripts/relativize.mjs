// Make the static export work as a Claude artifact:
//  - every path relative (an artifact is not served at "/")
//  - "_next" renamed "next" (artifact paths may not start with "_")
//  - pages-router leftovers with "_" names removed (the app router never loads them)
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "fs";
import { join } from "path";

const root = process.argv[2] || "out";
if (existsSync(join(root, "_next"))) renameSync(join(root, "_next"), join(root, "next"));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const file of walk(root)) {
  if (file.split("/").some((seg) => seg.startsWith("_"))) {
    rmSync(file);
    continue;
  }
  let s;
  if (/\.(html|txt)$/.test(file)) {
    s = readFileSync(file, "utf8").replaceAll('"/_next/', '"./next/').replaceAll('\\"/_next/', '\\"./next/');
    // App icons (app/icon.svg, app/apple-icon.png) are linked from "/" too.
    for (const icon of ["icon.svg", "apple-icon.png"]) s = s.replaceAll(`"/${icon}`, `"./${icon}`).replaceAll(`\\"/${icon}`, `\\"./${icon}`);
  } else if (file.endsWith(".css")) {
    s = readFileSync(file, "utf8").replaceAll("url(/_next/static/media/", "url(../media/");
  } else if (file.endsWith(".js")) {
    s = readFileSync(file, "utf8").replaceAll('"/_next/"', '"./next/"');
  } else continue;
  writeFileSync(file, s);
}
rmSync(join(root, "404.html"), { force: true });
console.log("relativized", root);
