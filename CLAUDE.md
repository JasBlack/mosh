# MOSH

Static site, no build step, plain classic scripts. Part of the JAS.BLACK tool family: follow the family design pack; Fault is the reference build.

- `css/family.css` is a copy of Fault's stylesheet without its look thumbnails. Change it only when Fault changes. MOSH's own rules go in `css/mosh.css`.
- The page must keep working from `file://` (everything but smart select and person).
- A new setting: add its default in `js/looks.js`, a row in `TABS` in `js/app.js`, and a line in `docs/GUIDE.md`. Right-click reset, MIDI, undo, recorded moves, look saving and links then work by themselves. If the shaders need it, add it to `slots()` and `load()` in `js/engine.js`: every selection can carry its own look, so shader settings live in slots.
- Look thumbnails (`looks/NN.jpg`) follow the order of `MOSH_LOOKS`. They are the eye's; any other clip gets its own from `js/thumbs.js`.
- A tick is told its length (`k`, in 1/30 s). Anything that adds up per tick (push, repair, fades) has to scale with it, or 24 and 60 fps exports look different from the preview.
- Preview and export share `tick()`. Whatever happens at a moment on the timeline goes through `span`/`TL`, never through a wall clock.
- Red is for recording only. Labels are lowercase. No emoji. No numbered steps.
- Footer keys must match real shortcuts.
- Bump the version in `index.html` (`.brand-ver` and every `?v=`, so nobody gets old and new scripts mixed) and `README.md` together.
- The green ring on a selected key is 1.5px and even on all four sides. Never add the dark ledge shadow to it, that hides the bottom edge. Keys with a green LED (console tabs, live cam, mask layers) get no ring.
