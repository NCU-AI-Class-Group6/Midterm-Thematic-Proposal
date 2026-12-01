import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { $sel, open, selectedId, toolStatus, ask } from "./helpers.mjs";

test.describe("E01-E15 基本流程", () => {
  test("E01 載入狀態消失且無 console error", async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator("#loading")).toBeHidden();
    expect(errors).toEqual([]);
  });
  test("E02 場景載入失敗與重試", async ({ page }) => {
    await open(page, "?state=error");
    await expect(page.locator("#error")).toBeVisible();
    await expect(page.locator("#error")).toHaveAttribute("role", "alert");
    await page.click("#retry");
    await expect(page.locator("#error")).toBeHidden();
  });
  test("E03 點選列表天體 → 資訊面板", async ({ page }) => {
    await open(page);
    await $sel(page, "mars").click();
    await expect($sel(page, "mars")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#info h3")).toContainText("火星");
  });
  test("E04 未選取空狀態與飛往停用", async ({ page }) => {
    await open(page);
    await expect(page.locator("#info")).toContainText("尚未選取天體");
    await expect(page.locator("#goto")).toBeDisabled();
  });
  test("E05 搜尋中英文、↑↓ + Enter", async ({ page }) => {
    await open(page);
    await page.fill("#q", "mars");
    await expect(page.locator("#results li")).toHaveCount(1);
    await page.fill("#q", "r");
    await page.press("#q", "ArrowDown");
    await page.press("#q", "ArrowDown");
    await expect(page.locator("#q")).toHaveAttribute("aria-activedescendant", "r1");
    const second = (await page.locator("#results li").nth(1).textContent()).trim();
    await page.press("#q", "Enter");
    await expect(page.locator("#info h3")).toContainText(second.split(" ")[0]);
  });
  test("E06 搜尋無結果；清空後 ARIA 狀態重設", async ({ page }) => {
    await open(page);
    await page.fill("#q", "zzz");
    await expect(page.locator("#results")).toContainText("找不到「zzz」");
    await expect(page.locator("#q")).toHaveAttribute("aria-expanded", "true");
    await page.fill("#q", "");
    await expect(page.locator("#results")).toBeHidden();
    await expect(page.locator("#q")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#q")).not.toHaveAttribute("aria-activedescendant", /.+/);
    await page.fill("#q", "r");
    await page.press("#q", "ArrowDown");
    await page.press("#q", "Escape");
    await expect(page.locator("#q")).not.toHaveAttribute("aria-activedescendant", /.+/);
    await expect(page.locator("#q")).toHaveValue("");
  });
  test("E07 「/」聚焦搜尋，但不干擾其他輸入元件", async ({ page }) => {
    await open(page);
    await page.locator("#stage").focus();
    await page.keyboard.press("/");
    await expect(page.locator("#q")).toBeFocused();
    await page.focus("#chat-in");
    await page.keyboard.type("a/b");
    await expect(page.locator("#chat-in")).toHaveValue("a/b");
    await expect(page.locator("#q")).not.toBeFocused();
    await page.focus("#date");
    await page.keyboard.press("/");
    await expect(page.locator("#q")).not.toBeFocused();
  });
  test("E08/回歸 時間狀態、倍率、按鈕文字與 ARIA 同步", async ({ page }) => {
    await open(page);
    const play = page.locator("#t-play"), rate = page.locator("#t-rate");
    await expect(rate).toHaveText("1×");
    await expect(play).toHaveAttribute("aria-label", "暫停");
    await play.click();
    await expect(play).toHaveAttribute("aria-label", "播放");
    await expect(play).toHaveText("▶");
    await expect(rate).toHaveText("已暫停（1×）");
    await page.click("#t-fast");
    await expect(rate).toHaveText("已暫停（10×）");
    await play.click();
    await expect(rate).toHaveText("10×");
    await expect(play).toHaveAttribute("aria-label", "暫停");
    for (let i = 0; i < 2; i++) await page.click("#t-fast");
    await expect(page.locator("#t-fast")).toBeDisabled();
    await expect(rate).toHaveText("1000×");
    for (let i = 0; i < 10; i++) if (await page.locator("#t-slow").isEnabled()) await page.click("#t-slow");
    await expect(rate).toHaveText("-100×");
    await expect(page.locator("#t-slow")).toBeDisabled();
  });
  test("E09/回歸 比例模式為 Mock 文案，不宣稱真實比例", async ({ page }) => {
    await open(page);
    await expect(page.locator("#scale-state")).toContainText("Mock");
    await page.click("#scale");
    await expect(page.locator("#scale")).toHaveAttribute("aria-pressed", "true");
    const t = await page.locator("#scale-state").textContent();
    expect(t).toContain("非真實天文比例");
    expect(await page.locator("body").innerText()).not.toContain("真實尺度");
  });
  test("E10 AI 建議問題與工具狀態", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "帶我飛到火星" }).click();
    await expect(toolStatus(page)).toHaveAttribute("data-status", "done-mock");
    await expect(toolStatus(page)).toContainText("尚未實作實際相機飛行");
    expect(await selectedId(page)).toBe("mars");
  });
  test("E11 設定對話框：焦點、Esc、焦點返回", async ({ page }) => {
    await open(page);
    await page.focus("#btn-settings");
    await page.keyboard.press("Enter");
    await expect(page.locator("#settings")).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement.closest("dialog"))).toBe(true);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      // 模態對話框：焦點只能在對話框內，或離開頁面進入瀏覽器 UI（此時 activeElement 為 BODY）
      expect(await page.evaluate(() => { const a = document.activeElement; return !!a.closest("dialog") || a === document.body; })).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("#settings")).toBeHidden();
    await expect(page.locator("#btn-settings")).toBeFocused();
  });
  test("E12 Tab 巡覽可達所有主要控制項，且有可見焦點環", async ({ page }) => {
    await open(page);
    await $sel(page, "earth").click();
    await page.focus("body");
    const seen = new Set();
    const noRing = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const a = document.activeElement, cs = getComputedStyle(a);
        return {
          id: a.id || a.closest("li")?.dataset.id || a.tagName,
          // date 的原生日曆圖示位於 shadow DOM（activeElement 仍為 input、:focus 為 false），其環由 ::-webkit-calendar-picker-indicator:focus-visible 提供，無法由 computed style 讀取
          ring: (a.type === "date" && !a.matches(":focus")) || cs.boxShadow !== "none" || (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0),
        };
      });
      if (info.id === "BODY") continue; // Tab 循環離開頁面到瀏覽器 UI
      seen.add(info.id);
      if (!info.ring) noRing.push(info.id);
    }
    for (const id of ["q", "date", "btn-settings", "mars", "t-slow", "t-play", "t-fast", "scale", "speed", "goto", "chat-in"]) expect(seen, id).toContain(id);
    expect(noRing).toEqual([]);
  });
  test("E13 Mock 標示存在", async ({ page }) => {
    await open(page);
    expect(await page.locator(".badge-mock").count()).toBeGreaterThanOrEqual(3);
  });
});

