export const $sel = (page, id) => page.locator(`#bodies li[data-id=${id}]`);
export async function open(page, qs = "") {
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  await page.goto("/" + qs);
  await page.locator("#loading").waitFor({ state: "hidden" });
  return errors;
}
export const selectedId = (page) =>
  page.evaluate(() => document.querySelector('#bodies li[aria-selected="true"]')?.dataset.id ?? null);
export const toolStatus = (page) => page.locator("#chat .tool").last();
export async function ask(page, text) {
  await page.fill("#chat-in", text);
  await page.press("#chat-in", "Enter");
}
