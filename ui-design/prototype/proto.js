// UI 原型互動 — 全為 Mock。場景為 2D canvas 示意，非 3D 引擎。
// 安全規則：不使用 innerHTML / 字串插值組 HTML；所有文字以 textContent 渲染。
const $ = (s) => document.querySelector(s);
const bodies = window.MOCK_BODIES;

/** 安全建立 DOM 元素：children 只接受字串（以文字節點渲染）或 Node。 */
function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...children);
  return n;
}

const ZOOM_MIN = 0.4, ZOOM_MAX = 4;
const RATES = [-100, -10, -1, 1, 10, 100, 1000];
const mq = matchMedia("(prefers-reduced-motion: reduce)");
const state = { sel: null, playing: true, ri: RATES.indexOf(1), scaleMode: "display", mode: "space",
  angle: 0, zoom: 1, speed: 3, reduce: mq.matches };
const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
const setZoom = (z) => { state.zoom = clampZoom(z); };

/* ---------- 天體列表（建立一次，之後只更新屬性，保留焦點） ---------- */
const list = $("#bodies");
bodies.forEach((b) => {
  const li = el("li", { role: "option", tabindex: "0", "data-id": b.id, "aria-selected": "false" },
    el("span", { class: "dot", style: `background:${b.color}`, "aria-hidden": "true" }),
    el("span", {}, b.zh + " ", el("small", { class: "state", text: b.en })));
  li.onclick = () => select(b.id);
  li.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(b.id); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = [...list.children], i = items.indexOf(li) + (e.key === "ArrowDown" ? 1 : -1);
      items[(i + items.length) % items.length].focus();
    }
  };
  list.append(li);
});
function select(id) {
  state.sel = bodies.find((b) => b.id === id) || null;
  [...list.children].forEach((li) => li.setAttribute("aria-selected", String(li.dataset.id === state.sel?.id)));
  renderInfo();
  $("#goto").disabled = !state.sel;
  $("#hint").hidden = true;
}
function renderInfo() {
  const b = state.sel, box = $("#info");
  box.replaceChildren();
  if (!b) { box.className = "state"; box.textContent = "尚未選取天體。請從左側列表或場景點選。"; return; }
  box.className = "";
  const row = (k, v) => [el("dt", { text: k }), el("dd", { text: v })];
  box.append(el("h3", {}, b.zh + " ", el("small", { class: "state", text: b.en })),
    el("dl", {}, ...row("類型", b.type), ...row("半徑", b.radiusKm.toLocaleString() + " km"), ...row("距太陽", b.distAU + " AU")));
}

/* ---------- 搜尋 combobox ---------- */
const q = $("#q"), res = $("#results");
let active = -1, hits = [];
function closeResults() {
  res.replaceChildren(); res.hidden = true; hits = []; active = -1;
  q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant");
}
function search() {
  const k = q.value.trim().toLowerCase();
  closeResults();
  if (!k) return;
  hits = bodies.filter((b) => b.zh.includes(k) || b.en.toLowerCase().includes(k));
  res.hidden = false; q.setAttribute("aria-expanded", "true");
  if (!hits.length) res.append(el("li", { role: "option", "aria-disabled": "true", text: `找不到「${q.value.trim()}」` }));
  hits.forEach((b, i) => {
    const li = el("li", { role: "option", id: "r" + i, "aria-selected": "false", text: `${b.zh} ${b.en}` });
    li.onclick = () => pick(b);
    res.append(li);
  });
}
function pick(b) { select(b.id); q.value = ""; closeResults(); }
q.oninput = search;
q.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!hits.length) return;
    active = (active + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
    [...res.children].forEach((c, i) => c.setAttribute("aria-selected", String(i === active)));
    q.setAttribute("aria-activedescendant", "r" + active);
  } else if (e.key === "Enter") { e.preventDefault(); if (hits.length) pick(hits[Math.max(active, 0)]); }
  else if (e.key === "Escape") { q.value = ""; closeResults(); }
};
addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  const t = e.target;
  if (t.closest?.("input, textarea, select, [contenteditable], dialog[open]")) return;
  e.preventDefault(); q.focus();
});

/* ---------- 模式 ---------- */
document.querySelectorAll("[data-mode]").forEach((t) => (t.onclick = () => {
  state.mode = t.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
  $("#hint").textContent = state.mode === "surface" ? "地表模式（Mock，Phase 4 才實作）" : "拖曳旋轉 · 滾輪縮放 · 點選天體 · 方向鍵微調視角";
  $("#hint").hidden = false;
}));

/* ---------- 時間（單一事實來源：state.playing + state.ri） ---------- */
function renderTime() {
  const r = RATES[state.ri];
  $("#t-rate").textContent = state.playing ? `${r}×` : `已暫停（${r}×）`;
  const p = $("#t-play");
  p.textContent = state.playing ? "⏸" : "▶";
  p.setAttribute("aria-label", state.playing ? "暫停" : "播放");
  $("#t-slow").disabled = state.ri === 0;
  $("#t-fast").disabled = state.ri === RATES.length - 1;
}
$("#t-fast").onclick = () => { state.ri = Math.min(state.ri + 1, RATES.length - 1); renderTime(); };
$("#t-slow").onclick = () => { state.ri = Math.max(state.ri - 1, 0); renderTime(); };
$("#t-play").onclick = () => { state.playing = !state.playing; renderTime(); };
renderTime();

