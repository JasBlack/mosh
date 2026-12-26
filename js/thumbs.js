/* Look thumbnails made from the clip that is open: a second, small engine moshes a second of it with every look. */
(() => {
'use strict';
const S = 192;
class Thumbs {
  constructor() { this.frames = []; this.run = 0; this.want = 0; }
  // collect: how many frames of the clip to catch while it plays
  start(n = 20) { this.run++; this.frames = []; this.want = n; }
  stop() { this.run++; this.want = 0; this.frames = []; }
  // called with every live frame; crop is the part of the source on the stage
  catch(src, c) { if (!this.want) return false; const sw = c[2] * src.w, sh = c[3] * src.h, k = S / Math.min(sw, sh), v = document.createElement('canvas'); v.width = Math.round(sw * k); v.height = Math.round(sh * k); const g = v.getContext('2d', { alpha: false, willReadFrequently: true }); if (src.mirror) { g.translate(v.width, 0); g.scale(-1, 1); } g.drawImage(src.el, c[0] * src.w, c[1] * src.h, sw, sh, 0, 0, v.width, v.height); this.frames.push(v); if (--this.want) return false; this.aim(); return true; }
  // cut every frame to the square where most is going on
  aim() { const f = this.frames, W = f[0].width, H = f[0].height, long = Math.max(W, H), wide = W >= H, sum = new Float32Array(long); let was = null;
    if (long > S) for (let i = 0; i < f.length; i += 4) { const d = f[i].getContext('2d').getImageData(0, 0, W, H).data; if (was) for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const q = (y * W + x) * 4, e = Math.abs(d[q + 1] - was[q + 1]); if (e > 12) sum[wide ? x : y] += e; } was = d; }
    let best = -1, at = (long - S) / 2; for (let o = 0; o <= long - S; o += 4) { let a = 0; for (let x = 0; x < S; x++) a += sum[o + x] * (1 - Math.abs(x / S - .5)); if (a > best && a > 0) { best = a; at = o; } }
    this.frames = f.map(v => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d', { alpha: false }).drawImage(v, wide ? -at : 0, wide ? 0 : -at); return c; }); }
  // looks: [{i, p}] · settle(p, engine, bloom) gives the settings as the stage would use them · idle() waits while the stage needs the machine
  async make(looks, settle, idle, done) {
    const me = this.run, fr = this.frames; if (!this.E) { const c = document.createElement('canvas'); c.width = c.height = S; this.cv = c; try { this.E = new window.MoshEngine(c); this.E.resize(S, S); } catch (e) { console.warn('no thumbnails', e); return; } } const E = this.E;
    for (const { i, p } of looks) {
      E.A.n = 0; E.calm = null; E.diffAvg.A = .02; E.tick = 0; E.time = 0; E.needFirst = true; let codec = null;
      if (p.engine === 'codec') { if (!await window.MoshCodec.supported()) continue; codec = this.codec || (this.codec = new window.MoshCodec()); codec.open(S, S, 40); }
      for (let f = 0; f < fr.length; f++) { await idle(); if (me !== this.run) return; const bloom = !!p.bloomAuto && f > fr.length - 9; E.frame('A', fr[f], S, S);
        if (codec) { E.shown = null; await codec.push(fr[f], { bloom, repeat: p.repeat, loss: 0, clean: !f }); if (me !== this.run) return; continue; }
        const q = { ...settle(p, E, bloom) }; q.size = Math.max(1, q.size - 1); const mn = Math.max(1, Math.min(6, q.size - (q.mix > 0 ? 2 : 0))); E.estimate('A', mn); E.spread(E.F, mn); E.buildMask([], false); E.step([q], { bloom, motion: 'A', swirlSpeed: q.swirlSpeed }); }
      if (me !== this.run) return; if (!codec) E.show(0); done(i, (codec ? codec.out : this.cv).toDataURL('image/jpeg', .82));
    }
    this.codec?.close();
  }
}
window.MoshThumbs = Thumbs;
})();
