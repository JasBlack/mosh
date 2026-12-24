/* Pictures, video, camera and the built-in demos in; PNG and MP4 out. */
(() => {
'use strict';
const wait = ms => new Promise(r => setTimeout(r, ms));
class Source { // el is what gets uploaded; draw(t) refreshes it when it isn't a video
  constructor(kind, el, w, h, name, x = {}) { Object.assign(this, { kind, el, w, h, name }, x); }
  get moving() { return this.kind !== 'image'; }
  get clip() { return this.kind === 'video'; }
  play() { if (this.clip) this.el.play().catch(() => {}); } pause() { if (this.clip) this.el.pause(); }
  close() { if (this.kind === 'cam') this.stream.getTracks().forEach(t => t.stop()); if (this.url) URL.revokeObjectURL(this.url); if (this.kind === 'video') { this.el.pause(); this.el.removeAttribute('src'); this.el.load(); this.el.remove(); } if (this.kind === 'cam') this.el.remove(); }
}
const hide = v => { v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.append(v); return v; };
async function openFile(f) {
  const name = f.name || 'clip', url = URL.createObjectURL(f), isVid = /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv|avi)$/i.test(name);
  if (isVid) { const v = hide(document.createElement('video')); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: url }); v.setAttribute('playsinline', '');
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('This video takes too long to open. Try an MP4 (H.264).')), 15000); v.onloadeddata = () => { clearTimeout(t); ok(); }; v.onerror = () => { clearTimeout(t); no(new Error('This browser can’t play that video. Try an MP4 (H.264) or WebM.')); }; });
    if (!v.videoWidth) throw new Error('That file has sound but no picture.');
    return new Source('video', v, v.videoWidth, v.videoHeight, name, { url, file: f }); }
  if (window.ImageDecoder && /gif|webp|apng/.test(f.type)) { try { const d = new ImageDecoder({ data: await f.arrayBuffer(), type: f.type }); await d.tracks.ready; const n = d.tracks.selectedTrack.frameCount;
    if (n > 1) { const fr = []; let T = 0; for (let i = 0; i < Math.min(n, 600); i++) { const { image } = await d.decode({ frameIndex: i }); const c = document.createElement('canvas'); c.width = image.displayWidth; c.height = image.displayHeight; c.getContext('2d').drawImage(image, 0, 0); const len = (image.duration || 1e5) / 1e6; fr.push([T, c]); T += Math.max(.02, len); image.close(); }
      const c = document.createElement('canvas'), a = fr[0][1]; c.width = a.width; c.height = a.height; const g = c.getContext('2d', { alpha: false }); URL.revokeObjectURL(url);
      return new Source('anim', c, c.width, c.height, name, { dur: T, draw(t) { t %= T; let k = 0; while (k < fr.length - 1 && fr[k + 1][0] <= t) k++; g.drawImage(fr[k][1], 0, 0); } }); } } catch (e) { console.warn('animated picture read as a still', e); } }
  const im = new Image(); im.src = url; try { await im.decode(); } catch { URL.revokeObjectURL(url); throw new Error('That file isn’t a picture or video this browser can open.'); }
  const k = Math.min(1, 4096 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round((im.naturalWidth || 1024) * k); c.height = Math.round((im.naturalHeight || 1024) * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Source('image', c, c.width, c.height, name);
}
async function openCamera(facing = 'user') {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs a secure page (https) in this browser.');
  let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 }, facingMode: { ideal: facing } }, audio: false }); }
  catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the address bar, then press live cam again.' : 'No camera answered. Is another app using it?'); }
  const v = hide(document.createElement('video')); Object.assign(v, { muted: true, playsInline: true, srcObject: s }); v.setAttribute('playsinline', ''); await v.play(); const st = s.getVideoTracks()[0].getSettings(); let many = false; try { many = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length > 1; } catch { /* one camera */ }
  const face = st.facingMode || facing; return new Source('cam', v, v.videoWidth, v.videoHeight, 'camera', { stream: s, mirror: face !== 'environment', facing: face, many });
}

