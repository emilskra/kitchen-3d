// The page: options, panel, camera, comparing, sizes.
{
const $ = id => document.getElementById(id), stage = $('stage'), cv = $('gl'), E = Engine;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- options -----------------------------------------------------------------
// edits: changes made to a ready-made option; custom: options the person saved
let S = { cur: 'as-drawn', edits: {}, custom: [], cmp: null, split: .5, eve: false, dims: false };
const KEY = 'kitchen3d.v1', past = [];
const good = s => s && typeof s === 'object' && Array.isArray(s.custom) && s.edits;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (good(s)) S = { ...S, ...s }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const all = () => [...PRESETS.map(p => S.edits[p.id] ? { ...p, ...S.edits[p.id], changed: 1 } : p), ...S.custom.map(o => ({ nook: 'full', ...o }))]; // options saved before the open version existed are full height
// TWIN: compare an option with itself, with the cabinet by the oven the other way round
const TWIN = '~nook', nookName = { full: 'Full height', open: 'Open below' }, twin = () => { const o = cur(), nook = o.nook === 'open' ? 'full' : 'open'; return { ...o, id: TWIN, nook, n: nookName[nook] }; };
const get = id => id === TWIN ? twin() : all().find(o => o.id === id) || all()[0];
const cur = () => get(S.cur), isMine = id => S.custom.some(o => o.id === id);
const mark = () => { past.push(JSON.stringify({ cur: S.cur, edits: S.edits, custom: S.custom })); if (past.length > 80) past.shift(); };

let ready = false, dirty = true, A = null, B = null;
const thumbs = new Set();

function change(to) {
  const o = cur(); if (Object.keys(to).every(k => o[k] === to[k])) return; mark();
  if (isMine(o.id)) Object.assign(S.custom.find(c => c.id === o.id), to);
  else { const e = S.edits[o.id] = { ...S.edits[o.id], ...to }, base = PRESETS.find(p => p.id === o.id); for (const k in e) if (e[k] === base[k]) delete e[k]; if (!Object.keys(e).length) delete S.edits[o.id]; }
  thumbs.add(o.id); note(''); refresh();
}
function choose(id) {
  if (id === S.cur) return; const before = S.cur; S.cur = id; if (S.cmp === id) S.cmp = before; note(''); refresh();
  const L = $('list'), c = L.querySelector('[aria-pressed=true]'); if (c) L.scrollTo({ left: c.offsetLeft - L.offsetLeft - (L.clientWidth - c.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  history.replaceState(null, '', '#' + id);
}
const note = t => { $('note').textContent = t; };

// ---- panel ---------------------------------------------------------------------
$('slots').innerHTML = CHOICES.map((c, i) => `<div data-i="${i}"><h3>${c.n}<span></span></h3><div class="${c.t ? 'sw' : 'seg'}" role="group" aria-label="${c.n}">${
  c.t ? c.of.map(f => `<button type="button" data-k="${c.t}" data-v="${f}" title="${FIN[f].n}" aria-label="${FIN[f].n}" style="background-color:${FIN[f].c || '#999'}"></button>`).join('')
      : Object.entries(c.of).map(([v, n]) => `<button type="button" data-k="${c.l}" data-v="${v}">${n}</button>`).join('')}</div>${c.t === 'tall' ? '<button type="button" class="act" id="same" style="margin-top:10px">Use on all cabinets</button>' : c.l === 'nook' ? '<button type="button" class="act" id="both" style="margin-top:10px"></button>' : ''}</div>`).join('');
$('slots').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'same') { const v = cur().tall; change({ upper: v, base: v, island: v }); } else if (b.id === 'both') { S.cmp = S.cmp === TWIN ? null : TWIN; refresh(); } else change({ [b.dataset.k]: b.dataset.v }); });

function refresh() {
  const o = cur(), mine = isMine(o.id);
  for (const b of $('slots').querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', o[b.dataset.k] === b.dataset.v);
  for (const d of $('slots').children) { const c = CHOICES[d.dataset.i]; if (c.t) d.querySelector('span').textContent = FIN[o[c.t]].n; d.hidden = c.t === 'island' && o.pen === 'none'; }
  for (const b of $('slots').querySelectorAll('[data-v=match],[data-v=paint]')) paintSwatch(b, FIN[b.dataset.v].ref === 'counter' ? o.counter : o.wall);
  $('name').textContent = o.n + (o.changed ? ', changed' : ''); $('name').hidden = mine; $('about').textContent = o.a || ''; $('about').hidden = !o.a;
  $('nameL').hidden = !mine; if (mine && document.activeElement !== $('rename')) $('rename').value = o.n;
  $('save').textContent = mine ? 'Copy as new' : 'Save as new'; $('undo').disabled = !past.length;
  $('reset').hidden = mine; $('reset').disabled = !o.changed; $('del').hidden = !mine;
  $('cmpL').hidden = !S.cmp; $('tCmp').setAttribute('aria-pressed', !!S.cmp);
  $('both').textContent = S.cmp === TWIN ? 'Back to one view' : 'See both side by side';
  $('cmpWith').replaceChildren(new Option('This option, ' + twin().n.toLowerCase(), TWIN, false, S.cmp === TWIN), ...all().filter(x => x.id !== o.id).map(x => new Option(x.n + (x.changed ? ', changed' : ''), x.id, false, x.id === S.cmp)));
  $('tEve').setAttribute('aria-pressed', S.eve); $('tDim').setAttribute('aria-pressed', S.dims); stage.classList.toggle('eve', S.eve);
  cards(); keep(); if (ready) show();
}
function cards() {
  const L = $('list'), have = new Map([...L.children].map(c => [c.dataset.id, c]));
  L.replaceChildren(...all().map(o => {
    let c = have.get(o.id);
    if (!c) { c = document.createElement('button'); c.type = 'button'; c.className = 'opt'; c.dataset.id = o.id; const k = document.createElement('canvas'); k.width = 312; k.height = 195; k.setAttribute('aria-hidden', 'true'); c.append(k, document.createElement('span')); c.onclick = () => choose(o.id); thumbs.add(o.id); }
    c.lastChild.textContent = o.n + (o.changed ? ', changed' : ''); c.setAttribute('aria-pressed', o.id === S.cur); return c;
  }));
}
const pics = {};
function paintSwatch(b, id) { const f = FIN[id]; b.style.backgroundColor = f.c || '#999'; b.style.backgroundImage = pics[id] ? `url(${pics[id]})` : ''; }

$('save').onclick = () => { mark(); const o = cur(), n = S.custom.length + 1, c = { ...o, id: 'my-' + Date.now().toString(36), n: isMine(o.id) ? o.n + ' copy' : 'My option ' + n, a: '' }; delete c.changed; S.custom.push(c); delete S.edits[o.id]; thumbs.add(o.id); S.cur = c.id; refresh(); note('Saved in this browser.'); $('rename').focus(); $('rename').select(); $('list').lastElementChild.scrollIntoView({ block: 'nearest', inline: 'end' }); };
$('reset').onclick = () => { mark(); delete S.edits[S.cur]; thumbs.add(S.cur); refresh(); };
$('undo').onclick = () => { const p = past.pop(); if (!p) return; Object.assign(S, JSON.parse(p)); if (S.cmp && S.cmp !== TWIN && (S.cmp === S.cur || !all().some(o => o.id === S.cmp))) S.cmp = null; thumbs.add(S.cur); refresh(); note('Undone.'); };
$('del').onclick = () => { mark(); const i = S.custom.findIndex(c => c.id === S.cur), n = S.custom[i].n; S.custom.splice(i, 1); if (S.cmp === S.cur) S.cmp = null; S.cur = S.custom[i - 1]?.id || 'as-drawn'; if (S.cmp === S.cur) S.cmp = null; refresh(); note(`Deleted ${n}. Undo brings it back.`); };
$('rename').oninput = e => { const c = S.custom.find(c => c.id === S.cur); if (c) { c.n = e.target.value.trim() || 'My option'; cards(); keep(); sides(); } };
$('tEve').onclick = () => { S.eve = !S.eve; refresh(); };
$('tDim').onclick = () => { S.dims = !S.dims; refresh(); };
$('tCmp').onclick = () => { S.cmp = S.cmp ? null : S.last === TWIN ? TWIN : (all().find(o => o.id !== S.cur && o.id === (S.last || 'oak-and-marble')) || all().find(o => o.id !== S.cur)).id; refresh(); };
$('cmpWith').onchange = e => { S.cmp = S.last = e.target.value; refresh(); };
$('tDoor').onclick = () => { const to = $('tDoor').getAttribute('aria-pressed') === 'true' ? 0 : 1; for (const m of [A, B]) if (m) for (const k in m.doors) m.doors[k].to = to; doorsNow(); dirty = true; };
const doorsNow = () => { const open = A && Object.values(A.doors).some(d => d.to); $('tDoor').setAttribute('aria-pressed', !!open); $('tDoor').textContent = open ? 'Close doors' : 'Open doors'; };

// ---- what is on screen -----------------------------------------------------------
function show() { const o = cur(), was = A; A = E.model(o); B = S.cmp ? E.model(get(S.cmp)) : null; if (was && was !== A) for (const k in A.doors) A.doors[k].to = 0; doorsNow(); buildDims(); sides(); dirty = true; }
// the twin is shown as two whole views that turn together, next to each other or, on a narrow screen, one above the other
const two = () => S.cmp === TWIN, stacked = () => W / H < 1.25, pane = () => !two() ? [W, H] : stacked() ? [W, H / 2] : [W / 2, H];
function sides() { const c = !!S.cmp; $('sideA').hidden = $('sideB').hidden = !c; $('split').hidden = !c || two(); $('mid').hidden = !two(); stage.classList.toggle('stack', two() && stacked()); if (c) { $('sideA').textContent = S.cmp === TWIN ? nookName[cur().nook] : cur().n; $('sideB').textContent = get(S.cmp).n; $('split').style.left = S.split * 100 + '%'; } }
{ const sp = $('split'), set = x => { S.split = Math.min(.95, Math.max(.05, x)); sp.style.left = S.split * 100 + '%'; dirty = true; };
  sp.onpointerdown = e => { sp.setPointerCapture(e.pointerId); sp.onpointermove = e => { const r = stage.getBoundingClientRect(); set((e.clientX - r.left) / r.width); }; };
  sp.onpointerup = sp.onpointercancel = () => { sp.onpointermove = null; keep(); };
  sp.onkeydown = e => { const d = { ArrowLeft: -.03, ArrowRight: .03 }[e.key]; if (d) { e.preventDefault(); set(S.split + d); keep(); } }; }

// ---- camera ------------------------------------------------------------------------
// orbit: turns around a point; stand: stays in place and looks around (metres)
const VIEWS = {
  Overview: { t: [.95, 1.3, 1.45], r: 6.5, a: .74, b: 1.1 },
  Standing: { p: [3.45, 1.62, 3.3], l: [.35, 1.22, 1.05] },
  Hob: { p: [1.75, 1.6, 1.32], l: [-.6, 1.22, 1.12] },
  Sink: { p: [1.55, 1.6, 1.9], l: [1.28, 1.2, 0] },
  Oven: { p: [2.55, 1.6, 3.25], l: [-.3, 1.12, 2.35] },
  'From above': { t: [1.35, .9, 1.6], r: 6.6, a: Math.PI / 2, b: .02 }
};
const rig = { mode: 'orbit', t: [0, 0, 0], r: 6, a: 0, b: 1, p: [0, 0, 0], yaw: 0, pitch: 0 };
let W = 1, H = 1, view = 'Overview', tween = null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function pose() {
  const [w, h] = pane(), wide = w / h;
  if (rig.mode === 'orbit') { const r = rig.r * Math.max(1, 1.32 / wide), s = Math.sin(rig.b); return { p: [rig.t[0] + r * s * Math.cos(rig.a), rig.t[1] + r * Math.cos(rig.b), rig.t[2] + r * s * Math.sin(rig.a)], l: rig.t, f: 40 }; }
  const c = Math.cos(rig.pitch); return { p: rig.p, l: [rig.p[0] + c * Math.cos(rig.yaw), rig.p[1] + Math.sin(rig.pitch), rig.p[2] + c * Math.sin(rig.yaw)], f: wide < 1 ? 78 : 62 };
}
function go(name, now) {
  const v = VIEWS[name], from = pose(); view = name;
  if (v.t) Object.assign(rig, { mode: 'orbit', t: [...v.t], r: v.r, a: v.a, b: v.b });
  else { const d = v.l.map((q, i) => q - v.p[i]); Object.assign(rig, { mode: 'stand', p: [...v.p], yaw: Math.atan2(d[2], d[0]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) }); }
  tween = now || calm ? null : { from, k: 0 }; dirty = true;
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.textContent === name);
}
const used = () => { $('hint').hidden = true; };
$('tools').addEventListener('click', used); $('views').addEventListener('click', used);
$('views').innerHTML = Object.keys(VIEWS).map(n => `<button type="button">${n}</button>`).join('');
$('views').onclick = e => { if (e.target.closest('button')) go(e.target.textContent); };
function aim(c) {
  let q = pose(); if (tween) { const k = tween.k * tween.k * (3 - 2 * tween.k), m = (a, b) => a.map((v, i) => v + (b[i] - v) * k), D = (o) => { const d = o.l.map((v, i) => v - o.p[i]), n = Math.hypot(...d); return d.map(v => v / n); }; const p = m(tween.from.p, q.p), d = m(D(tween.from), D(q)); q = { p, l: p.map((v, i) => v + d[i]), f: tween.from.f + (q.f - tween.from.f) * k }; }
  c.fov = q.f; c.up.set(0, 1, 0); if (Math.abs(rig.b) < .1 && rig.mode === 'orbit') c.up.set(-Math.cos(rig.a) * .999, .04, -Math.sin(rig.a) * .999);
  c.position.set(...q.p); c.lookAt(...q.l); const [w, h] = pane(); c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld();
}
const free = (x, z) => { const e = A ? A.data.penEnd / 1000 : 1; return x > .22 && x < 3.75 && z > .84 && z < 3.7 && !(cur().pen !== 'none' && x < e + .22 && z > 1.76 && z < 2.8) && !(x > 2 && z < .84); };
function walk(f, s) { const c = Math.cos(rig.yaw), n = Math.sin(rig.yaw), x = rig.p[0] + c * f - n * s, z = rig.p[2] + n * f + c * s; if (free(x, z)) { rig.p[0] = x; rig.p[2] = z; } else if (free(x, rig.p[2])) rig.p[0] = x; else if (free(rig.p[0], z)) rig.p[2] = z; dirty = true; }
function turn(dx, dy) {
  if (rig.mode === 'orbit') { rig.a = clamp(rig.a + dx * .0052, -.2, Math.PI / 2 + .2); rig.b = clamp(rig.b - dy * .0052, .02, 1.56); }
  else { rig.yaw -= dx * .0034; rig.pitch = clamp(rig.pitch + dy * .0034, -1.2, 1.1); }
  tween = null; dirty = true;
}
function zoom(k) { if (rig.mode === 'orbit') rig.r = clamp(rig.r * Math.exp(k), 1.6, 11); else walk(-k * 1.6, 0); tween = null; dirty = true; }
function pan(dx, dy) { if (rig.mode !== 'orbit') return walk(dy * .004, -dx * .004); const k = rig.r * .0011, s = Math.sin(rig.a), c = Math.cos(rig.a); rig.t[0] = clamp(rig.t[0] + s * -dx * -k, -.4, 3.2); rig.t[2] = clamp(rig.t[2] + -c * -dx * -k, 0, 3.4); rig.t[1] = clamp(rig.t[1] + dy * k, .1, 2.6); dirty = true; }
const ptr = new Map(); let moved = 0, gap = 0;
cv.onpointerdown = e => { used(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; gap = 0; cv.classList.add('drag'); };
cv.onpointermove = e => {
  const o = ptr.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') cv.classList.toggle('door', !!doorAt(e)); return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (moved < 6) return;
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom((gap - g) * .006); gap = g; pan(dx / 2, dy / 2); }
  else if (e.buttons === 2 || e.shiftKey) pan(dx, dy); else turn(dx, dy);
};
cv.onpointerup = cv.onpointercancel = e => { const had = ptr.delete(e.pointerId); if (!ptr.size) cv.classList.remove('drag'); if (had && e.type === 'pointerup' && moved < 6 && e.button === 0) { const d = doorAt(e); if (d) { d.to = d.to ? 0 : 1; doorsNow(); dirty = true; } } };
cv.oncontextmenu = e => e.preventDefault();
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * .0016); }, { passive: false });
cv.onkeydown = e => { const k = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] }[e.key], w = { w: [.12, 0], s: [-.12, 0], a: [0, -.12], d: [0, .12] }[e.key.toLowerCase()]; if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoom(-.12); else if (e.key === '-') zoom(.12); else if (w && rig.mode === 'stand') walk(...w); else return; e.preventDefault(); };
function doorAt(e) {
  if (!ready) return null; const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, m = B && x > S.split ? B : A; aim(E.cam);
  if (two()) { const q = (stacked() ? y : x) * 2; m = q > 1 ? B : A; if (stacked()) y = q % 1; else x = q % 1; }
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), E.cam); const h = ray.intersectObjects(m.meshes.filter(q => q.userData.slot !== 'ceil'), false)[0]; if (!h) return null;
  let o = h.object.parent, d = null; while (o && o !== m.scene) { if (m.doors[o.userData.id]) d = m.doors[o.userData.id]; o = o.parent; } return d;
}

