/* Selections that need a model. Nothing here is loaded until one of these tools is used; the pictures never leave the page.
   object: EdgeTAM (Meta, Apache 2.0) through MediaPipe's MaskTracker: click something, it is followed through the video.
   person: MediaPipe selfie multiclass (Apache 2.0): person, face, hair, skin, clothes, background in every frame. */
(() => {
'use strict';
const VER = '1.5.0', CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`, LOCAL = 'vendor/ai';
const HF = 'https://huggingface.co/litert-community/MediaPipe-MaskTracker-EdgeTAM/resolve/main/';
const MODELS = {
  object: { file: 'edgetam_S512_m2_fp16.task', url: HF + 'edgetam_S512_m2_fp16.task', sha: '7db57811cc546e85f6437bf84f99b32ed9d01da563e202fd9148124246aa8c5e', mb: 37 },
  person: { file: 'selfie_multiclass_256x256.tflite', url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite', mb: 16 }
};
let lib = null, base = null, chain = Promise.resolve();
const say = m => window.dispatchEvent(new CustomEvent('ai-status', { detail: m }));
async function library() {
  if (lib) return lib;
  // a copy in vendor/ai (see vendor/ai/README.md) wins, so the tool can run with no internet at all
  let local = false; if (location.protocol.startsWith('http')) try { const r = await fetch(`${LOCAL}/vision_bundle.mjs`, { method: 'HEAD' }); local = r.ok && /javascript/.test(r.headers.get('content-type') || ''); } catch { /* no local copy */ }
  base = local ? new URL(LOCAL, location.href).href : CDN; say('Loading the selection library'); lib = await import(`${base}/vision_bundle.mjs`); return lib;
}
async function model(k) {
  const m = MODELS[k]; let c = null; try { c = await caches.open('mosh-models'); const hit = await c.match(m.url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch { c = null; }
  let r = null; if (base !== CDN) { try { r = await fetch(`${LOCAL}/${m.file}`); if (!r.ok) r = null; } catch { r = null; } }
  if (!r) r = await fetch(m.url); if (!r.ok) throw new Error(`The model did not download (${r.status}). Check the connection and try again.`);
  const total = +r.headers.get('content-length') || m.mb * 1e6, rd = r.body.getReader(), parts = []; let n = 0, shown = -1;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; const pc = Math.min(99, Math.round(n / total * 100)); if (pc !== shown) { shown = pc; say(`Loading the ${k === 'person' ? 'person' : 'object'} model, first time only: ${pc}%`); } }
  const buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  if (m.sha && crypto.subtle) { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join(''); if (h !== m.sha) throw new Error('The model file arrived damaged. Try again.'); }
  try { await c?.put(m.url, new Response(buf, { headers: { 'content-length': String(n) } })); } catch { /* storage full or private window: it loads again next time */ }
  return buf;
}
const small = (max) => { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: false }); return (src, w, h) => { const k = Math.min(1, max / Math.max(w, h)), a = Math.round(w * k), b = Math.round(h * k); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } g.drawImage(src, 0, 0, a, b); return c; }; };

class ObjectTracker { // one tracker, many objects: each mask part keeps its own id
  constructor() { this.ts = 1; this.ids = new Map(); this.shrink = small(1024); this.busy = false; }
  ready() { return this.p || (this.p = chain = chain.catch(() => {}).then(async () => {
    const V = await library(), set = await V.FilesetResolver.forMaskTracker(`${base}/wasm`);
    let gpu = false; try { gpu = !!(await navigator.gpu?.requestAdapter()); } catch { /* no WebGPU */ }
    const buf = await model('object'); say('Starting the object selector');
    const make = d => V.MaskTracker.createFromOptions(set, { baseOptions: { modelAssetBuffer: buf.slice(), delegate: d }, maskType: 'OBJECT_MASKS' });
    if (gpu) try { this.t = await make('GPU'); this.mode = 'GPU'; } catch (e) { console.warn('MaskTracker on WebGPU failed, using the processor', e); }
    if (!this.t) { this.t = await make('CPU'); this.mode = 'CPU'; }
    say(''); return this; }).catch(e => { this.p = null; say(''); throw e; })); }
  set(id, pos, neg) { const s = { positivePoints: pos.map(p => ({ x: p[0], y: p[1] })), negativePoints: neg.map(p => ({ x: p[0], y: p[1] })) }; if (this.ids.has(id)) this.t.updateObject(id, s); else this.t.addObject(id, s); this.ids.set(id, 1); }
  remove(id) { if (this.ids.delete(id)) try { this.t.removeObject(id); } catch { /* already gone */ } }
  async track(src, w, h) { this.busy = true; try { const r = await this.t.trackForVideo(this.shrink(src, w, h), this.ts += 33); return r.objects; } finally { this.busy = false; } }
}
const PARTS = { person: [1, 2, 3, 4, 5], face: [3], hair: [1], skin: [2, 3], clothes: [4], background: [0] };
class PersonParts {
  constructor() { this.ts = 1; this.shrink = small(512); this.cv = {}; }
  ready() { return this.p || (this.p = chain = chain.catch(() => {}).then(async () => {
    const V = await library(), set = await V.FilesetResolver.forVisionTasks(`${base}/wasm`), buf = await model('person'); say('Starting the person selector');
    const make = d => V.ImageSegmenter.createFromOptions(set, { baseOptions: { modelAssetBuffer: buf.slice(), delegate: d }, runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true });
    try { this.s = await make('GPU'); } catch { this.s = await make('CPU'); } say(''); return this; }).catch(e => { this.p = null; say(''); throw e; })); }
  run(src, w, h, want) { // -> {part: canvas}
    const r = this.s.segmentForVideo(this.shrink(src, w, h), this.ts += 33), m = r.confidenceMasks, out = {}; if (!m?.length) return out; const W = m[0].width, H = m[0].height, a = m.map(x => x.getAsFloat32Array());
    for (const k of want) { const c = this.cv[k] || (this.cv[k] = document.createElement('canvas')); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
      for (let i = 0, n = W * H; i < n; i++) { let v = 0; for (const j of PARTS[k]) if (a[j]) v += a[j][i]; d[i * 4] = Math.min(255, v * 255); d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); out[k] = c; }
    m.forEach(x => x.close()); return out; }
}
window.MoshAI = { ObjectTracker, PersonParts, PARTS: Object.keys(PARTS) };
})();
