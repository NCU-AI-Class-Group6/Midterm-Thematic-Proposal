// UI 原型互動（Mock 場景：2D canvas 僅示意，非 3D 引擎）
const $ = (s) => document.querySelector(s);
const bodies = window.MOCK_BODIES;
const state = { sel: null, playing: true, rate: 1, real: false, mode: "space", angle: 0, zoom: 1, speed: 3 };
const RATES = [-100, -10, -1, 0, 1, 10, 100, 1000];

/* 天體列表 */
const list = $("#bodies");
function renderList() {
  list.innerHTML = "";
  bodies.forEach((b) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option"); li.tabIndex = 0; li.dataset.id = b.id;
    li.setAttribute("aria-selected", state.sel?.id === b.id);
    li.innerHTML = `<span class="dot" style="background:${b.color}"></span><span>${b.zh} <small class="state">${b.en}</small></span>`;
    li.onclick = () => select(b.id);
    li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(b.id); } };
    list.append(li);
  });
}
function select(id) {
  state.sel = bodies.find((b) => b.id === id) || null;
  renderList(); renderInfo();
  $("#goto").disabled = !state.sel;
  $("#hint").hidden = true;
}
function renderInfo() {
  const b = state.sel, el = $("#info");
  if (!b) { el.className = "state"; el.textContent = "尚未選取天體。請從左側列表或場景點選。"; return; }
  el.className = "";
  el.innerHTML = `<h3>${b.zh} <small class="state">${b.en}</small></h3>
  <dl><dt>類型</dt><dd>${b.type}</dd><dt>半徑</dt><dd>${b.radiusKm.toLocaleString()} km</dd><dt>距太陽</dt><dd>${b.distAU} AU</dd></dl>`;
}

/* 搜尋 combobox */
const q = $("#q"), res = $("#results");
let active = -1, hits = [];
function search() {
  const k = q.value.trim().toLowerCase();
  hits = k ? bodies.filter((b) => b.zh.includes(k) || b.en.toLowerCase().includes(k)) : [];
  res.innerHTML = ""; active = -1;
  res.hidden = !k; q.setAttribute("aria-expanded", !!k);
  if (k && !hits.length) res.innerHTML = `<li role="option" aria-disabled="true">找不到「${k}」</li>`;
  hits.forEach((b, i) => {
    const li = document.createElement("li"); li.setAttribute("role", "option"); li.id = "r" + i; li.textContent = `${b.zh} ${b.en}`;
    li.onclick = () => pick(b); res.append(li);
  });
}
function pick(b) { select(b.id); q.value = ""; search(); }
q.oninput = search;
q.onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); if (!hits.length) return;
    active = (active + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
    [...res.children].forEach((c, i) => c.setAttribute("aria-selected", i === active));
    q.setAttribute("aria-activedescendant", "r" + active);
  } else if (e.key === "Enter" && hits.length) pick(hits[Math.max(active, 0)]);
  else if (e.key === "Escape") { q.value = ""; search(); }
};
addEventListener("keydown", (e) => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); q.focus(); } });

/* 模式、時間、尺度、飛行 */
document.querySelectorAll("[data-mode]").forEach((t) => (t.onclick = () => {
  state.mode = t.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-selected", x === t));
  $("#hint").textContent = state.mode === "surface" ? "地表模式（Mock，Phase 4 實作）" : "拖曳旋轉 · 滾輪縮放 · 點選天體";
  $("#hint").hidden = false;
}));
function rate() { const r = RATES[state.ri]; $("#t-rate").textContent = (state.playing ? r : 0) + "×"; }
state.ri = RATES.indexOf(1);
$("#t-fast").onclick = () => { state.ri = Math.min(state.ri + 1, RATES.length - 1); state.playing = true; $("#t-play").textContent = "⏸"; rate(); };
$("#t-slow").onclick = () => { state.ri = Math.max(state.ri - 1, 0); state.playing = true; $("#t-play").textContent = "⏸"; rate(); };
$("#t-play").onclick = (e) => { state.playing = !state.playing; e.currentTarget.setAttribute("aria-pressed", !state.playing); e.currentTarget.textContent = state.playing ? "⏸" : "▶"; rate(); };
$("#scale").onclick = (e) => { state.real = !state.real; e.currentTarget.setAttribute("aria-pressed", state.real); e.currentTarget.textContent = state.real ? "真實尺度" : "展示尺度"; };
$("#speed").oninput = (e) => (state.speed = +e.target.value);
$("#goto").onclick = () => { if (state.sel) { state.zoom = 2.2; chatTool("flyTo", { target: state.sel.id }); } };

/* 設定 */
$("#btn-settings").onclick = () => $("#settings").showModal();
$("#reduce").onchange = (e) => document.documentElement.style.setProperty("--dur", e.target.checked ? "0ms" : "150ms");