/* ---------- 比例模式（Mock，非真實天文比例） ---------- */
function renderScale() {
  const real = state.scaleMode === "mock-ratio";
  $("#scale").setAttribute("aria-pressed", String(real));
  $("#scale-state").textContent = real ? "壓縮比例（Mock，非真實天文比例）" : "展示尺度（Mock）";
}
$("#scale").onclick = () => { state.scaleMode = state.scaleMode === "display" ? "mock-ratio" : "display"; renderScale(); };
renderScale();
$("#speed").oninput = (e) => (state.speed = +e.target.value);

/* ---------- 設定 ---------- */
const dlg = $("#settings");
$("#btn-settings").onclick = () => dlg.showModal();
$("#reduce").checked = state.reduce;
$("#reduce").onchange = (e) => applyReduce(e.target.checked);
mq.onchange = (e) => { $("#reduce").checked = e.matches; applyReduce(e.matches); };
function applyReduce(v) {
  state.reduce = v;
  document.documentElement.toggleAttribute("data-reduce-motion", v);
}
applyReduce(state.reduce);

/* ---------- AI Mock：目的地解析 + 工具狀態 ---------- */
const chat = $("#chat");
function add(node) { chat.append(node); chat.scrollTop = chat.scrollHeight; return node; }
function msg(text, sources = [], cls = "msg") {
  return add(el("div", { class: cls }, text, ...sources.map((s) => el("span", { class: "src", text: "📎 " + s }))));
}
const toolLabel = (t) => `flyTo(${JSON.stringify(t.args)})`;
/** 工具狀態：running | done-mock | failed。完成 ≠ 真的飛行；Phase 0 無相機。 */
function runTool(t, onSuccess) {
  const node = add(el("div", { class: "tool", "data-status": "running", role: "status" }));
  const set = (status, text) => { node.dataset.status = status; node.className = "tool " + status; node.textContent = text; };
  set("running", `⏳ Mock 指令 ${toolLabel(t)} 執行中…`);
  setTimeout(() => {
    const target = bodies.find((b) => b.id === t.args.target);
    if (!target) { set("failed", `✖ Mock 指令 ${toolLabel(t)} 失敗：找不到目標天體`); return; }
    onSuccess(target);
    set("done-mock", `✔ 已完成 Mock 選取 ${target.zh}；尚未實作實際相機飛行`);
  }, 600);
}
function flyTo(id) { runTool({ name: "flyTo", args: { target: id } }, (b) => select(b.id)); }

const normalize = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const findBody = (s) => { const n = normalize(s); return bodies.find((b) => n.includes(b.zh) || n.includes(b.en.toLowerCase())); };
const FLY = /(飛到|飛往|前往|帶我(?:飛)?(?:到|去)|fly to|go to|take me to|navigate to)\s*(.*)$/i;
const SELECTED = /(目前選取|已選取|選取的|這顆|這個天體|selected|current(?:ly)?|this (?:body|planet))/i;
/** 回傳 {kind:'fly'|'fly-selected'|'ambiguous'|'unknown'|'chat'} */
function parseIntent(text) {
  const m = text.match(FLY);
  if (!m) return /飛|fly/i.test(text) ? { kind: "ambiguous" } : { kind: "chat" };
  const phrase = m[2].trim();
  if (!phrase) return { kind: "ambiguous" };
  if (SELECTED.test(phrase)) return state.sel ? { kind: "fly-selected", body: state.sel } : { kind: "ambiguous", reason: "no-selection" };
  const b = findBody(phrase);
  return b ? { kind: "fly", body: b } : { kind: "unknown", phrase };
}
function ask(text) {
  msg(text, [], "msg user");
  const it = parseIntent(text);
  setTimeout(() => {
    if (it.kind === "fly") { msg(`（Mock）好的，飛往指定天體：${it.body.zh}。`); flyTo(it.body.id); }
    else if (it.kind === "fly-selected") { msg(`（Mock）飛往目前選取的天體：${it.body.zh}。`); flyTo(it.body.id); }
    else if (it.kind === "unknown") msg(`（Mock）無法辨識目的地「${it.phrase}」，未執行任何指令。目前支援：${bodies.map((b) => b.zh).join("、")}。`);
    else if (it.kind === "ambiguous") msg(it.reason === "no-selection" ? "（Mock）目前沒有選取任何天體，未執行任何指令。請指定目的地。" : "（Mock）請指定要前往的天體（例：帶我飛到火星），未執行任何指令。");
    else msg(`（Mock 回答）關於「${text}」：這是示意文字，正式回答由 A 的 AI Agent 與 C 的 RAG 提供。`, ["Mock 來源：NASA Solar System Exploration（示意）"]);
  }, 200);
}
$("#chat-form").onsubmit = (e) => { e.preventDefault(); const v = $("#chat-in").value.trim(); if (v) { ask(v); $("#chat-in").value = ""; } };
window.MOCK_AI.suggestions.forEach((s) => $("#chips").append(el("button", { type: "button", text: s, onclick: () => ask(s) })));
$("#goto").onclick = () => { if (state.sel) { setZoom(2.2); flyTo(state.sel.id); } };

