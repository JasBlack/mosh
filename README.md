# MOSH by JAS.BLACK

Version 0.4.0

**A datamoshing instrument for pictures, video and live camera.** Mosh the whole frame, or only the colour, object, person or painted area you pick. By [JAS.BLACK](https://jas.black).

**[The guide: every control, how it works](docs/GUIDE.md)**

![MOSH](docs/screenshot.png)

Everything runs on your own graphics card in the browser. Nothing is uploaded and no account is needed.

## Quick start

1. Open the page in a current desktop Chrome, Edge, Safari or Firefox. WebGL 2 with floating-point rendering is required.
2. The built-in eye is already moshing. Pick a **look**, then tune it in the console on the right.
3. Click **open image / video**, drop a file anywhere, or press **live cam**. Drop onto **input b** to add the next clip, as many as you like.
4. In the **mask** tab pick a tool and click the picture: only that part is moshed.
5. **record** captures what you play, live. **export every frame** renders it frame by frame. Both keep the sound.
6. **timeline** puts trims, cuts, blooms and recorded moves at exact moments.

| Key | Action |
| --- | --- |
| Space | Pause / resume |
| C | One clean frame |
| M (hold) | Bloom |
| X | Cut to the next clip |
| T | Timeline |
| D | Before / after split |
| B | Bypass |
| R | Record / stop |
| P | Save picture |
| S | Show the selection |
| I | Invert the selection |
| V | Show the motion |
| [ and ] | Brush size |
| Ctrl / ⌘ Z | Undo |
| Delete | Remove the selected timeline mark |
| F | Full screen |

Right-click a setting to reset it. Shift + right-click a slider or stage key to put it on a MIDI control (Chrome and Edge).

## Run locally

There is no build step. `index.html` opens straight from disk. *Smart select* and *person* need a web address, so for those start a small server in this folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. To run them with no internet at all, see [vendor/ai/README.md](vendor/ai/README.md).

## Files

```
index.html     the page
css/           family.css (Fault's stylesheet), mosh.css (what MOSH adds), fonts
js/engine.js   WebGL 2: motion search, vector field, mosh, selections
js/codec.js    the real codec engine (VP8 through WebCodecs)
js/ai.js       smart select and person
js/demos.js    the built-in demos (eye, rings, night, koi, head, type)
js/media.js    files, camera, clip timing, MP4 writing
js/sound.js    loudness and beats, microphone, sound under exports
js/timeline.js trims, cuts, blooms and recorded moves
js/thumbs.js   look thumbnails from the open clip
js/keep.js     what was open last time (IndexedDB)
js/looks.js    defaults and looks
js/app.js      the console, selections, recording
js/family-eye.js  the jas.black menu
looks/         look thumbnails, rendered from the engine
```

## Deployment

It is a static folder: push it to a repository with GitHub Pages switched on. `CNAME` already holds `mosh.jas.black`.

## Licence

MIT with the Commons Clause, see [LICENSE](LICENSE). Third-party parts keep their own: mp4-muxer (MIT), Archivo and IBM Plex Mono (SIL OFL). Downloaded on first use, not included: MediaPipe Tasks Vision (Apache 2.0), EdgeTAM and the selfie multiclass model (Apache 2.0).