/* AI Mock：顯示工具指令與結果 */
const chat = $("#chat");
function add(cls, html) { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; chat.append(d); chat.scrollTop = 1e9; return d; }
function chatTool(name, args) {
  const t = add("tool", `▶ ${name}(${JSON.stringify(args)}) 執行中…`);
  setTimeout(() => { t.className = "tool done"; t.textContent = `✔ ${name}(${JSON.stringify(args)}) 完成`; }, 700);
}
function ask(text) {
  add("msg user", text.replace(/</g, "&lt;"));
  const r = window.MOCK_AI.reply(text, state.sel);
  setTimeout(() => {
    if (r.tool) { chatTool(r.tool.name, r.tool.args); select(r.tool.args.target); }
    add("msg", r.text + (r.sources ? r.sources.map((s) => `<span class="src">📎 ${s}</span>`).join("") : ""));
  }, 300);
}
$("#chat-form").onsubmit = (e) => { e.preventDefault(); const v = $("#chat-in").value.trim(); if (v) { ask(v); $("#chat-in").value = ""; } };
window.MOCK_AI.suggestions.forEach((s) => { const b = document.createElement("button"); b.type = "button"; b.textContent = s; b.onclick = () => ask(s); $("#chips").append(b); });

/* Mock 場景（canvas 2D，示意軌道圖） */
const cv = $("#canvas"), cx = cv.getContext("2d");
function fit() { cv.width = cv.clientWidth * devicePixelRatio; cv.height = cv.clientHeight * devicePixelRatio; }
addEventListener("resize", fit);
let drag = null, last = performance.now();
cv.onpointerdown = (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); };
cv.onpointerup = (e) => { if (Math.abs(e.clientX - drag) < 4) hitTest(e); drag = null; };
cv.onpointermove = (e) => { if (drag != null) { state.angle += (e.clientX - drag) * 0.005; drag = e.clientX; } };
cv.onwheel = (e) => { e.preventDefault(); state.zoom = Math.min(4, Math.max(.4, state.zoom * (e.deltaY < 0 ? 1.1 : .9))); };
cv.tabIndex = -1;
$("#stage").onkeydown = (e) => { if (e.key === "ArrowLeft") state.angle -= .1; if (e.key === "ArrowRight") state.angle += .1; if (e.key === "+") state.zoom *= 1.1; if (e.key === "-") state.zoom *= .9; };
let pos = [];
function hitTest(e) {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * devicePixelRatio, y = (e.clientY - r.top) * devicePixelRatio;
  const h = pos.find((p) => Math.hypot(p.x - x, p.y - y) < p.r + 8 * devicePixelRatio);
  if (h) select(h.id);
}
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  if (state.playing) state.angle += dt * 0.15 * (RATES[state.ri] > 0 ? Math.log10(1 + RATES[state.ri]) : RATES[state.ri] < 0 ? -1 : 0);
  const W = cv.width, H = cv.height, d = devicePixelRatio;
  cx.clearRect(0, 0, W, H); pos = [];
  const max = Math.min(W, H) / 2 * 0.9 * state.zoom;
  bodies.forEach((b, i) => {
    const orbit = b.distAU === 0 ? 0 : (state.real ? Math.sqrt(b.distAU) * .3 : (i / (bodies.length - 1))) * max;
    if (orbit) { cx.strokeStyle = "#25304a"; cx.beginPath(); cx.ellipse(W / 2, H / 2, orbit, orbit * .45, 0, 0, 7); cx.stroke(); }
    const a = state.angle * (1.5 / (1 + i * .35)) + i * 1.7;
    const x = W / 2 + Math.cos(a) * orbit, y = H / 2 + Math.sin(a) * orbit * .45;
    const r = (b.id === "sun" ? 14 : state.real ? 2 + Math.log10(b.radiusKm) : 4 + Math.log10(b.radiusKm) * 1.5) * d;
    cx.fillStyle = b.color; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
    if (state.sel?.id === b.id) { cx.strokeStyle = "#ffb703"; cx.lineWidth = 2 * d; cx.beginPath(); cx.arc(x, y, r + 6 * d, 0, 7); cx.stroke(); cx.lineWidth = 1; }
    cx.fillStyle = "#9aa8c4"; cx.font = `${12 * d}px sans-serif`; cx.fillText(b.zh, x + r + 4 * d, y + 4 * d);
    pos.push({ id: b.id, x, y, r });
  });
  $("#coord").textContent = `相機：方位 ${(state.angle % 6.283).toFixed(2)} rad · 縮放 ${state.zoom.toFixed(2)}× · ${state.real ? "真實" : "展示"}尺度（Mock）`;
  requestAnimationFrame(frame);
}

/* 載入／錯誤狀態示範：?state=error 觸發錯誤 */
const forceErr = new URLSearchParams(location.search).get("state") === "error";
renderList(); fit();
setTimeout(() => {
  $("#loading").hidden = true;
  if (forceErr) $("#error").hidden = false;
}, 600);
$("#retry").onclick = () => { $("#error").hidden = true; };
requestAnimationFrame(frame);