test.describe("安全性回歸：DOM XSS", () => {
  const payloads = [
    '<img src=x onerror="window.__xss=1">',
    "<script>window.__xss=1</script>",
    '"><svg onload="window.__xss=1">',
  ];
  for (const p of payloads) {
    test(`搜尋與 AI 輸入僅顯示為文字：${p.slice(0, 20)}`, async ({ page }) => {
      await open(page);
      await page.fill("#q", p);
      await expect(page.locator("#results")).toContainText(p.trim());
      expect(await page.locator("#results img, #results svg, #results script").count()).toBe(0);
      await page.fill("#q", "");
      await ask(page, p);
      await ask(page, "帶我飛到 " + p);
      await page.waitForTimeout(900);
      await expect(page.locator("#chat")).toContainText(p.trim());
      expect(await page.locator("#chat img, #chat svg, #chat script, #chat [onerror], #chat [onload]").count()).toBe(0);
      expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    });
  }
  test("原始碼不使用 innerHTML", async ({ request }) => {
    const src = await (await request.get("/proto.js")).text();
    expect(src).not.toMatch(/\.innerHTML\s*=|insertAdjacentHTML|document\.write/);
  });
});

test.describe("AI 目的地解析", () => {
  const cases = [
    ["地球", "帶我飛到火星", "mars"],
    ["mars", "飛往木星", "jupiter"],
    ["earth", "fly to Saturn", "saturn"],
    ["earth", "take me to MARS", "mars"],
    ["mars", "飛往目前選取的天體", "mars"],
  ];
  for (const [start, q, expected] of cases) {
    test(`選取 ${start}，「${q}」→ ${expected}`, async ({ page }) => {
      await open(page);
      await page.fill("#q", start);
      await page.press("#q", "Enter");
      await ask(page, q);
      await expect(toolStatus(page)).toHaveAttribute("data-status", "done-mock");
      expect(await selectedId(page)).toBe(expected);
    });
  }
  test("無法辨識的天體：不選任何天體、無工具指令", async ({ page }) => {
    await open(page);
    await $sel(page, "earth").click();
    await ask(page, "帶我飛到仙女座");
    await expect(page.locator("#chat")).toContainText("無法辨識目的地");
    expect(await page.locator("#chat .tool").count()).toBe(0);
    expect(await selectedId(page)).toBe("earth");
  });
  test("未指定目的地：不得沿用已選取天體", async ({ page }) => {
    await open(page);
    await $sel(page, "earth").click();
    await ask(page, "帶我飛");
    await expect(page.locator("#chat")).toContainText("請指定要前往的天體");
    expect(await page.locator("#chat .tool").count()).toBe(0);
    expect(await selectedId(page)).toBe("earth");
  });
  test("「飛往目前選取」但沒有選取：不執行", async ({ page }) => {
    await open(page);
    await ask(page, "飛往目前選取的天體");
    await expect(page.locator("#chat")).toContainText("目前沒有選取任何天體");
    expect(await page.locator("#chat .tool").count()).toBe(0);
  });
  test("工具狀態：先執行中，再完成（Mock）", async ({ page }) => {
    await open(page);
    await ask(page, "飛往火星");
    await expect(toolStatus(page)).toHaveAttribute("data-status", "running");
    await expect(toolStatus(page)).toContainText("Mock 指令");
    await expect(toolStatus(page)).toHaveAttribute("data-status", "done-mock");
  });
});

