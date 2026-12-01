# 整合交接（D → A / B / C）

狀態：Phase 0 原型，**全部為 Mock**，位於 `ui-design/`，不含任何正式架構。以下「假設」皆未與 A／B／C 確認。

## 1. 可直接沿用
- `prototype/tokens.css`：色彩、字體、間距、圓角、焦點環、版面尺寸（可轉為框架主題變數）。
- `docs/UI_SPEC_PHASE0.md`：線框、流程、元件清單、無障礙與響應式規範。
- 互動／ARIA 模式：combobox 搜尋、listbox 列表、tablist 模式切換、log＋status 的 AI 對話與工具狀態、modal dialog 設定。
- `e2e/`：Playwright 測試（選擇器依賴原型 DOM，移植後需改寫選擇器，建議改用 `data-testid`／role）。

## 2. 元件與責任邊界
| 元件 | D 負責 | 依賴 |
|---|---|---|
| TopBar／SearchCombobox／DatePicker／Settings | UI 與鍵盤行為 | 資料清單（C）、日期設定（場景 API） |
| BodyList／InfoPanel | UI、空／載入／錯誤狀態 | 天體資料（C） |
| StageOverlay／Hint／CoordReadout | UI | 場景狀態（B） |
| TimeControls／ScaleToggle／FlySpeed | UI | 場景控制 API（B） |
| AiChat（訊息／工具／來源／建議） | UI 與安全渲染 | AI 事件串流（A）、RAG 來源（C） |
| 3D 渲染、天文運算、AI Agent、RAG | **不屬於 D** | — |

## 3. 場景控制介面假設（B/A 確認）
`selectBody(id)`、`flyTo(id, {speed})`、`setTimeRate(n)`、`setPlaying(bool)`、`setDate(Date)`、`setScaleMode('display' | 'physical')`、`setMode('space' | 'surface')`。
事件：`onSelect(id)`、`onCameraChange({position, target, zoom})`、`onLoadState('loading'|'ready'|'error')`。
UI 不假設相機一定到達：`flyTo` 需回傳 Promise 或事件（started / arrived / failed）以驅動工具狀態。

## 4. 天文資料介面假設（C 確認）
`Body { id, nameZh, nameEn, type, radiusKm, distanceFromSunAU, color?, source }`；清單與詳情需有載入／空／錯誤三態與資料來源欄位。原型的 `MOCK_BODIES` 數值僅示意。物理尺度需由 B／C 定義後 UI 才能標示「真實比例」。

## 5. AI 事件格式假設（A 確認）
```
message  { role, text, sources?: [{title, url}] }        // 一律當純文字渲染
toolCall { id, name, args, status: 'running'|'succeeded'|'failed', error? }
```
UI 規則：所有欄位視為不可信，以文字渲染；`succeeded` 才顯示「完成」，並由實際地圖結果決定文案；錯誤顯示服務中斷提示與重試。

## 6. 待 A 確認的決策
1. 前端框架與目錄結構、狀態管理方式、測試工具（沿用 Playwright？）。
2. 是否建立 `development/all`；PR 規範。
3. i18n 方案（目前只有繁中字串，硬編碼於原型）。
4. 場景控制 API 與 AI 事件格式（上列假設是否可行）。
5. 是否允許 UI 層加入依賴（目前測試依賴僅限 `ui-design/`）。

## 7. 移植方式
1. A 公布框架後，從 `feature/ui-p0` rebase／重新分支。
2. tokens.css → 框架主題；每個元件依「元件清單」逐一重寫為框架元件，保留 ARIA／鍵盤行為與 `el()` 式安全渲染原則。
3. Mock 以介面隔離（Mock 場景／資料／AI adapter），正式模組完成後替換，不改 UI。
4. 將 e2e 選擇器遷移並保留回歸案例（XSS、目的地解析、拖曳、reduced-motion 等）。

## 8. 尚未完成的正式功能
正式 3D 場景、真實天文資料、真實相機飛行、日期與飛行速度連動、地表／登陸模式、AI Agent 與 RAG 串接、英文語系、Phase 1–4 全部正式介面。