// ---- sizes ---------------------------------------------------------------------------
let dimScene = null, dimAt = [];
function buildDims() {
  $('dims').replaceChildren(); dimAt = []; dimScene = null; if (!S.dims || S.cmp) return;
  const p = [], v = a => a.map(q => q / 1000), tick = .05;
  for (const [t, a, b] of A.data.dims) { const f = v(a), g = v(b), up = f[1] !== g[1]; p.push(...f, ...g); for (const q of [f, g]) p.push(q[0] - (up ? tick : 0), q[1] - (up ? 0 : tick), q[2], q[0] + (up ? tick : 0), q[1] + (up ? 0 : tick), q[2]); const s = document.createElement('span'); s.textContent = t; $('dims').append(s); dimAt.push([s, f.map((q, i) => (q + g[i]) / 2)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const c = document.createElement('i'); c.style.color = 'var(--hot)'; stage.append(c); const col = getComputedStyle(c).color; c.remove();
  dimScene = new THREE.Scene().add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(col), toneMapped: false })));
}
function placeDims() { const v = new THREE.Vector3(); for (const [s, p] of dimAt) { v.set(...p).project(E.cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, on = v.z < 1 && x > 0 && x < W && y > 0 && y < H; s.style.visibility = on ? '' : 'hidden'; s.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } }

// ---- drawing ----------------------------------------------------------------------------
let eve = S.eve ? 1 : 0, last = 0, perFrame = 8;
const tint = o => FIN[E.finishOf(o, 'floor')].c;
function paint(m, o, cam, light) { E.dress(m, o); E.setLight(light, tint(o)); E.r.render(m.scene, cam); }
function draw() {
  const r = E.r; aim(E.cam); r.setViewport(0, 0, W, H); r.setScissorTest(false); r.clear();
  if (B && two()) { const [w, h] = pane(), at = (x, y, m, o) => { r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); paint(m, o, E.cam, eve); }; r.setScissorTest(true); at(0, H - h, A, cur()); at(W - w, 0, B, get(TWIN)); r.setScissorTest(false); r.setViewport(0, 0, W, H); }
  else if (B) { const x = Math.round(W * S.split); r.setScissorTest(true); r.setScissor(0, 0, x, H); paint(A, cur(), E.cam, eve); r.setScissor(x, 0, W - x, H); paint(B, get(S.cmp), E.cam, eve); r.setScissorTest(false); }
  else { paint(A, cur(), E.cam, eve); if (dimScene) r.render(dimScene, E.cam); }
  placeDims(); dirty = false;
}
let tCam;
function thumb(id) {
  const card = [...$('list').children].find(c => c.dataset.id === id), o = all().find(x => x.id === id); if (!card || !o) return true;
  const m = E.model(o); if (!m.baked) return false;
  const k = card.firstChild, r = E.r, pr = r.getPixelRatio(), w = Math.min(W, 312 / pr), h = w * k.height / k.width; if (h > H) return true;
  tCam ||= new THREE.PerspectiveCamera(36, 1.6, .05, 40); tCam.position.set(4.7, 2.35, 4.5); tCam.lookAt(.72, 1.28, 1.35); tCam.updateMatrixWorld();
  r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); r.clear(); paint(m, o, tCam, 0); r.setScissorTest(false);
  const c = k.getContext('2d'); c.clearRect(0, 0, k.width, k.height); c.drawImage(cv, 0, cv.height - h * pr, w * pr, h * pr, 0, 0, k.width, k.height); return true;
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
  if (!ready || document.hidden) return;
  for (const m of new Set([A, B])) if (m) { if (E.moveDoors(m, dt, calm)) { dirty = true; m.stale = true; } else if (m.stale && !m.job) { m.stale = false; E.startBake(m, .45); } }
  if (tween) { tween.k += dt / .9; if (tween.k >= 1) tween = null; dirty = true; }
  const et = S.eve ? 1 : 0; if (eve !== et) { eve = calm ? et : et > eve ? Math.min(et, eve + dt / .6) : Math.max(et, eve - dt / .6); dirty = true; }
  const act = [A, B].filter(m => m && m.job), job = act[0] || [...E.models.values()].find(m => m.job);
  if (job) {
    perFrame = clamp(perFrame * (dt > .045 ? .8 : dt < .024 ? 1.12 : 1), 1, 26); const done = E.bakeStep(job, Math.round(dirty && !job.job.first ? perFrame / 3 + 1 : perFrame));
    if (act.length) { dirty = true; if (job.job && job.job.first) { $('waitT').textContent = 'Working out the light'; $('waitB').style.width = job.job.i / job.job.list.length * 100 + '%'; } }
    if (done || job.baked) $('wait').hidden = [A, B].every(m => !m || m.baked); else if (act.length) $('wait').hidden = false;
  }
  if (dirty) draw();
  else if (thumbs.size && !job) { const id = thumbs.values().next().value; if (thumb(id)) thumbs.delete(id); draw(); }
}
function size() { const r = stage.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); if (E.r) { E.r.setSize(W, H, false); if (ready) { sides(); draw(); } } }

