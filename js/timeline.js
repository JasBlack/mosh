/* The timeline: the clips one after the other, with cuts, blooms, clean frames and recorded moves at exact moments.
   Everything here is in timeline seconds. app gives it the clips, the settings and the ways to act on the stage. */
(() => {
'use strict';
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pct = v => (v * 100).toFixed(3) + '%';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
class Timeline {
  constructor(app) {
    this.app = app; this.on = false; this.ev = []; this.moves = {}; this.hands = []; this.T = 0; this.seg = 0; this.sel = null; this.rec = null; this.was = null;
    this.track = $('#tlTrack'); this.trim = $('#tlTrim'); this.head = el('i', 'tl-head-line'); this.wire();
  }
  // ── the plan ──
  segs() { const c = this.app.clips, n = c.length, cuts = n > 1 ? this.ev.filter(e => e.type === 'cut') : [], out = []; let t = 0; for (let i = 0; i <= cuts.length; i++) { const s = c[i % n], end = i < cuts.length ? cuts[i].t : t + s.len; out.push({ i, clip: s, t0: t, t1: Math.max(end, t + .05) }); t = out[i].t1; } return out; }
  get total() { return this.segs().at(-1).t1; }
  at(T, S = this.segs()) { let k = S.length - 1; while (k > 0 && T < S[k].t0) k--; return S[k]; }
  static local(g, T) { return g.clip.in + (Math.max(0, T - g.t0) % g.clip.len); }
  bloomAt(T) { return this.ev.some(e => e.type === 'bloom' && T >= e.t && T < e.t + e.len); }
  cleanIn(a, b) { return this.ev.some(e => e.type === 'clean' && e.t > a && e.t <= b); }
  add(type, t = this.T, x = {}) { const e = { type, t: clamp(t, .05, 3600), ...x }; this.ev.push(e); this.sort(); this.sel = e; this.draw(); this.app.keep(); return e; }
  sort() { this.ev.sort((a, b) => a.t - b.t); }
  save() { return JSON.parse(JSON.stringify({ ev: this.ev, moves: this.moves, hands: this.hands })); }
  load(p) { this.rec = null; this.ev = (p?.ev || []).filter(e => ['cut', 'bloom', 'clean'].includes(e.type) && isFinite(e.t)); this.moves = p?.moves || {}; this.hands = p?.hands || []; this.sel = null; this.sort(); this.draw(); }
  get empty() { return !this.ev.length && !this.hands.length && !Object.keys(this.moves).length; }

  // ── recorded moves: per setting a list of [time, value], and the pushes of the hand ──
  value(k, T) { const l = this.moves[k]; let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; l[m][0] <= T ? a = m + 1 : b = m; } return l[Math.max(0, a - 1)][1]; }
  // before a tick: keep what was changed by hand while recording, then put every recorded setting where it belongs
  play(T, P) { const r = this.rec, hit = []; if (r) for (const k in P) if (P[k] !== r.prev[k]) { if (!r.held.has(k)) { r.held.add(k); this.moves[k] = [...(this.moves[k] || [[0, r.base[k]]]).filter(e => e[0] < T)]; if (!this.moves[k].length) this.moves[k].push([0, r.base[k]]); } this.moves[k].push([+T.toFixed(3), P[k]]); }
    for (const k in this.moves) if (!(r?.held.has(k)) && k in P) { const v = this.value(k, T); if (P[k] !== v) { P[k] = v; hit.push(k); } } if (r) r.prev = { ...P }; return hit; }
  hand(a, b) { let h = null; for (const e of this.hands) if (e[0] > a && e[0] <= b) h ? (h.x = e[1], h.y = e[2], h.dx += e[3], h.dy += e[4]) : h = { x: e[1], y: e[2], dx: e[3], dy: e[4] }; return h; }
  pushed(T, h) { if (!this.rec) return; if (!this.rec.pushed) { this.rec.pushed = true; this.hands = this.hands.filter(e => e[0] < T); } this.hands.push([T, h.x, h.y, h.dx, h.dy].map(v => +v.toFixed(5))); }
  // a setting with recorded moves is changed by hand while nothing is recorded: the hand wins
  touched(k) { if (!this.on || this.rec || !this.moves[k]) return; delete this.moves[k]; this.draw(); return true; }
  startMoves() { if (this.app.busy()) return; const P = this.app.P; this.app.undoPlan(); this.app.seek(0); this.rec = { prev: { ...P }, base: { ...P }, held: new Set(), pushed: false }; this.app.playing(true); this.draw(); this.app.toast('Recording your moves: change settings, pick looks, push the picture. It stops at the end.', 6000); }
  stopMoves() { if (!this.rec) return; const n = this.rec.held.size + (this.rec.pushed ? 1 : 0); this.rec = null; this.draw(); this.app.keep(); this.app.toast(n ? 'Your moves are kept. Export renders them, every frame.' : 'Nothing was moved.'); }

  // ── the strip ──
  draw() {
    const on = this.on; $('#timeline').hidden = !on; $('#tlKey').classList.toggle('on', on); $('#tlKey').setAttribute('aria-pressed', on); document.body.classList.toggle('tl-on', on); if (!on) return;
    const S = this.segs(), total = this.total, tr = this.track; tr.replaceChildren();
    S.forEach((g, i) => { const b = el('div', 'tl-seg' + (g.i % 2 ? ' odd' : '')); b.style.left = pct(g.t0 / total); b.style.width = pct((g.t1 - g.t0) / total); b.append(el('span', '', g.clip.name)); tr.append(b); });
    const mv = [...Object.values(this.moves).flatMap(l => l.slice(1).map(e => e[0])), ...this.hands.map(e => e[0])].filter(t => t < total); if (mv.length) { const m = el('div', 'tl-moves'), N = 160, bins = new Uint8Array(N); for (const t of mv) bins[Math.floor(t / total * N)] = 1; m.style.background = `linear-gradient(90deg,${[...bins].map((v, i) => `${v ? 'var(--accent2)' : 'transparent'} ${i / N * 100}% ${(i + 1) / N * 100}%`).join(',')})`; tr.append(m); }
    for (const e of this.ev) { if (e.t >= total || (e.type === 'cut' && this.app.clips.length < 2)) continue; const b = el('button', `tl-ev ${e.type}` + (e === this.sel ? ' sel' : '')); b.type = 'button'; b.title = `${e.type} at ${clock(e.t)} · drag to move, delete to remove`; b.setAttribute('aria-label', b.title); b.style.left = pct(e.t / total); if (e.type === 'bloom') { b.style.width = pct(Math.min(e.len, total - e.t) / total); b.append(el('i', 'tl-grip')); } b.ev = e; tr.append(b); }
    tr.append(this.head); const s = this.sel && this.ev.includes(this.sel) ? this.sel : this.sel = null, n = this.app.clips.length;
    $('#tlRemove').hidden = !s; $('#tlMoves').classList.toggle('recording', !!this.rec); $('#tlMoves').lastChild.textContent = this.rec ? 'stop' : 'record moves'; $('#tlClear').disabled = this.empty;
    $('#tlInfo').textContent = this.rec ? 'recording your moves' : s ? `${s.type} at ${clock(s.t)}` + (s.type === 'bloom' ? ` for ${s.len.toFixed(1)} s` : '') : n > 1 && !this.ev.some(e => e.type === 'cut') ? 'press cut where the next clip should take over' : 'cut, clean and bloom land where the line is';
    $('#duration').textContent = clock(total); this.drawTrim(); this.tick();
  }
  drawTrim() { const s = this.app.A; if (!s) return; const t = this.trim, still = !s.clip; $('#tlTrimRow').hidden = s.kind === 'cam'; t.style.setProperty('--a', pct(s.in / s.full)); t.style.setProperty('--b', pct(s.out / s.full)); t.classList.toggle('still', still); $('#tlTrimName').textContent = still ? 'length' : 'trim'; $('#tlTrimInfo').textContent = still ? `${s.len.toFixed(1)} s` : `${clock(s.in)} to ${clock(s.out)}`; for (const [q, v] of [['#tlIn', s.in], ['#tlOut', s.out]]) { $(q).setAttribute('aria-valuenow', v.toFixed(2)); $(q).setAttribute('aria-valuetext', clock(v)); $(q).setAttribute('aria-valuemax', s.full.toFixed(2)); } }
  tick() { const n = this.total; this.head.style.left = pct(clamp(this.T / n, 0, 1)); this.track.setAttribute('aria-valuenow', this.T.toFixed(2)); this.track.setAttribute('aria-valuemax', n.toFixed(2)); this.track.setAttribute('aria-valuetext', clock(this.T)); }
  setTrim(s, a, b) { const min = s.clip ? .1 : .5; if (a != null) s.in = clamp(a, 0, s.out - min); if (b != null) s.out = clamp(b, s.in + min, s.full); this.app.trimmed(s); this.draw(); }
  remove() { if (!this.sel || this.app.busy()) return false; this.app.undoPlan(); this.ev = this.ev.filter(e => e !== this.sel); this.sel = null; this.draw(); this.app.keep(); return true; }
  wire() {
    const tr = this.track, tm = this.trim, x = (e, b) => { const r = b.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); }; let d = null;
    tr.onpointerdown = e => { if (e.button || this.app.busy()) return; e.preventDefault(); tr.focus({ preventScroll: true }); tr.setPointerCapture(e.pointerId); const b = e.target.closest('.tl-ev'), n = this.total; if (b) { this.sel = b.ev; d = { ev: b.ev, grip: e.target.classList.contains('tl-grip'), n, x0: x(e, tr), t0: b.ev.t, l0: b.ev.len, still: true }; this.draw(); } else { this.sel = null; if (this.rec) return this.draw(); d = { n }; this.app.seek(x(e, tr) * n * .9999); this.draw(); } };
    tr.onpointermove = e => { if (!d) return; const n = d.n; if (!d.ev) return this.app.seek(x(e, tr) * n * .9999); const m = (x(e, tr) - d.x0) * n; if (d.still && Math.abs(m) / n < .004) return; if (d.still) { this.app.undoPlan(); d.still = false; } if (d.grip) d.ev.len = clamp(d.l0 + m, .1, 60); else d.ev.t = clamp(d.t0 + m, .05, 3600); this.sort(); this.draw(); };
    tr.onpointerup = tr.onpointercancel = () => { if (d?.ev && !d.still) this.app.keep(); d = null; };
    tr.onkeydown = e => { if (this.app.busy() || this.rec) return; const k = e.key, s = e.shiftKey ? 1 : 1 / 30; if (k === 'ArrowLeft' || k === 'ArrowRight') { const m = k === 'ArrowLeft' ? -s : s; e.preventDefault(); e.stopPropagation(); if (this.sel) { if (!e.repeat) this.app.undoPlan(); this.sel.t = clamp(this.sel.t + m, .05, 3600); this.sort(); this.draw(); this.app.keep(); } else this.app.seek(clamp(this.T + m, 0, this.total - .01)); } };
    let h = null; const grab = w => e => { if (e.button || this.app.busy()) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); h = w; }, move = e => { if (!h) return; const s = this.app.A, t = x(e, tm) * s.full; h === 'in' ? this.setTrim(s, t) : this.setTrim(s, null, t); this.app.peek(h === 'in' ? s.in : s.out - .04); }, drop = () => { if (h) { h = null; this.app.seek(clamp(this.T, 0, this.total - .01)); this.app.keep(); } };
    for (const [q, w] of [['#tlIn', 'in'], ['#tlOut', 'out']]) { const b = $(q); b.onpointerdown = grab(w); b.onpointermove = move; b.onpointerup = b.onpointercancel = drop; b.onkeydown = e => { if (this.app.busy()) return; if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); e.stopPropagation(); const s = this.app.A, m = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / 30); w === 'in' ? this.setTrim(s, s.in + m) : this.setTrim(s, null, s.out + m); this.app.keep(); }; }
    $('#tlRemove').onclick = () => this.remove(); $('#tlMoves').onclick = () => this.rec ? this.stopMoves() : this.startMoves();
    $('#tlClear').onclick = () => { if (this.app.busy()) return; this.app.undoPlan(); this.stopMoves(); this.ev = []; this.moves = {}; this.hands = []; this.sel = null; this.draw(); this.app.keep(); this.app.toast('Timeline cleared. Ctrl Z brings it back.'); };
  }
}
Timeline.clock = clock; window.MoshTimeline = Timeline;
})();