test.describe("場景互動", () => {
  const center = async (page) => {
    const b = await page.locator("#canvas").boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  test("點擊選取；拖曳不誤判為點擊", async ({ page }) => {
    await open(page);
    await page.click("#t-play");
    const c = await center(page);
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.move(c.x + 60, c.y + 5, { steps: 5 });
    await page.mouse.up();
    expect(await selectedId(page)).toBeNull();
    expect(Math.abs(parseFloat(await page.locator("#canvas").getAttribute("data-angle")))).toBeGreaterThan(0.1);
    await page.mouse.click(c.x, c.y);
    expect(await selectedId(page)).toBe("sun");
  });
  test("pointercancel 不會留下拖曳狀態或誤選", async ({ page }) => {
    await open(page);
    await page.click("#t-play");
    const c = await center(page);
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.evaluate(() => document.querySelector("#canvas").dispatchEvent(new PointerEvent("pointercancel", { bubbles: true })));
    await page.mouse.up();
    expect(await selectedId(page)).toBeNull();
    await page.mouse.move(c.x + 80, c.y);
    const a0 = await page.locator("#canvas").getAttribute("data-angle");
    await page.mouse.move(c.x + 120, c.y);
    await page.waitForTimeout(100);
    expect(await page.locator("#canvas").getAttribute("data-angle")).toBe(a0);
  });
  test("縮放上下限（滾輪、鍵盤）", async ({ page }) => {
    await open(page);
    const c = await center(page);
    await page.mouse.move(c.x, c.y);
    for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -100);
    await page.waitForTimeout(150);
    expect(parseFloat(await page.locator("#canvas").getAttribute("data-zoom"))).toBeLessThanOrEqual(4);
    for (let i = 0; i < 80; i++) await page.mouse.wheel(0, 100);
    await page.waitForTimeout(150);
    expect(parseFloat(await page.locator("#canvas").getAttribute("data-zoom"))).toBeGreaterThanOrEqual(0.4);
    await page.locator("#stage").focus();
    for (let i = 0; i < 40; i++) await page.keyboard.press("+");
    await page.waitForTimeout(100);
    expect(parseFloat(await page.locator("#canvas").getAttribute("data-zoom"))).toBeLessThanOrEqual(4);
    for (let i = 0; i < 60; i++) await page.keyboard.press("-");
    await page.waitForTimeout(100);
    expect(parseFloat(await page.locator("#canvas").getAttribute("data-zoom"))).toBeGreaterThanOrEqual(0.4);
  });
  test("減少動態效果實際停止 Canvas 動畫（設定開關）", async ({ page }) => {
    await open(page);
    const cv = page.locator("#canvas");
    await expect(cv).toHaveAttribute("data-animating", "true");
    const a0 = await cv.getAttribute("data-angle");
    await page.waitForTimeout(400);
    expect(await cv.getAttribute("data-angle")).not.toBe(a0);
    await page.click("#btn-settings");
    await page.check("#reduce");
    await page.keyboard.press("Escape");
    await expect(cv).toHaveAttribute("data-animating", "false");
    const a1 = await cv.getAttribute("data-angle");
    await page.waitForTimeout(400);
    expect(await cv.getAttribute("data-angle")).toBe(a1);
    await page.click("#btn-settings");
    await page.uncheck("#reduce");
    await page.keyboard.press("Escape");
    await expect(cv).toHaveAttribute("data-animating", "true");
  });
  test("系統 prefers-reduced-motion 生效", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await expect(page.locator("#canvas")).toHaveAttribute("data-animating", "false");
    await expect(page.locator("html")).toHaveAttribute("data-reduce-motion", "");
  });
});

