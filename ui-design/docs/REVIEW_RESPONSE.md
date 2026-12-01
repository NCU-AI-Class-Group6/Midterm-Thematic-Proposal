# 對 ChatGPT 第一輪審查的回應（Phase 0 Prototype Hardening）

| 等級 | 問題 | 處置 | 驗證 |
|---|---|---|---|
| P0 | 搜尋無結果插入使用者輸入（DOM XSS） | 改以 `textContent`／`createElement`；全檔移除 `innerHTML` | XSS 回歸測試 ×3 payload + 原始碼掃描 |
| P0 | AI 回答／來源／工具參數經 innerHTML | 同上，`el()` 輔助函式僅接受文字或 Node | 同上（含「帶我飛到 <payload>」） |
| P1 | AI 優先使用已選取天體 | 重寫意圖解析：指定目的地 > 明確「目前選取」；無法辨識／未指定 → 不執行 | 8 個 AI 目的地測試（含中英文） |
| P1 | 工具顯示「完成」但只是 Mock 選取 | 狀態 `running / done-mock / failed`，文案註明「尚未實作實際相機飛行」 | 工具狀態測試 |
| P1 | 「真實尺度」使用 sqrt／log 並非真實比例 | 改名「比例模式」，文案「壓縮比例（Mock，非真實天文比例）」；頁面不再出現「真實尺度」 | E09 |
| P1 | 時間狀態／倍率／ARIA 不同步 | 單一狀態來源；移除 `aria-pressed` 與文字同時變動的反模式，改用 `aria-label` | E08 |
| P1 | 拖曳起點與最後座標混用、拖曳誤判點擊 | 分離 start／last；5px 門檻 | 拖曳測試 |
| P1 | 未處理 pointercancel | 處理 `pointercancel`／`lostpointercapture` | pointercancel 測試 |
| P1 | 縮放未全面限制 | `setZoom()` 統一 clamp 0.4–4（滾輪、鍵盤、飛往） | 縮放測試 |
| P1 | 減少動態效果無實效 | 自動軌道動畫尊重系統偏好與設定開關；CSS 轉場停用 | 2 個 reduced-motion 測試 |
| P2 | 列表重繪遺失焦點 | 列表只建立一次，之後僅更新屬性；加入方向鍵移動 | 焦點保留測試 |
| P2 | 搜尋清空後 ARIA 殘留 | `closeResults()` 重設 `aria-expanded`／`aria-activedescendant` | E06 |
| P2 | `/` 快捷鍵干擾 | 排除 input／textarea／select／contenteditable／開啟中的 dialog／修飾鍵 | E07 |
| P2 | 焦點環（date 欄） | 對 input／select 的 `:focus` 也顯示；日曆圖示另設樣式 | E12 |
| 其他 | Edge 的 favicon 404 console error | 加入 `data:` favicon | Edge E01 |

**未採納／保留**：無。尚未解決事項見 `TEST_RESULTS.md`「限制」。