/* ---------- Mock 場景 ---------- */
const cv = $("#canvas"), cx = cv.getContext("2d");
function fit() { cv.width = Math.max(1, cv.clientWidth * devicePixelRatio); cv.height = Math.max(1, cv.clientHeight * devicePixelRatio); }
addEventListener("resize", fit);
const DRAG_THRESHOLD = 5; // CSS px
let ptr = null; // {id,startX,startY,lastX,moved}
cv.onpointerdown = (e) => { ptr = { id: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, moved: false }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = (e) => {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (!ptr.moved && Math.hypot(e.clientX - ptr.startX, e.clientY - ptr.startY) > DRAG_THRESHOLD) ptr.moved = true;
  if (ptr.moved) { state.angle += (e.clientX - ptr.lastX) * 0.005; }
  ptr.lastX = e.clientX;
};
cv.onpointerup = (e) => { if (ptr && e.pointerId === ptr.id && !ptr.moved) hitTest(e); ptr = null; };
cv.onpointercancel = () => { ptr = null; };
cv.onlostpointercapture = () => { ptr = null; };
cv.onwheel = (e) => { e.preventDefault(); setZoom(state.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); };
$("#stage").onkeydown = (e) => {
  if (e.target.closest("button, input, select")) return;
  if (e.key === "ArrowLeft") state.angle -= 0.1;
  else if (e.key === "ArrowRight") state.angle += 0.1;
  else if (e.key === "+" || e.key === "=") setZoom(state.zoom * 1.1);
  else if (e.key === "-") setZoom(state.zoom * 0.9);
};
let pos = [];
function hitTest(e) {
  const r = cv.getBoundingClientRect(), d = devicePixelRatio;
  const x = (e.clientX - r.left) * d, y = (e.clientY - r.top) * d;
  const h = pos.find((p) => Math.hypot(p.x - x, p.y - y) < p.r + 8 * d);
  if (h) select(h.id);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const r = RATES[state.ri];
  const animating = state.playing && !state.reduce; // reduced-motion：停止自動軌道動畫
  if (animating) state.angle += dt * 0.15 * Math.sign(r) * Math.log10(1 + Math.abs(r));
  cv.dataset.animating = String(animating);
  cv.dataset.zoom = state.zoom.toFixed(3);
  cv.dataset.angle = state.angle.toFixed(3);
  const W = cv.width, H = cv.height, d = devicePixelRatio;
  cx.clearRect(0, 0, W, H); pos = [];
  const max = (Math.min(W, H) / 2) * 0.9 * state.zoom;
  const compressed = state.scaleMode === "mock-ratio"; // 僅為示意的壓縮曲線，非真實比例
  bodies.forEach((b, i) => {
    const orbit = b.distAU === 0 ? 0 : (compressed ? Math.sqrt(b.distAU / 9.58) : i / (bodies.length - 1)) * max;
    if (orbit) { cx.strokeStyle = "#25304a"; cx.beginPath(); cx.ellipse(W / 2, H / 2, orbit, orbit * 0.45, 0, 0, 7); cx.stroke(); }
    const a = state.angle * (1.5 / (1 + i * 0.35)) + i * 1.7;
    const x = W / 2 + Math.cos(a) * orbit, y = H / 2 + Math.sin(a) * orbit * 0.45;
    const rad = (b.id === "sun" ? 14 : 4 + Math.log10(b.radiusKm) * 1.5) * d;
    cx.fillStyle = b.color; cx.beginPath(); cx.arc(x, y, rad, 0, 7); cx.fill();
    if (state.sel?.id === b.id) { cx.strokeStyle = "#ffb703"; cx.lineWidth = 2 * d; cx.beginPath(); cx.arc(x, y, rad + 6 * d, 0, 7); cx.stroke(); cx.lineWidth = 1; }
    cx.fillStyle = "#9aa8c4"; cx.font = `${12 * d}px sans-serif`; cx.fillText(b.zh, x + rad + 4 * d, y + 4 * d);
    pos.push({ id: b.id, x, y, r: rad });
  });
  $("#coord").textContent = `相機（Mock）：方位 ${(state.angle % 6.283).toFixed(2)} rad · 縮放 ${state.zoom.toFixed(2)}×`;
  requestAnimationFrame(frame);
}

/* ---------- 載入／錯誤狀態：?state=error ---------- */
const forceErr = new URLSearchParams(location.search).get("state") === "error";
fit();
setTimeout(() => { $("#loading").hidden = true; if (forceErr) $("#error").hidden = false; }, 600);
$("#retry").onclick = () => { $("#error").hidden = true; };
requestAnimationFrame(frame);
