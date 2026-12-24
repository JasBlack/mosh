/* The real thing: the picture goes through an actual video codec (VP8) and the frames are tampered with on the way
   to the decoder. The keyframe at a cut is thrown away, single motion frames are fed again and again, some are lost.
   Two temporal layers are switched on because that makes every frame carry its own entropy tables: without it a decoder
   that never saw the keyframe stops with an error instead of making a mess. Layer 1 frames are never referenced,
   so blooms repeat layer 0 frames only. */
(() => {
'use strict';
class Codec {
  static async supported() {
    if (!window.VideoEncoder || !window.VideoDecoder) return false;
    try { const c = { codec: 'vp8', width: 640, height: 352, bitrate: 1e6, framerate: 30, scalabilityMode: 'L1T2' };
      return !!((await VideoEncoder.isConfigSupported(c)).supported && (await VideoDecoder.isConfigSupported({ codec: 'vp8' })).supported); } catch { return false; }
  }
  open(w, h, kbps) {
    this.close(); this.w = w; this.h = h; this.kbps = kbps; this.t = 0; this.dt = 0; this.first = true; this.last = null; this.failed = false;
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d', { alpha: false });
    this.out = document.createElement('canvas'); this.out.width = w; this.out.height = h; this.og = this.out.getContext('2d', { alpha: false });
    this.enc = new VideoEncoder({ output: (c, m) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); this.got = { type: c.type, d, base: !(m?.svc?.temporalLayerId) }; this.wakeE?.(); }, error: e => { this.failed = e; this.wakeE?.(); } });
    this.setup();
    this.dec = new VideoDecoder({ output: f => { this.og.drawImage(f, 0, 0, w, h); f.close(); this.shown++; this.wakeD?.(); }, error: e => { this.failed = e; this.wakeD?.(); } });
    this.dec.configure({ codec: 'vp8', optimizeForLatency: true, hardwareAcceleration: 'prefer-software' }); this.shown = this.fed = 0;
  }
  setup() { this.enc.configure({ codec: 'vp8', width: this.w, height: this.h, bitrate: this.kbps * 1000, framerate: 30, latencyMode: 'realtime', scalabilityMode: 'L1T2' }); }
  close() { for (const k of ['enc', 'dec']) { try { this[k]?.close(); } catch { /* already closed */ } this[k] = null; } }
  wait(key, ok, ms) { return new Promise(r => { if (ok()) return r(); const t = setTimeout(() => { this[key] = null; r(); }, ms); this[key] = () => { if (ok()) { clearTimeout(t); this[key] = null; r(); } }; }); }
  feed(c) { this.dec.decode(new EncodedVideoChunk({ type: c.type, timestamp: this.dt++ * 33333, data: c.d })); this.fed++; }
  // src: anything drawImage takes, already the right shape. o: {cut, clean, bloom, repeat, loss, rnd}
  async push(src, o) {
    if (this.failed || !this.dec || this.dec.state !== 'configured' || this.enc.state !== 'configured') this.open(this.w, this.h, this.kbps);
    if (o.bloom && this.last && !o.clean) { for (let i = 0; i < o.repeat; i++) this.feed(this.last); }
    else {
      this.g.drawImage(src, 0, 0, this.w, this.h); const key = this.first || o.clean || o.cut, f = new VideoFrame(this.cv, { timestamp: this.t++ * 33333 });
      this.got = null; this.enc.encode(f, { keyFrame: !!key }); f.close(); await this.wait('wakeE', () => this.got || this.failed, 400);
      const c = this.got; if (c) {
        if (c.type === 'key') { if (this.first || o.clean) { this.feed(c); this.first = false; this.last = null; } /* else: the keyframe after a cut goes in the bin */ }
        else { if (c.base) this.last = c; if (!(o.loss > 0 && o.rnd < o.loss)) this.feed(c); }
      }
    }
    await this.wait('wakeD', () => this.shown >= this.fed || this.failed, 400);
    return this.out;
  }
}
window.MoshCodec = Codec;
})();
