/* Pictures, video, camera and the built-in demos in; PNG and MP4 out. */
(() => {
'use strict';
const wait = ms => new Promise(r => setTimeout(r, ms));
let uid = 0;
class Source { // el is what gets uploaded; draw(t) refreshes it when it isn't a video
  constructor(kind, el, w, h, name, x = {}) { Object.assign(this, { kind, el, w, h, name, uid: ++uid, zoom: 1, px: 0, py: 0 }, x); // full: how long it can be, in..out: the part that is used
    this.full = kind === 'video' ? el.duration : this.dur || 30; this.in = 0; this.out = kind === 'video' || this.dur ? this.full : 10; }
  get len() { return Math.max(.05, this.out - this.in); }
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
    if (!isFinite(v.duration)) { await new Promise(ok => { const t = setTimeout(ok, 6000); v.ondurationchange = () => { if (isFinite(v.duration)) { clearTimeout(t); ok(); } }; v.currentTime = 1e7; }); v.ondurationchange = null; if (!isFinite(v.duration)) throw new Error('This video doesn’t say how long it is. Save it again as an MP4.'); v.currentTime = 0; } // clips recorded in a browser
    if (!v.videoWidth) throw new Error('That file has sound but no picture.');
    return new Source('video', v, v.videoWidth, v.videoHeight, name, { url, file: f }); }
  if (window.ImageDecoder && /gif|webp|apng/.test(f.type)) { try { const d = new ImageDecoder({ data: await f.arrayBuffer(), type: f.type }); await d.tracks.ready; const n = d.tracks.selectedTrack.frameCount;
    if (n > 1) { const fr = []; let T = 0; for (let i = 0; i < Math.min(n, 600); i++) { const { image } = await d.decode({ frameIndex: i }); const c = document.createElement('canvas'); c.width = image.displayWidth; c.height = image.displayHeight; c.getContext('2d').drawImage(image, 0, 0); const len = (image.duration || 1e5) / 1e6; fr.push([T, c]); T += Math.max(.02, len); image.close(); }
      const c = document.createElement('canvas'), a = fr[0][1]; c.width = a.width; c.height = a.height; const g = c.getContext('2d', { alpha: false }); URL.revokeObjectURL(url);
      return new Source('anim', c, c.width, c.height, name, { file: f, dur: T, draw(t) { t %= T; let k = 0; while (k < fr.length - 1 && fr[k + 1][0] <= t) k++; g.drawImage(fr[k][1], 0, 0); } }); } } catch (e) { console.warn('animated picture read as a still', e); } }
  const im = new Image(); im.src = url; try { await im.decode(); } catch { URL.revokeObjectURL(url); throw new Error('That file isn’t a picture or video this browser can open.'); }
  const k = Math.min(1, 4096 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round((im.naturalWidth || 1024) * k); c.height = Math.round((im.naturalHeight || 1024) * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Source('image', c, c.width, c.height, name, { file: f });
}
async function openCamera(facing = 'user') {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs a secure page (https) in this browser.');
  let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 }, facingMode: { ideal: facing } }, audio: false }); }
  catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the address bar, then press live cam again.' : 'No camera answered. Is another app using it?'); }
  const v = hide(document.createElement('video')); Object.assign(v, { muted: true, playsInline: true, srcObject: s }); v.setAttribute('playsinline', ''); await v.play(); const st = s.getVideoTracks()[0].getSettings(); let many = false; try { many = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length > 1; } catch { /* one camera */ }
  const face = st.facingMode || facing; return new Source('cam', v, v.videoWidth, v.videoHeight, 'camera', { stream: s, mirror: face !== 'environment', facing: face, many });
}

// ── built-in demos, drawn in demos.js ──
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const DEMOS = window.MoshDemos;
function demo(name, W = 1280, H = 720) { const c = mk(W, H), g = c.getContext('2d', { alpha: false }), s = new Source('demo', c, W, H, 'demo · ' + name, { demo: name, draw(t) { DEMOS[name](g, W, H, t); } }); s.draw(0); return s; }

// ── clip timing ──
const frameAt = (v, t) => new Promise(r => { if (!v.requestVideoFrameCallback) return r(null); let fin = 0; const end = x => { if (!fin) { fin = 1; clearTimeout(cap); r(x); } }, cap = setTimeout(() => end(null), 4000); v.requestVideoFrameCallback((n, m) => end(m.mediaTime)); v.currentTime = t; });
async function clipRate(v) { let fps = 30; try { const far = await frameAt(v, Math.min(.5, v.duration / 2)), m0 = far === null ? null : await frameAt(v, 0); let gap = 0;
  if (m0 !== null) for (let k = 1; k <= 16 && !gap; k++) { const m = await frameAt(v, m0 + k / 120); if (m === null) break; if (m - m0 > 1e-4) gap = m - m0; }
  if (gap) { for (const span of [6.5, 60.5]) { const m = await frameAt(v, Math.min(m0 + gap * span, v.duration - gap * 1.5)), n = m === null ? 0 : Math.round((m - m0) / gap); if (n >= 2) gap = (m - m0) / n; } const raw = 1 / gap, near = [10, 12, 12.5, 15, 20, 23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60].reduce((a, r) => Math.abs(r - raw) < Math.abs(a - raw) ? r : a); fps = Math.abs(near - raw) / near < .004 ? near : Math.min(60, Math.max(8, raw)); } } catch (e) { console.warn(e); }
  return fps; }
