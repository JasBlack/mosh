/* The real thing: the picture goes through an actual video codec (VP8) and the frames are tampered with on the way
   to the decoder. The keyframe at a cut is thrown away, single motion frames are fed again and again, some are lost.
   Two temporal layers are switched on because that makes every frame carry its own entropy tables: without it a decoder
   that never saw the keyframe stops with an error instead of making a mess. Layer 1 frames are never referenced,
   so blooms repeat layer 0 frames only.
   Push, strength and input b work by staging: the encoder is shown the picture before and the picture after the wanted
   movement, and only the step between them reaches the decoder, tick after tick. */
(() => {
'use strict';
class Codec {
  static async supported() {
    if (!window.VideoEncoder || !window.VideoDecoder) return false;
    try { const c = { codec: 'vp8', width: 640, height: 352, bitrate: 1e6, framerate: 30, scalabilityMode: 'L1T2' };
      return !!((await VideoEncoder.isConfigSupported(c)).supported && (await VideoDecoder.isConfigSupported({ codec: 'vp8' })).supported); } catch { return false; }
  }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; return [c, c.getContext('2d', { alpha: false })]; }
  open(w, h, kbps) {
    this.close(); Object.assign(this, { w, h, kbps, t: 0, dt: 0, first: true, last: null, failed: false, got: [] });
    [this.cv, this.g] = this.canvas(); [this.was, this.wg] = this.canvas(); [this.aim, this.ag] = this.canvas(); [this.out, this.og] = this.canvas();
    this.enc = new VideoEncoder({ output: (c, m) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); this.got.push({ type: c.type, d, t: c.timestamp, base: !(m?.svc?.temporalLayerId) }); }, error: e => { this.failed = e; } });
    this.setup();
    this.dec = new VideoDecoder({ output: f => { this.og.drawImage(f, 0, 0, w, h); f.close(); this.shown++; this.wakeD?.(); }, error: e => { this.failed = e; this.wakeD?.(); } });
    this.dec.configure({ codec: 'vp8', optimizeForLatency: true, hardwareAcceleration: 'prefer-software' }); this.shown = this.fed = 0;
  }
  setup() { this.enc.configure({ codec: 'vp8', width: this.w, height: this.h, bitrate: this.kbps * 1000, framerate: 30, latencyMode: 'realtime', scalabilityMode: 'L1T2' }); }
  close() { for (const k of ['enc', 'dec']) { try { this[k]?.close(); } catch { /* already closed */ } this[k] = null; } }
  wait(key, ok, ms) { return new Promise(r => { if (ok()) return r(); const t = setTimeout(() => { this[key] = null; r(); }, ms); this[key] = () => { if (ok()) { clearTimeout(t); this[key] = null; r(); } }; }); }
  feed(c) { this.dec.decode(new EncodedVideoChunk({ type: c.type, timestamp: this.dt++ * 33333, data: c.d })); this.fed++; }
  put(cv, keyFrame = false) { const f = new VideoFrame(cv, { timestamp: this.t++ * 33333 }); this.enc.encode(f, { keyFrame }); f.close(); return (this.t - 1) * 33333; }
  // src: anything drawImage takes, already the right shape. o: {cut, clean, bloom, repeat, loss, rnd, staged, held, patient}
  // staged: `aim` holds where the picture should go this tick. held: it starts from the picture as it is now, not from the one before
  async push(src, o) {
    if (this.failed || !this.dec || this.dec.state !== 'configured' || this.enc.state !== 'configured') this.open(this.w, this.h, this.kbps);
    if (o.bloom && this.last && !o.clean) { for (let i = 0; i < Math.min(8, o.repeat); i++) this.feed(this.last); }
    else {
      this.g.drawImage(src, 0, 0, this.w, this.h); const key = !!(this.first || o.clean || o.cut); this.got = []; let from = 0;
      if (o.staged && !key) { const a = o.held ? this.cv : this.was; this.put(a); this.put(a); from = this.put(this.aim); this.put(this.aim); } else this.put(this.cv, key);
      try { await this.enc.flush(); } catch (e) { this.failed = this.failed || e; return this.out; }
      this.wg.drawImage(this.cv, 0, 0);
      for (const c of this.got) {
        if (c.t < from || (from && !c.base)) continue;
        if (c.type === 'key') { if (this.first || o.clean) { this.feed(c); this.first = false; this.last = null; } /* else: the keyframe after a cut goes in the bin */ }
        else { if (c.base) this.last = c; if (!(o.loss > 0 && o.rnd < o.loss)) this.feed(c); }
      }
    }
    await this.wait('wakeD', () => this.shown >= this.fed || this.failed, o.patient ? 5000 : 400);
    return this.out;
  }
}
window.MoshCodec = Codec;
})();