// ── built-in demos: the family ones are in demos.js, the three colourful ones are here ──
const TAU = Math.PI * 2, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function dancer(g, W, H, t) {
  const pan = Math.sin(t * .55) * 90; g.fillStyle = '#ff5a36'; g.fillRect(0, 0, W, H);
  const cols = ['#ffb21c', '#f4e9cd', '#1f3fd8', '#ff5a36', '#12a37a', '#f4e9cd'];
  for (let i = -3; i < 13; i++) { g.fillStyle = cols[((i % 6) + 6) % 6]; g.beginPath(); const x = i * 130 + pan * .7; g.moveTo(x, 0); g.lineTo(x + 66, 0); g.lineTo(x - 90, H); g.lineTo(x - 156, H); g.fill(); }
  g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(W * .74 + pan * .4, H * .3, 118, 0, TAU); g.fill(); g.strokeStyle = '#e02a4f'; g.lineWidth = 12; for (let r = 24; r < 118; r += 24) { g.beginPath(); g.arc(W * .74 + pan * .4, H * .3, r, 0, TAU); g.stroke(); }
  g.fillStyle = '#241436'; g.fillRect(0, H * .84, W, H * .16); g.fillStyle = '#7a3cff'; for (let i = -2; i < 14; i++) for (let j = 0; j < 3; j++) if ((i + j) & 1) { const y = H * .84 + j * H * .055; g.fillRect(i * 110 + pan * 1.4, y, 110, H * .055); }
  const b = t * 4.4, X = W * .44 + Math.sin(t * 1.1) * 150, bob = Math.abs(Math.sin(b)) * 34, hipY = H * .56 - bob, lean = Math.sin(b * .5) * .2;
  const limb = (x, y, a1, l1, a2, l2, w, c1, c2) => { const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1, ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c1; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.stroke(); g.strokeStyle = c2; g.lineWidth = w * .84; g.beginPath(); g.moveTo(kx, ky); g.lineTo(ex, ey); g.stroke(); return [ex, ey]; };
  const s = Math.sin(b), c = Math.cos(b); const sx = X + Math.sin(lean) * -150, sy = hipY - 150;
  limb(sx + 40, sy + 18, 1.5 + s * 1.2, 82, 2.4 + c * .9, 78, 34, '#15b3c9', '#8a4b2a');
  let f = limb(X - 26, hipY, -.32 + s * .7, 104, -.1 - Math.max(0, s) * .9, 104, 46, '#19235e', '#19235e'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(f[0] + 12, f[1] + 8, 34, 15, 0, 0, TAU); g.fill();
  f = limb(X + 26, hipY, .32 + s * .7, 104, .1 - Math.max(0, -s) * .9, 104, 46, '#26348a', '#26348a'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(f[0] + 12, f[1] + 8, 34, 15, 0, 0, TAU); g.fill();
  g.save(); g.translate(X, hipY); g.rotate(-lean); g.beginPath(); g.roundRect(-58, -172, 116, 190, 40); g.clip(); g.fillStyle = '#16d0c0'; g.fillRect(-90, -200, 180, 240); g.fillStyle = '#ff3f8e'; for (let i = 0; i < 6; i++) g.fillRect(-90, -178 + i * 36, 180, 16); g.restore();
  limb(sx - 42, sy + 18, -1.5 + c * 1.1, 82, -2.5 + s * .9, 78, 34, '#16d0c0', '#a35d36');
  const hx = sx + s * 8, hy = sy - 46; g.fillStyle = '#a35d36'; g.beginPath(); g.ellipse(hx, hy, 41, 50, lean, 0, TAU); g.fill(); g.fillStyle = '#1a0f24'; g.beginPath(); g.arc(hx - 4, hy - 22, 47, Math.PI * .95, TAU * 1.03); g.fill(); g.beginPath(); g.arc(hx - 40, hy - 46, 22, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.fillRect(hx - 6, hy - 6, 48, 16); g.fillStyle = '#0b0b0c'; g.fillRect(hx, hy - 3, 40, 10);
}
function orbit(g, W, H, t) {
  g.fillStyle = '#0c1330'; g.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2;
  for (let i = 0; i < 26; i++) { g.strokeStyle = `hsl(${(i * 14 + t * 34) % 360} 82% ${46 + 12 * Math.sin(i + t)}%)`; g.lineWidth = 8; g.beginPath(); g.ellipse(cx + Math.sin(t * .9 + i * .2) * 36, cy + Math.cos(t * .7 + i * .16) * 24, 24 + i * 22, 20 + i * 15, t * .3 + i * .05, 0, TAU); g.stroke(); }
  for (const [a, r, c, d] of [[t * 1.5, 250, '#d9ff3c', 62], [t * -1.1 + 2, 360, '#ff3f6e', 44], [t * 2 + 4, 150, '#ffffff', 28]]) { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .66; g.fillStyle = c; g.beginPath(); g.arc(x, y, d, 0, TAU); g.fill(); g.fillStyle = '#0c133055'; g.beginPath(); g.arc(x + d * .2, y + d * .2, d * .7, 0, TAU); g.fill(); }
}
function blocks(g, W, H, t) {
  g.fillStyle = '#efe7d6'; g.fillRect(0, 0, W, H); const C = ['#e4312b', '#1d3fbf', '#f7c21a', '#111', '#19a06b', '#f28ab2'];
  for (let i = 0; i < 22; i++) { const a = i * 2.4, sp = .5 + (i % 5) * .22, x = ((i * 173 + t * 120 * sp * (i & 1 ? 1 : -1)) % (W + 320) + W + 320) % (W + 320) - 160, y = H * (.12 + (i * .37 % .8)) + Math.sin(t * sp + a) * 46; g.save(); g.translate(x, y); g.rotate(Math.sin(t * .8 * sp + a) * .9); g.fillStyle = C[i % 6]; const s = 60 + (i * 47 % 110); if (i % 3 === 0) { g.beginPath(); g.arc(0, 0, s * .55, 0, TAU); g.fill(); } else if (i % 3 === 1) g.fillRect(-s / 2, -s / 2, s, s); else { g.beginPath(); g.moveTo(-s * .6, s * .5); g.lineTo(s * .6, s * .5); g.lineTo(0, -s * .6); g.fill(); } g.restore(); }
}
const DEMOS = { ...window.MoshDemos, dancer, orbit, blocks };
function demo(name, W = 1280, H = 720) { const c = mk(W, H), g = c.getContext('2d', { alpha: false }), s = new Source('demo', c, W, H, 'demo · ' + name, { demo: name, draw(t) { DEMOS[name](g, W, H, t); } }); s.draw(0); return s; }

// ── clip timing ──
const frameAt = (v, t) => new Promise(r => { if (!v.requestVideoFrameCallback) return r(null); let fin = 0; const end = x => { if (!fin) { fin = 1; clearTimeout(cap); r(x); } }, cap = setTimeout(() => end(null), 4000); v.requestVideoFrameCallback((n, m) => end(m.mediaTime)); v.currentTime = t; });
async function clipRate(v) { let fps = 30; try { const far = await frameAt(v, Math.min(.5, v.duration / 2)), m0 = far === null ? null : await frameAt(v, 0); let gap = 0;
  if (m0 !== null) for (let k = 1; k <= 16 && !gap; k++) { const m = await frameAt(v, m0 + k / 120); if (m === null) break; if (m - m0 > 1e-4) gap = m - m0; }
  if (gap) { for (const span of [6.5, 60.5]) { const m = await frameAt(v, Math.min(m0 + gap * span, v.duration - gap * 1.5)), n = m === null ? 0 : Math.round((m - m0) / gap); if (n >= 2) gap = (m - m0) / n; } const raw = 1 / gap, near = [10, 12, 12.5, 15, 20, 23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60].reduce((a, r) => Math.abs(r - raw) < Math.abs(a - raw) ? r : a); fps = Math.abs(near - raw) / near < .004 ? near : Math.min(60, Math.max(8, raw)); } } catch (e) { console.warn(e); }
  while (fps > 31) fps /= 2; return fps; }
const seekTo = (v, t) => new Promise(r => { let fin = 0, shown = 0, sought = 0, late; const end = () => { if (fin) return; fin = 1; clearTimeout(late); clearTimeout(cap); v.removeEventListener('seeked', on); r(); }, cap = setTimeout(end, 4000), on = () => { sought = 1; if (shown || !v.requestVideoFrameCallback) end(); else late = setTimeout(end, 90); }; v.addEventListener('seeked', on); v.requestVideoFrameCallback?.(() => { shown = 1; if (sought) end(); }); v.currentTime = t; });

// ── MP4 out: H.264 through WebCodecs, constant frame rate, with the clip's own sound when there is any ──
class Mp4 {
  static async make(canvas, fps, audio) {
    if (!window.VideoEncoder || !window.Mp4Muxer) return null; const w = canvas.width, h = canvas.height, bitrate = w * h > 2.2e6 ? 45e6 : w * h > 1e6 ? 24e6 : 14e6; let cfg = null;
    for (const codec of w * h > 2.2e6 ? ['avc1.640033', 'avc1.4d0033', 'avc1.640034'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) for (const hw of ['no-preference', 'prefer-software']) { if (cfg) break; const c = { codec, width: w, height: h, bitrate, framerate: fps, hardwareAcceleration: hw, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) cfg = c; } catch { /* try the next */ } }
    if (!cfg) return null; let ac = null; if (audio && window.AudioEncoder) { const c = { codec: 'mp4a.40.2', sampleRate: audio.sampleRate, numberOfChannels: Math.min(2, audio.numberOfChannels), bitrate: 192000 }; for (const codec of ['mp4a.40.2', 'opus']) if (!ac) try { if ((await AudioEncoder.isConfigSupported({ ...c, codec })).supported) ac = { ...c, codec }; } catch { /* no sound then */ } }
    const m = new Mp4(); Object.assign(m, { canvas, fps, n: 0, err: null, sound: !!ac });
    m.mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, ...(ac ? { audio: { codec: ac.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: ac.numberOfChannels, sampleRate: ac.sampleRate } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    m.v = new VideoEncoder({ output: (c, x) => m.mux.addVideoChunk(c, x), error: e => { m.err = e; } }); m.v.configure(cfg);
    if (ac) { m.a = new AudioEncoder({ output: (c, x) => m.mux.addAudioChunk(c, x), error: e => { m.err = e; } }); m.a.configure(ac); m.audio = audio; m.ac = ac; } return m; }
  async add() { while (this.v.encodeQueueSize > 5 && !this.err) await wait(3); if (this.err) throw this.err; const us = 1e6 / this.fps, f = new VideoFrame(this.canvas, { timestamp: Math.round(this.n * us), duration: Math.round(us) }); this.v.encode(f, { keyFrame: this.n % 60 === 0 }); f.close(); this.n++; }
  async finish() {
    if (!this.n) { this.v.close(); this.a?.close(); return null; }
    if (this.a) { const b = this.audio, len = Math.min(b.length, Math.floor(this.n / this.fps * b.sampleRate)), ch = this.ac.numberOfChannels, S = 4096; for (let o = 0; o < len; o += S) { const n = Math.min(S, len - o), d = new Float32Array(n * ch); for (let c = 0; c < ch; c++) d.set(b.getChannelData(c).subarray(o, o + n), c * n); const a = new AudioData({ format: 'f32-planar', sampleRate: b.sampleRate, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(o / b.sampleRate * 1e6), data: d }); this.a.encode(a); a.close(); } await this.a.flush(); this.a.close(); }
    await this.v.flush(); this.v.close(); if (this.err) throw this.err; this.mux.finalize(); return new Blob([this.mux.target.buffer], { type: 'video/mp4' }); }
}
async function soundOf(file) { try { const c = new (window.OfflineAudioContext)(2, 48000, 48000); return await c.decodeAudioData(await file.arrayBuffer()); } catch { return null; } }
window.MoshMedia = { Source, openFile, openCamera, demo, DEMOS: Object.keys(DEMOS), clipRate, seekTo, Mp4, soundOf, wait };
})();
