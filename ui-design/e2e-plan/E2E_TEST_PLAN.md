# 端對端測試規劃（Phase 0 Hardening：E01–E15 已轉為可執行測試）

實作：`ui-design/e2e/prototype.spec.mjs`；執行：`cd ui-design && npm ci && npx playwright install chromium && npm test`（Edge：`npm run test:edge`）。結果見 `docs/TEST_RESULTS.md`。

對應：E01–E13 → 「E01-E15 基本流程」；E14 → 「無障礙掃描」；E13（響應式）→「響應式」，五種實際視窗。另新增 XSS、AI 目的地、拖曳／點擊、pointercancel、縮放上下限、reduced-motion、焦點保留回歸測試。（編號與原表略有調整，以測試檔標題為準。）

工具：Playwright（若 A 指定其他共同工具則改用之）。瀏覽器：Chromium（Chrome）、Edge、Firefox（選配）。視窗：1440×900、768×1024、375×812。

| ID | 情境 | 預期 |
|---|---|---|
| E01 | 開啟首頁 | 出現載入狀態 → 消失；無 console error |
| E02 | 場景載入失敗（`?state=error`） | 顯示 alert 與重試鈕；重試後關閉 |
| E03 | 點選列表天體 | 該項 aria-selected=true；資訊面板顯示名稱 |
| E04 | 未選取時 | 顯示空狀態文字；「飛往」停用 |
| E05 | 搜尋「火星」/「mars」 | 結果列出；↑↓＋Enter 選取 |
| E06 | 搜尋無結果 | 顯示「找不到」 |
| E07 | `/` 快速鍵 | 焦點移至搜尋框 |
| E08 | 時間 ⏩⏪⏸ | 倍率文字變更；暫停顯示 0× |
| E09 | 尺度切換 | aria-pressed 變化、按鈕文字變化 |
| E10 | AI 建議問題 | 顯示使用者訊息與回覆；「帶我飛到火星」顯示工具指令 執行中→完成 並選取火星 |
| E11 | 設定對話框 | 開啟／Esc 關閉；焦點回到按鈕 |
| E12 | 鍵盤 Tab 巡覽 | 所有控制項可達、焦點可見 |
| E13 | 響應式 | 三種視窗無水平捲軸、控制項可操作 |
| E14 | 無障礙 | axe-core 無 serious/critical 違規 |
| E15 | Mock 標示 | 頁面含 MOCK 徽章 |

Phase 5 補充：Chrome/Edge 對照、完整流程（搜尋→飛行→AI 問答→地表→返回）、截圖與展示影片腳本。
