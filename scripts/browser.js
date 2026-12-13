import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import path from "node:path";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 810 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://example.org/marmara/**", (route) => {
    let file = new URL(route.request().url()).pathname.slice(9) || "index.html";
    return route.fulfill({ path: path.join("dist", file) });
  });
  await page.goto("https://example.org/marmara/");
  await page.waitForSelector("#loading", { state: "detached", timeout: 15000 });
  assert(await page.locator("#pad").isVisible());
  const cdp = await page.context().newCDPSession(page);
  async function touch(type, x, y) {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y }] : [],
    });
  }
  const info = () => page.locator("#guide").innerText();
  const old = await info();
  await touch("touchStart", 90, 710);
  await touch("touchMove", 90, 660);
  await page.waitForTimeout(2100);
  await touch("touchEnd");
  assert.notEqual(await info(), old);
  await page.screenshot({ path: "work/mobile.jpg" });
  await page.tap("#atlas");
  await page.locator("#dest button").nth(2).tap();
  await page.waitForFunction(() =>
    document.querySelector("#guide").textContent.includes("TÜYAP"),
  );
  assert.deepEqual(errors, []);
  console.log("Mobil hareket, alt dizin, hızlı yolculuk tamam.");
} finally {
  await browser.close();
}
