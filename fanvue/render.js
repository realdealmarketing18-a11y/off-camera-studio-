// Makes the Fanvue profile picture, banner and posts from kit.html.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2100, height: 1400 } });
  await p.goto("file://" + __dirname + "/kit.html");
  await p.evaluate(() => document.fonts.load("100px Anton").then(() => document.fonts.ready));
  console.log("Anton", await p.evaluate(() => [...document.fonts].some((f) => f.family === "Anton" && f.status === "loaded")));
  for (const el of await p.locator(".art").all()) await el.screenshot({ path: `${__dirname}/${await el.getAttribute("id")}.jpg`, type: "jpeg", quality: 93 });
  await b.close();
})();
