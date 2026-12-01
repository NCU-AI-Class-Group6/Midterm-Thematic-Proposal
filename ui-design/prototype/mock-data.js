// ⚠ MOCK DATA — 僅供 UI 原型驗證互動，非真實天文資料（C 的資料就緒後替換）。
// 數值為粗略示意，不作科學用途。
window.MOCK_BODIES = [
  { id: "sun",     zh: "太陽",   en: "Sun",     color: "#ffcf4a", type: "恆星",   radiusKm: 695700, distAU: 0 },
  { id: "mercury", zh: "水星",   en: "Mercury", color: "#b5a99a", type: "類地行星", radiusKm: 2440,  distAU: 0.39 },
  { id: "venus",   zh: "金星",   en: "Venus",   color: "#e8c27a", type: "類地行星", radiusKm: 6052,  distAU: 0.72 },
  { id: "earth",   zh: "地球",   en: "Earth",   color: "#4a90e2", type: "類地行星", radiusKm: 6371,  distAU: 1.0 },
  { id: "mars",    zh: "火星",   en: "Mars",    color: "#d9593a", type: "類地行星", radiusKm: 3390,  distAU: 1.52 },
  { id: "jupiter", zh: "木星",   en: "Jupiter", color: "#d8b48a", type: "氣態巨行星", radiusKm: 69911, distAU: 5.2 },
  { id: "saturn",  zh: "土星",   en: "Saturn",  color: "#e4cf9a", type: "氣態巨行星", radiusKm: 58232, distAU: 9.58 },
];
window.MOCK_AI = {
  suggestions: ["這顆天體有多大？", "帶我飛到火星", "為什麼火星是紅色的？"],
  reply(q, body) {
    if (/飛|帶我|前往/.test(q)) return { tool: { name: "flyTo", args: { target: body?.id ?? "mars" } }, text: `已開始飛往${body?.zh ?? "火星"}（Mock 執行結果）。` };
    return { text: `（Mock 回答）關於「${q}」：這是示意文字，正式回答由 A 的 AI Agent 與 C 的 RAG 提供。`, sources: ["Mock 來源：NASA Solar System Exploration（示意）"] };
  },
};
