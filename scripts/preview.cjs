// Run against the locally installed SDK 1.0.0 only. No production host needed.
// The SDK exposes the dist preview through its CLI rather than a public Node API.
const { chromium } = require("playwright-core");
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const lib = path.resolve("node_modules/dstatus");
const file = path.join(lib, "lib/theme-check.js");
const Module = require("node:module"),
  cli = new Module(file);
cli.filename = file;
cli.paths = Module._nodeModulePaths(path.dirname(file));
cli._compile(
  fs.readFileSync(file, "utf8") + "\nmodule.exports.preview=startDistHarness;",
  file,
);
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.DSTATUS_CHROME_PATH,
  });
  const host = await cli.exports.preview(
    process.cwd(),
    require("../manifest.json"),
    lib + "/theme-sdk-bundle",
  );
  try {
    if (process.argv.includes("--frames"))
      return await require("./frames.cjs")(browser, host.url);
    const p = await browser.newPage({
      colorScheme: "dark",
      viewport: { width: 1440, height: 900 },
    });
    await p.addInitScript(() => {
      new MutationObserver(() => {
        window.firstSky ||= document.documentElement.dataset.sky;
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-sky"],
      });
    });
    await p.goto(host.url);
    await p.waitForSelector(".tile");
    assert.equal(
      await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((r) => r.name.includes("records.js")),
      ),
      false,
    );
    const spinning = () =>
      document
        .querySelector(".orbit canvas")
        .getAnimations()
        .some((a) => a.playState === "running");
    await p.waitForFunction(spinning);
    await p.waitForFunction(() =>
      document
        .querySelector(".lens[data-visible] canvas")
        ?.getAnimations()
        .some((a) => a.playState === "running"),
    );
    const names = await p.locator(".object").allTextContents();
    assert.ok(names.length > 0 && new Set(names).size === names.length);
    assert.ok(
      names.every((s) => /(M\d+|NGC \d+)/.test(s) && s.includes("光年")),
    );
    await p.locator(".catalog").click();
    assert.equal(await p.locator("dialog[open] article").count(), 64);
    assert.equal(await p.locator("dialog[open] a").count(), 3);
    await p.keyboard.press("Escape");
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p.waitForFunction(() =>
      [".orbit canvas", ".lens canvas"].every((s) =>
        document
          .querySelector(s)
          .getAnimations()
          .every((a) => a.playState === "paused"),
      ),
    );
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForFunction(spinning);
    const eco = p.getByRole("button", { name: "节能模式" });
    await eco.click();
    await p.waitForFunction(
      () =>
        document.querySelectorAll(".field i,.lens i").length === 0 &&
        Array.from(document.querySelectorAll("canvas")).every(
          (el) => !el.getAnimations().length,
        ),
    );
    await eco.click();
    await p.waitForFunction(spinning);
    await p.reload();
    await p.waitForSelector(".object");
    assert.deepEqual(await p.locator(".object").allTextContents(), names);
    console.log(
      "Catalog, deterministic mapping, animation pause/resume and eco passed",
    );
    await p.getByRole("button", { name: "星表" }).click();
    await p.waitForSelector(".rows");
    await p.getByRole("button", { name: "浅色" }).click();
    await p.waitForFunction(
      () => document.documentElement.dataset.sky === "light",
    );
    await p.reload();
    await p.waitForSelector(".tile");
    assert.equal(await p.evaluate(() => window.firstSky), "light");
    await p.route("**/records.js", (route) => route.abort(), { times: 1 });
    await p.goto(host.url + "/network-quality");
    await p.getByRole("button", { name: "重试", exact: true }).click();
    await p.waitForSelector("table");
    assert.ok(await p.evaluate(() => window.DStatusTheme.readyAt));
    console.log(
      "Passed: offline split, catalog, palette, direct failure and retry",
    );
  } finally {
    await host.close();
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
