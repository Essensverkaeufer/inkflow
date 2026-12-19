import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await browser.newPage();
p.setDefaultTimeout(4500);
p.on("pageerror", console.error);
const button = (name) => p.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
await p.goto(process.env.INKFLOW_URL ?? "http://localhost:3000/");
await p.waitForSelector(".sheet svg");
for (const [width, height] of [
  [820, 1180],
  [390, 844],
  [1180, 820],
  [1440, 1000],
]) {
  await p.setViewportSize({ width, height });
  await p.waitForTimeout(300);
  if (width < 1000) {
    assert.equal(await p.locator("aside:visible").count(), 0);
    await click("Text");
    assert(await p.locator("textarea").isVisible());
    await click("Style");
    assert(await p.getByLabel("Size value").isVisible());
    await click("Preview");
  }
  assert((await p.locator(".sheet").boundingBox()).height > 250);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: "/tmp/" + width + ".png" });
}
await click("Export");
await click("Prepare PDF");
const download = async (name, path) => {
  const wait = p.waitForEvent("download");
  await click(name);
  await (await wait).saveAs(path);
};
await download("Download PDF", "/tmp/sample.pdf");
await click("Change options");
await p.getByLabel("Format").selectOption("SVG");
await click("Prepare SVG");
await download("Download SVG", "/tmp/sample.svg");
await click("Close");
await click("Focus preview");
await click("Zoom in");
await click("Fit page");
await click("Focus preview");
const first = p.locator(".sheet g[data-start]").first();
const before = await first.getAttribute("transform");
await first.click({ force: true });
await click("Right");
await p.waitForTimeout(150);
assert.notEqual(await first.getAttribute("transform"), before);
await click("Undo");
await p.waitForTimeout(150);
assert.equal(await first.getAttribute("transform"), before);
await click("Redo");
await click("Paper");
await p.getByLabel("Ruling").selectOption("Grid");
await p.getByLabel("Landscape").check();
await p.waitForTimeout(200);
assert.equal(
  await p.locator(".sheet svg").getAttribute("viewBox"),
  "0 0 297 210",
);
await click("Style");
await click("Reset all settings");
await click("Settings");
await download("Back up all data", "/tmp/library.json");
await click("Close");
await p.locator(".filename").click();
await click("New document");
assert.equal(await p.getByLabel("Source text").inputValue(), "");
p.once("dialog", (d) => d.accept());
await click("Settings");
await p.locator("input[type=file]").setInputFiles("/tmp/library.json");
await p.waitForSelector("dialog", { state: "detached" });
assert(
  (await p.getByLabel("Source text").inputValue()).includes("slow living"),
);

p.on("dialog", (d) =>
  d.accept(d.type() === "prompt" ? "Test profile" : undefined),
);
await click("Clear text");
await click("Create handwriting profile");
const box = await p.locator("canvas").boundingBox();
assert(box.width > 250 && box.height > 100);
await p.mouse.move(box.x + 80, box.y + 55);
await p.mouse.down();
await p.mouse.move(box.x + 120, box.y + 160, { steps: 10 });
await p.mouse.up();
await p.mouse.click(box.x + 110, box.y + 40);
await p.screenshot({ path: "/tmp/pad.png" });
await click("Accept");
await click("Done");
const source = p.getByLabel("Source text");
await source.fill("a");
await p.waitForSelector(".sheet g[data-start] path");
assert.equal(await p.locator(".sheet g[data-start] path").count(), 2);
await p.getByLabel("Size value").fill("11");
await p.keyboard.press("Enter");
await p.waitForTimeout(500);
await p.reload();
await p.waitForSelector(".sheet g[data-start] path");
assert.equal(await source.inputValue(), "a");
assert.equal(await p.getByLabel("Size value").inputValue(), "11");
assert.equal(await p.locator(".sheet g[data-start] path").count(), 2);
await click("Export");
await p.getByLabel("Format").selectOption("Goodnotes (experimental)");
await click("Prepare Goodnotes (experimental)");
await download("Download Goodnotes (experimental)", "/tmp/captured.goodnotes");
await click("Close");
await click("Manage profiles");
await download("Export profile", "/tmp/profile.json");
await click("Delete profile");
await p.locator("input[type=file]").setInputFiles("/tmp/profile.json");
await p.waitForSelector('button[title="Export profile"]');
await click("Close");
await source.fill("ä ö ü Ä Ö Ü ß ẞ € §");
await p.waitForSelector(".warning");
await p.waitForTimeout(200);
assert(await button("Export").isEnabled());
await source.fill("🚀");
await p.waitForTimeout(200);
assert(await button("Export").isDisabled());
await click("Settings");
await p.getByLabel("Dark theme").check();
await click("Close");
await source.fill("a".repeat(1000));
await p.waitForTimeout(500);
await click("Next page");
await p.screenshot({ path: "/tmp/dark.png" });
await p.context().setOffline(true);
await p.reload();
await p.waitForSelector(".sheet svg");
assert.equal((await source.inputValue()).length, 1000);
await browser.close();
console.log("Browser checks passed");
