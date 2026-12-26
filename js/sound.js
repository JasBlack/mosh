/* Sound: read from the clip's own file (or a microphone), turned into a loudness curve and a list of beats,
   and put back under recordings and exports, cut the same way as the picture. */
(() => {
'use strict';
const SR = 48000, HOP = 960; // 50 readings a second
async function decode(blob) { try { return await new OfflineAudioContext(2, SR, SR).decodeAudioData(await blob.arrayBuffer()); } catch { return null; } }
function analyse(b) {
  const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, n = Math.floor(b.length / HOP), loud = new Float32Array(n), low = new Float32Array(n); let y = 0;
  for (let i = 0; i < n; i++) { let a = 0, l = 0; for (let k = i * HOP, e = k + HOP; k < e; k++) { const v = (L[k] + R[k]) / 2; y += (v - y) * .02; a += v * v; l += y * y; } loud[i] = Math.sqrt(a / HOP); low[i] = Math.sqrt(l / HOP); }
  const top = q => { const s = Float32Array.from(q).sort(); return Math.max(.004, s[Math.floor(s.length * .95)] || 0); }, tl = top(loud), tb = top(low), kick = [];
  for (let i = 0; i < n; i++) { loud[i] = Math.min(1.2, loud[i] / tl); low[i] = Math.min(1.5, low[i] / tb); }
  const jump = i => Math.max(0, low[i] - low[i - 1]) + Math.max(0, loud[i] - loud[i - 1]) * .7; let last = -9;
  for (let i = 1; i < n; i++) { const j = jump(i) + (i > 1 ? jump(i - 1) * .5 : 0); let m = 0, c = 0; for (let k = Math.max(1, i - 40); k < Math.min(n, i + 40); k++) { m += jump(k); c++; } const p = j / (m / c + .05); // how far it stands out from the seconds around it
    if (p > 2.2 && j > .12 && i - last > 10) { kick.push([i / 50, p]); last = i; } }
  return { loud, kick };
}
// sound of a clip, read once: {buf, loud, kick} or null
function of(src) { if (!src?.file || src.kind !== 'video') return Promise.resolve(null); return src.sndP || (src.sndP = src.file.size > 8e8 ? Promise.resolve(null) : decode(src.file).then(b => src.snd = b && b.length > HOP ? { buf: b, ...analyse(b) } : null)); }
const need = sense => 2.2 + (1 - sense) * 7; // sense 0..1: how much a beat has to stand out
const loudAt = (s, t) => { const x = t * 50, i = Math.floor(x), a = s.loud[i] || 0, b = s.loud[i + 1] ?? a; return a + (b - a) * (x - i); };
const beatAt = (s, t, len, sense) => { const k = s.kick, p = need(sense); let a = 0, b = k.length; while (a < b) { const m = (a + b) >> 1; k[m][0] <= t ? a = m + 1 : b = m; } for (let i = a - 1; i >= 0 && k[i][0] > t - len; i--) if (k[i][1] >= p) return true; return false; };

// the microphone, for live work: same two readings, as they come
class Mic {
  async open() { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); const c = this.ctx = new AudioContext(); if (c.state !== 'running') await c.resume().catch(() => {}); this.an = c.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0; c.createMediaStreamSource(this.stream).connect(this.an); this.buf = new Float32Array(1024); this.f = new Uint8Array(16); this.max = .02; this.avg = .1; this.low = 0; this.hit = -9; this.level = 0; return this; }
  read(sense) { const now = performance.now() / 1000; this.an.getFloatTimeDomainData(this.buf); let s = 0; for (const v of this.buf) s += v * v; s = Math.sqrt(s / this.buf.length); this.max = Math.max(this.max * .9985, s, .01); this.level = Math.min(1.2, s / this.max);
    this.an.getByteFrequencyData(this.f); let l = 0; for (let i = 1; i < 8; i++) l += this.f[i] / 255 / 7; const j = Math.max(0, l - this.low); this.low = l; if (j / (this.avg + .02) > need(sense) * .8 && now - this.hit > .2 && s > .008) this.hit = now; this.avg += (j - this.avg) * .06; }
  start() { try { this.rec = new MediaRecorder(this.stream); this.parts = []; this.rec.ondataavailable = e => this.parts.push(e.data); this.rec.start(); } catch { this.rec = null; } }
  stop() { const r = this.rec; this.rec = null; return r ? new Promise(ok => { r.onstop = () => ok(decode(new Blob(this.parts, { type: r.mimeType }))); r.stop(); }) : Promise.resolve(null); }
  close() { this.stream?.getTracks().forEach(t => t.stop()); this.ctx?.close(); }
}

// log: per video frame [clip, its time] or null. Runs of the same clip become one stretch of its sound, with short fades at the joins
function mix(log, fps, extra, gaps = []) { // gaps: [where, how long] the video skipped while the microphone ran on
  const runs = []; let r = null; log.forEach((e, i) => { const s = e?.[0].snd; if (!s) { r = null; return; } if (r && r.src === e[0] && Math.abs(r.t + (i - r.i) / fps - e[1]) < .12) { r.end = i + 1; return; } runs.push(r = { src: e[0], buf: s.buf, t: e[1], i, end: i + 1 }); });
  for (const x of runs) { x.a = Math.round(x.i / fps * SR); x.b = Math.round(x.end / fps * SR); x.o = Math.round(Math.max(0, x.t - .5 / fps) * SR); } if (extra) { let a = 0, o = 0; for (const [at, len] of [...gaps, [log.length / fps, 0]]) { const b = Math.round(at * SR); if (b > a) runs.push({ buf: extra, a, b, o: a + o }); a = b; o += Math.round(len * SR); } }
  const F = 240; return { sampleRate: SR, runs, read(ch, at, out) { out.fill(0); for (const x of runs) { const a = Math.max(at, x.a), b = Math.min(at + out.length, x.b); if (a >= b) continue; const d = x.buf.getChannelData(Math.min(ch, x.buf.numberOfChannels - 1)); for (let i = a; i < b; i++) out[i - at] += (d[x.o + i - x.a] || 0) * Math.min(1, (i - x.a + 1) / F, (x.b - i) / F); } for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i])); } };
}
window.MoshSound = { of, analyse, loudAt, beatAt, Mic, mix };
})();
