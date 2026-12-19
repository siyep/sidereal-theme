// Compare actual Chromium pixels, excluding the foreground and all its animations.
const assert = require("node:assert/strict");
async function compare(p, selector, wait = 930) {
  const mask = await p.addStyleTag({
    content:
      "#app>div>:not(.firmament),body>:not(#app){visibility:hidden!important}" +
      (selector
        ? " .firmament " + selector + "{visibility:hidden!important}"
        : ""),
  });
  await p.waitForTimeout(120);
  const a = await p.screenshot();
  await p.waitForTimeout(wait);
  const b = await p.screenshot();
  await mask.evaluate((el) => el.remove());
  return p.evaluate(
    async ([a, b]) => {
      async function pixels(data) {
        const frame = await createImageBitmap(
          new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
            type: "image/png",
          }),
        );
        const c = new OffscreenCanvas(frame.width, frame.height).getContext(
          "2d",
        );
        c.drawImage(frame, 0, 0);
        return c.getImageData(0, 0, frame.width, frame.height).data;
      }
      const x = await pixels(a),
        y = await pixels(b);
      let count = 0;
      for (let i = 0; i < x.length; i += 4)
        if (
          Math.max(...[0, 1, 2].map((j) => Math.abs(x[i + j] - y[i + j]))) >= 5
        )
          count++;
      return count;
    },
    [a.toString("base64"), b.toString("base64")],
  );
}
module.exports = async function frames(browser, url) {
  for (const mode of ["dark", "light"]) {
    const p = await browser.newPage({
      colorScheme: mode,
      viewport: { width: 1280, height: 800 },
    });
    for (const path of [
      "/",
      "/stats/hk-01",
      "/network-quality",
      "/service-status",
    ]) {
      await p.goto(url + path, { waitUntil: "domcontentloaded" });
      await p.waitForSelector(".firmament[data-visible]");
      await p.waitForSelector(".observations section,.observations .grid");
      const result = await compare(p, "");
      console.log(mode, path, "changed", result);
      assert.ok(result > 60);
      if (path === "/") {
        const stars = await compare(p, "i"),
          rain = await compare(p, "b");
        console.log("stars", stars, "rain", rain);
        assert.ok(stars > 20 && rain > 20);
        await p.getByRole("button", { name: "节能模式" }).click();
        await p.waitForSelector(".firmament[data-still]");
        assert.equal(await compare(p, ""), 0);
        await p.getByRole("button", { name: "节能模式" }).click();
        await p.emulateMedia({ reducedMotion: "reduce" });
        assert.equal(await compare(p, ""), 0);
        await p.emulateMedia({ reducedMotion: "no-preference" });
        await p.evaluate(() => {
          document.querySelector(".firmament").style.transform =
            "translateY(110%)";
        });
        await p.waitForFunction(
          () =>
            document.querySelector(".firmament:not([data-visible])") &&
            document
              .querySelector(".firmament")
              .getAnimations({ subtree: true })
              .every((a) => a.playState === "paused"),
        );
        await p.evaluate(() =>
          document
            .querySelector(".firmament")
            .style.removeProperty("transform"),
        );
        await p.waitForSelector(".firmament[data-visible]");
        console.log("eco, reduced motion and offscreen checks passed");
      }
    }
    await p.close();
  }
};