const seekTo = (v, t) => new Promise(r => { let fin = 0, shown = 0, sought = 0, late; const end = () => { if (fin) return; fin = 1; clearTimeout(late); clearTimeout(cap); v.removeEventListener('seeked', on); r(); }, cap = setTimeout(end, 4000), on = () => { sought = 1; if (shown || !v.requestVideoFrameCallback) end(); else late = setTimeout(end, 90); }; v.addEventListener('seeked', on); v.requestVideoFrameCallback?.(() => { shown = 1; if (sought) end(); }); v.currentTime = t; });

// ── MP4 out: H.264 through WebCodecs, constant frame rate, with the clip's own sound when there is any ──
class Mp4 {
  static async make(canvas, fps, audio) {
    if (!window.VideoEncoder || !window.Mp4Muxer) return null; const w = canvas.width, h = canvas.height, bitrate = (w * h > 5e6 ? 70e6 : w * h > 2.2e6 ? 45e6 : w * h > 1e6 ? 24e6 : 14e6) * (fps > 31 ? 1.4 : 1), rate = w * h * fps; let cfg = null;
    for (const codec of rate > 2.6e8 ? ['avc1.640034', 'avc1.640033'] : w * h > 2.2e6 || rate > 1.3e8 ? ['avc1.640033', 'avc1.4d0033', 'avc1.640034'] : rate > 6.4e7 ? ['avc1.64002a', 'avc1.4d002a', 'avc1.640033'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) for (const hw of ['no-preference', 'prefer-software']) { if (cfg) break; const c = { codec, width: w, height: h, bitrate, framerate: fps, hardwareAcceleration: hw, avc: { format: 'avc' } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) cfg = c; } catch { /* try the next */ } }
    if (!cfg) return null; let ac = null; if (audio && window.AudioEncoder) { const c = { codec: 'mp4a.40.2', sampleRate: audio.sampleRate, numberOfChannels: Math.min(2, audio.numberOfChannels), bitrate: 192000 }; for (const codec of ['mp4a.40.2', 'opus']) if (!ac) try { if ((await AudioEncoder.isConfigSupported({ ...c, codec })).supported) ac = { ...c, codec }; } catch { /* no sound then */ } }
    const m = new Mp4(); Object.assign(m, { canvas, fps, n: 0, err: null, sound: !!ac, log: [], gaps: [] });
    m.mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, ...(ac ? { audio: { codec: ac.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: ac.numberOfChannels, sampleRate: ac.sampleRate } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    m.v = new VideoEncoder({ output: (c, x) => m.mux.addVideoChunk(c, x), error: e => { m.err = e; } }); m.v.configure(cfg);
    if (ac) { m.a = new AudioEncoder({ output: (c, x) => m.mux.addAudioChunk(c, x), error: e => { m.err = e; } }); m.a.configure(ac); m.ac = ac; } return m; }
  // src, t: which clip is on air and where in it, for the sound
  async add(src, t) { while (this.v.encodeQueueSize > 5 && !this.err) await wait(3); if (this.err) throw this.err; const us = 1e6 / this.fps, f = new VideoFrame(this.canvas, { timestamp: Math.round(this.n * us), duration: Math.round(us) }); this.v.encode(f, { keyFrame: this.n % 60 === 0 }); f.close(); this.log.push(src?.clip ? [src, t] : null); this.n++; }
  async finish() {
    if (!this.n) { this.v.close(); this.a?.close(); return null; }
    if (this.a) { const b = window.MoshSound.mix(this.log, this.fps, this.extra, this.gaps), len = Math.floor(this.n / this.fps * b.sampleRate), ch = this.ac.numberOfChannels, S = 4096; for (let o = 0; o < len; o += S) { const n = Math.min(S, len - o), d = new Float32Array(n * ch); for (let c = 0; c < ch; c++) b.read(c, o, d.subarray(c * n, c * n + n)); const a = new AudioData({ format: 'f32-planar', sampleRate: b.sampleRate, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(o / b.sampleRate * 1e6), data: d }); this.a.encode(a); a.close(); } await this.a.flush(); this.a.close(); }
    await this.v.flush(); this.v.close(); if (this.err) throw this.err; this.mux.finalize(); return new Blob([this.mux.target.buffer], { type: 'video/mp4' }); }
}
window.MoshMedia = { Source, openFile, openCamera, demo, DEMOS: Object.keys(DEMOS), clipRate, seekTo, Mp4, wait };
})();