test.describe("焦點保留", () => {
  test("天體列表選取後焦點仍在同一元素", async ({ page }) => {
    await open(page);
    const li = $sel(page, "mars");
    await li.focus();
    await page.keyboard.press("Enter");
    await expect(li).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect($sel(page, "jupiter")).toBeFocused();
    await page.keyboard.press("Space");
    await expect($sel(page, "jupiter")).toBeFocused();
    await expect($sel(page, "jupiter")).toHaveAttribute("aria-selected", "true");
  });
});

const viewports = [[1440, 900], [1024, 768], [768, 1024], [375, 812], [320, 568]];
test.describe("響應式（實際視窗量測）", () => {
  for (const [w, h] of viewports) {
    test(`${w}x${h}：無水平溢出、控制項可見可操作`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      expect(m.sw, "水平溢出").toBeLessThanOrEqual(m.iw);
      for (const sel of ["#q", "#btn-settings", "#canvas", "#t-play", "#scale", "#chat-in"]) {
        const loc = page.locator(sel);
        await loc.scrollIntoViewIfNeeded();
        const b = await loc.boundingBox();
        expect(b, sel).not.toBeNull();
        expect(b.x, sel + " 左側").toBeGreaterThanOrEqual(-1);
        expect(b.x + b.width, sel + " 右側").toBeLessThanOrEqual(w + 1);
        expect(b.width, sel).toBeGreaterThan(20);
      }
      for (const sel of ["#btn-settings", "#t-play", "#t-fast", "#scale"]) {
        const b = await page.locator(sel).boundingBox();
        expect(b.height, sel + " 觸控高度").toBeGreaterThanOrEqual(40);
      }
      await page.locator("#t-play").click();
      await expect(page.locator("#t-play")).toHaveAttribute("aria-label", "播放");
      await $sel(page, "mars").scrollIntoViewIfNeeded();
      await $sel(page, "mars").click();
      await expect(page.locator("#info h3")).toContainText("火星");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("無障礙掃描（axe-core）", () => {
  const states = {
    "初始": async () => {},
    "已選取+AI對話": async (page) => {
      await $sel(page, "mars").click();
      await ask(page, "帶我飛到木星");
      await page.waitForTimeout(900);
    },
    "搜尋結果展開": async (page) => { await page.fill("#q", "r"); },
    "設定對話框": async (page) => { await page.click("#btn-settings"); },
  };
  for (const [name, setup] of Object.entries(states)) {
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      test(`${name} @${w}`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await open(page);
        await setup(page);
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact));
        expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
      });
    }
  }
});
