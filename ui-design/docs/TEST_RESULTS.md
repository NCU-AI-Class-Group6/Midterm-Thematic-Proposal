# 測試結果（Phase 0 Hardening）

環境：Windows 11、Node v24.22.1、Playwright 1.65.1、@axe-core/playwright（WCAG 2.0/2.1 A/AA 標籤）。
指令：

```
cd ui-design
npm install
npx playwright install chromium
npx playwright test --project=chromium
npx playwright test --project=edge      # 使用本機 Microsoft Edge（msedge channel）
```

## 結果（實際執行）

| 專案 | 通過 | 失敗 | 跳過 |
|---|---|---|---|
| Chromium | 45 | 0 | 0 |
| Edge（msedge） | 45 | 0 | 0 |

過程中曾有失敗並已修正：測試本身寫錯（時間倍率點擊次數）、對話框 Tab 離開頁面的判斷、date 欄焦點環（補樣式）、Edge 的 favicon 404（補 favicon）。上表為修正後最終結果。

## 覆蓋範圍

- 基本流程 E01–E13：載入／錯誤重試／選取／空狀態／搜尋鍵盤／無結果與 ARIA 重設／`/` 快捷鍵／時間狀態／比例模式文案／AI 工具狀態／設定對話框焦點與 Esc／Tab 巡覽與焦點環／Mock 標示。
- 安全：3 種 XSS payload（搜尋與 AI 輸入）＋原始碼不含 innerHTML。結果：全部僅以文字顯示，`window.__xss` 未被設定。
- AI 目的地：地球→火星、火星→木星、英文名稱、大小寫、「目前選取」、無法辨識、未指定、無選取。
- 場景：拖曳 vs 點擊、pointercancel、縮放上下限（滾輪／鍵盤）、reduced-motion（設定與系統偏好）。
- 響應式（實際設定視窗並量測）：1440×900、1024×768、768×1024、375×812、320×568 —— 無水平溢出、關鍵控制項在視窗內且可點擊、觸控高度 ≥ 40px。
- axe-core：4 種介面狀態 × 2 視窗（1440、375）：serious／critical 違規 0。

## 限制與未驗證（如實列出）

- 僅在 Chromium 與 Edge 驗證；**Firefox、Safari、實體手機／平板觸控裝置未測**（視窗為模擬）。
- axe 只攔截 serious/critical；moderate/minor 與需人工判斷的項目（如 canvas 內容、螢幕閱讀器實際朗讀）未驗證。色彩對比僅由 axe 自動檢查（canvas 內文字不在掃描範圍）。
- Tab 離開對話框的行為依瀏覽器（焦點會進入瀏覽器 UI），非自訂焦點陷阱。
- date 日曆圖示的焦點環無法由 computed style 檢查，僅做 CSS 設定。
- 地表模式、日期欄、飛行速度僅有介面，無連動，故無功能測試。
- 場景為 2D canvas Mock，不代表 3D 引擎效能或互動。
- 無型別檢查／建置步驟（原型為純 JS，無編譯）。
