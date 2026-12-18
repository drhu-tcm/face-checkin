// 回診實照比較：自動對齊雙眼＋手動微調＋並排／滑桿。照片只在本機處理，不上傳。
const W = 600, EYE_Y = 255, EYE_GAP = 150;
const $ = id => document.getElementById(id);
const state = {
  old: {src:"", img:null, base:null, adj:null, auto:false},
  new: {src:"", img:null, base:null, adj:null, auto:false}
};
let view = "side", cut = 50, editing = "new", faceapi = null, loading = null;
const freshAdj = () => ({dx:0, dy:0, z:1, r:0});

function loadModels() {
  if (!loading) loading = (async () => {
    faceapi = await import("./vendor/face-api.esm.js");
    await faceapi.nets.tinyFaceDetector.loadFromUri("vendor/models");
    await faceapi.nets.faceLandmark68Net.loadFromUri("vendor/models");
  })();
  return loading;
}
const avg = pts => ({x:pts.reduce((s,p)=>s+p.x,0)/pts.length, y:pts.reduce((s,p)=>s+p.y,0)/pts.length});

async function detect(img) {
  try {
    await loadModels();
    const r = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({inputSize:416, scoreThreshold:0.35})).withFaceLandmarks();
    if (!r) return null;
    const a = avg(r.landmarks.getLeftEye()), b = avg(r.landmarks.getRightEye());
    const [L, R] = a.x < b.x ? [a, b] : [b, a];
    const dist = Math.hypot(R.x - L.x, R.y - L.y);
    if (dist < 8) return null;
    const nose = r.landmarks.getNose()[6], mid = {x:(L.x+R.x)/2, y:(L.y+R.y)/2}, jaw = r.landmarks.getJawOutline();
    const jawL = Math.abs(mid.x - jaw[0].x) / dist, jawR = Math.abs(jaw[16].x - mid.x) / dist;
    // 正值＝臉轉向畫面右側：鼻尖偏右、右側下顎線變短
    const yaw = (nose.x - mid.x) / dist + 0.25 * (jawL - jawR);
    return {cx:mid.x, cy:mid.y, angle:Math.atan2(R.y-L.y, R.x-L.x), scale:EYE_GAP/dist, yaw};
  } catch { return null; }
}
function mirrorImage(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d"); ctx.translate(c.width, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0);
  return c;
}
function toggleFlip(key) {
  const s = state[key]; if (!s.img) return;
  s.flip = !s.flip;
  s.img = s.flip ? (s.flipped ||= mirrorImage(s.orig)) : s.orig;
  const w = s.orig.naturalWidth;
  s.base = {...s.base, cx:w - s.base.cx, angle:-s.base.angle, yaw:s.base.yaw == null ? null : -s.base.yaw};
  if (s.adj) { s.adj.dx = -s.adj.dx; s.adj.r = -s.adj.r; }
  markFlip(); render();
}
function markFlip() {
  $("cv-old").parentElement.classList.toggle("mirrored", !!state.old.flip);
  $("cv-new").parentElement.classList.toggle("mirrored", !!state.new.flip);
  $("fu-slide").classList.toggle("old-mirrored", !!state.old.flip);
  $("fu-slide").classList.toggle("new-mirrored", !!state.new.flip);
}
function checkOpposite() {
  const o = state.old.base, n = state.new.base;
  const show = state.old.auto && state.new.auto && !state.old.flip && !state.new.flip && !flipAnswered
    && o.yaw != null && n.yaw != null && o.yaw * n.yaw < 0 && Math.min(Math.abs(o.yaw), Math.abs(n.yaw)) > 0.07;
  $("fu-flip").hidden = !show;
}
let flipAnswered = false;
function fallback(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  return {cx:w/2, cy:h*0.42, angle:0, scale:(W*0.62)/Math.min(w, h*0.75)};
}
function draw(canvas, s) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e4e9df"; ctx.fillRect(0,0,W,W);
  if (!s.img || !s.base) return;
  const b = s.base, a = s.adj;
  ctx.save();
  ctx.translate(W/2 + a.dx, EYE_Y + a.dy);
  ctx.rotate(-b.angle + a.r);
  ctx.scale(b.scale * a.z, b.scale * a.z);
  ctx.translate(-b.cx, -b.cy);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(s.img, 0, 0);
  ctx.restore();
}
function render() {
  for (const [id, k] of [["cv-old","old"],["cv-new","new"],["cv-old2","old"],["cv-new2","new"]]) draw($(id), state[k]);
  $("fu-slide").style.setProperty("--cut", cut + "%");
  if (!$("fu-adj").hidden) drawAdjust();
}
function drawAdjust() {
  const c = $("cv-adj"), ctx = c.getContext("2d");
  draw(c, state[editing]);
  const other = state[editing === "new" ? "old" : "new"];
  if ($("fu-ghost").checked && other.img) {
    const t = document.createElement("canvas"); t.width = t.height = W; draw(t, other);
    ctx.globalAlpha = .42; ctx.drawImage(t, 0, 0); ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.setLineDash([10,8]);
  ctx.beginPath(); ctx.moveTo(0, EYE_Y); ctx.lineTo(W, EYE_Y); ctx.moveTo(W/2, 0); ctx.lineTo(W/2, W); ctx.stroke();
  ctx.setLineDash([]); ctx.strokeStyle = "#1fd27a"; ctx.lineWidth = 3;
  for (const x of [W/2 - EYE_GAP/2, W/2 + EYE_GAP/2]) { ctx.beginPath(); ctx.arc(x, EYE_Y, 16, 0, Math.PI*2); ctx.stroke(); }
}
function setStatus() {
  const o = state.old, n = state.new;
  if (!o.img || !n.img) return;
  if (o.pending && n.pending && (o.base === null || n.base === null)) return;
  const ok = [o.auto, n.auto];
  $("fu-status").textContent = ok[0] && ok[1] ? "已自動對齊兩張照片的雙眼位置。若不夠準，可按「手動微調」。"
    : "有照片無法自動辨識臉部，請按「手動微調」把雙眼對準綠色圓圈。";
}
function prepare(key, imgEl) {
  const s = state[key], src = imgEl.getAttribute("src") || "";
  if (!src) { Object.assign(s, {src:"", img:null, base:null, adj:null, auto:false, pending:null}); return Promise.resolve(); }
  if (src === s.src && s.pending) return s.pending;
  s.src = src;
  s.pending = load(s, src);
  return s.pending;
}
async function load(s, src) {
  const img = new Image(); img.src = src; await img.decode();
  if (s.src !== src) return;
  s.img = img; s.orig = img; s.flipped = null; s.flip = false; flipAnswered = false; markFlip();
  s.adj = freshAdj(); s.base = fallback(img); s.auto = false;
  render();
  const d = await detect(img);
  if (s.src !== src) return;
  if (d) { s.base = d; s.auto = true; }
  render();
}
let waitToken = 0;
function setStep(i) {
  [...document.querySelectorAll("#fu-wait li")].forEach((li, n) => { li.className = n < i ? "done" : n === i ? "active" : ""; });
}
function showWait(on) {
  $("fu-wait").hidden = !on;
  for (const id of ["fu-main"]) $(id).classList.toggle("fu-waiting", on);
}
function refresh() {
  if ($("follow-swipe-box").hidden) return;
  const needs = ["old","new"].some(k => (($(k === "old" ? "follow-old" : "follow-new").getAttribute("src")) || "") !== state[k].src);
  const token = ++waitToken;
  if (needs) {
    showWait(true); setStep(0); $("fu-status").textContent = "";
    loadModels().catch(() => {}).finally(() => { if (token === waitToken) setStep(1); });
  }
  Promise.all([prepare("old", $("follow-old")), prepare("new", $("follow-new"))]).then(() => {
    if (token !== waitToken) return;
    render();
    if (!needs) { setStatus(); return; }
    setStep(2);
    setTimeout(() => { if (token !== waitToken) return; setStep(3); setTimeout(() => { if (token === waitToken) { showWait(false); setStatus(); checkOpposite(); } }, 450); }, 350);
  });
}
function setView(v) {
  view = v;
  $("fu-side").hidden = v !== "side"; $("fu-slide").hidden = v !== "slide";
  for (const b of document.querySelectorAll("#fu-views button")) b.setAttribute("aria-pressed", String(b.dataset.v === v));
  render();
}
function setCutFromEvent(e) {
  const r = $("fu-slide").getBoundingClientRect();
  cut = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
  render();
}
function setEditing(k) {
  editing = k;
  for (const b of document.querySelectorAll("#fu-which button")) b.setAttribute("aria-pressed", String(b.dataset.k === k));
  drawAdjust();
}
export function initAlign() {
  setView("side");
  for (const b of document.querySelectorAll("#fu-views button")) b.addEventListener("click", () => setView(b.dataset.v));
  const stage = $("fu-slide");
  let dragging = null;
  stage.addEventListener("pointerdown", e => { dragging = e.pointerId; stage.setPointerCapture(e.pointerId); setCutFromEvent(e); });
  stage.addEventListener("pointermove", e => { if (dragging === e.pointerId) setCutFromEvent(e); });
  for (const t of ["pointerup","pointercancel"]) stage.addEventListener(t, () => { dragging = null; });
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { cut = Math.max(0, Math.min(100, cut + (e.key === "ArrowLeft" ? -5 : 5))); render(); e.preventDefault(); }
  });
  // manual adjust
  $("fu-adjust").addEventListener("click", () => { $("fu-adj").hidden = false; setEditing(editing); $("fu-adj").scrollIntoView({block:"nearest", behavior:"smooth"}); });
  $("fu-done").addEventListener("click", () => { $("fu-adj").hidden = true; render(); });
  for (const b of document.querySelectorAll("#fu-which button")) b.addEventListener("click", () => setEditing(b.dataset.k));
  $("fu-ghost").addEventListener("change", drawAdjust);
  $("fu-mirror").addEventListener("click", () => toggleFlip(editing));
  $("fu-flip-yes").addEventListener("click", () => { flipAnswered = true; toggleFlip("new"); $("fu-flip").hidden = true;
    $("fu-status").textContent = "已將「本次」照片左右翻轉（鏡像），臉的左右側也會跟著對調，看照片時請留意。"; });
  $("fu-flip-no").addEventListener("click", () => { flipAnswered = true; $("fu-flip").hidden = true; });
  const nudge = {zin:a=>a.z*=1.04, zout:a=>a.z/=1.04, rl:a=>a.r-=0.02, rr:a=>a.r+=0.02, up:a=>a.dy-=6, down:a=>a.dy+=6, left:a=>a.dx-=6, right:a=>a.dx+=6, reset:a=>Object.assign(a, freshAdj())};
  for (const b of document.querySelectorAll("#fu-adj [data-n]")) b.addEventListener("click", () => {
    const s = state[editing]; if (!s.adj) return; nudge[b.dataset.n](s.adj); render();
  });
  const cv = $("cv-adj"), pts = new Map();
  let start = null;
  const snapshot = () => {
    const s = state[editing]; if (!s.adj) return null;
    const p = [...pts.values()];
    const k = W / cv.getBoundingClientRect().width;
    if (p.length === 1) return {mode:1, x:p[0].x, y:p[0].y, dx:s.adj.dx, dy:s.adj.dy, k};
    const [a, b] = p;
    return {mode:2, d:Math.hypot(b.x-a.x, b.y-a.y), ang:Math.atan2(b.y-a.y, b.x-a.x), z:s.adj.z, r:s.adj.r, k};
  };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x:e.clientX, y:e.clientY}); start = snapshot(); });
  cv.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
    const s = state[editing], p = [...pts.values()];
    if (start.mode === 1 && p.length === 1) { s.adj.dx = start.dx + (p[0].x - start.x) * start.k; s.adj.dy = start.dy + (p[0].y - start.y) * start.k; }
    else if (start.mode === 2 && p.length >= 2) {
      const [a, b] = p; s.adj.z = start.z * Math.hypot(b.x-a.x, b.y-a.y) / start.d; s.adj.r = start.r + Math.atan2(b.y-a.y, b.x-a.x) - start.ang;
    }
    render();
  });
  const end = e => { pts.delete(e.pointerId); start = pts.size ? snapshot() : null; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  // react to the existing photo flow
  const mo = new MutationObserver(refresh);
  for (const id of ["follow-old","follow-new"]) mo.observe($(id), {attributes:true, attributeFilter:["src"]});
  mo.observe($("follow-swipe-box"), {attributes:true, attributeFilter:["hidden"]});
  // preload models once the patient opens the comparison
  for (const id of ["first-file","last-file"]) $(id).addEventListener("change", () => loadModels().catch(() => {}), {once:true});
}