// ---- start ---------------------------------------------------------------------------------
const fromHash = () => { const h = location.hash.slice(1); if (h && all().some(o => o.id === h)) { if (ready) choose(h); else S.cur = h; } };
fromHash(); addEventListener('hashchange', fromHash); refresh(); go('Overview', true);
const hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready?.(d => { if (good(d)) { S = { ...S, ...d }; refresh(); } });
(async () => {
  try {
    await E.start(cv); const ro = new ResizeObserver(size); ro.observe(stage); size();
    for (const id of new Set(CHOICES.flatMap(c => c.t ? c.of : []))) pics[id] = E.swatch(id);
    for (const b of $('slots').querySelectorAll('.sw [data-k]')) if (FIN[b.dataset.v] && !FIN[b.dataset.v].ref) paintSwatch(b, b.dataset.v);
    ready = true; refresh(); requestAnimationFrame(frame);
  } catch (err) { console.error(err); $('waitT').textContent = 'The 3D view could not start. Check the internet connection and that hardware acceleration is on in the browser, then reload.'; $('waitB').parentNode.hidden = true; }
})();
window.kitchen = { E, go, choose, change, state: () => S, rig, busy: () => !ready || [...E.models.values()].some(m => m.job) || thumbs.size > 0 || !!tween, redraw: () => { dirty = true; }, doors: v => { for (const k in A.doors) A.doors[k].to = v; dirty = true; } };
}
