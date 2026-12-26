/* Settings: defaults, and the looks built from them. */
window.MOSH_DEFAULTS = { engine: 'gpu', size: 4, mix: 0, soft: 0, gain: 1, reach: 0, adapt: 1, gate: 0, glide: 0, turn: 0, detail: .3, crush: 0, chroma: 0, heal: 0, fresh: 0, loss: 0, edge: 0,
  bloomForce: 1, bloomAuto: 0, bloomEvery: 3, bloomLen: .8, cleanEvery: 0, melt: 1, meltLen: 0, hear: 'clip', beatBloom: 0, sense: .5, beatLen: .25, loud: 0, kbps: 500, repeat: 1,
  push: 0, pushDir: 0, scatter: 0, zoom: 0, spin: 0, swirl: 0, swirlSize: 3, swirlSpeed: .5, pushMode: 'always', handSize: .16, handForce: 1, spill: 0, snap: 0 };
window.MOSH_LOOKS = [
  ['smear', { detail: .06, size: 4 }],
  ['chunks', { detail: .05, size: 6, mix: .45 }],
  ['pixel dust', { detail: .05, size: 1, gain: 1.5, gate: .4 }],
  ['liquid', { detail: .03, size: 4, soft: 1, glide: .85 }],
  ['melt cut', { detail: .35, size: 4, crush: .25, meltLen: 3.5, gain: 1.3 }],
  ['bloom', { detail: .7, size: 4, bloomAuto: 1, bloomEvery: 2.4, bloomLen: 1.1, bloomForce: 1.1, heal: .01 }],
  ['ghost', { detail: .42, size: 5, crush: .55, chroma: .25 }],
  ['packet loss', { detail: .95, size: 5, loss: .38, crush: .35, fresh: .015, mix: .3 }],
  ['reverse', { detail: .1, size: 4, turn: 180, gain: 1.1, heal: .012 }],
  ['riptide', { detail: .25, size: 5, push: 7, pushDir: 180, scatter: .35, mix: .45, heal: .01 }],
  ['falling', { detail: .3, size: 3, push: 6, pushDir: 270, pushMode: 'moving', glide: .9, heal: .01 }],
  ['tunnel', { detail: .22, size: 4, zoom: 16, heal: .012, edge: 2 }],
  ['whirlpool', { detail: .12, size: 3, spin: 16, zoom: 5, heal: .01, soft: 1, edge: 2 }],
  ['scatter', { detail: .3, size: 5, mix: .5, scatter: .55, heal: .012 }],
  ['boil', { detail: .16, size: 4, swirl: 5, swirlSize: 4, swirlSpeed: .8, soft: 1, heal: .012 }],
  ['colour bleed', { detail: .28, size: 4, chroma: .8, gain: 1.2 }],
  ['real codec', { engine: 'codec', size: 4, kbps: 260, bloomAuto: 1, bloomEvery: 2.4, bloomLen: .5, loss: .12 }],
  ['clean', { detail: 1, size: 4, adapt: 0 }]
];
