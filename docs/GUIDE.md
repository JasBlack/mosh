# MOSH: the guide

## What datamoshing is here

A video file holds a few complete pictures (keyframes) and, between them, only what moved plus small corrections. Lose the keyframe and the player keeps moving the wrong picture around.

MOSH has two ways to do that:

- **Motion blocks** finds the movement between every two frames in blocks, from 2 to 128 pixels, on the graphics card. It moves the old picture along that movement, then adds as much of the correction as you allow. Every control works here, and every selection can have its own pixel size.
- **Real codec** encodes the picture with a real video codec (VP8), throws keyframes away at cuts, repeats single frames for blooms and loses some on purpose, then shows whatever the decoder makes of it. It needs a browser with WebCodecs. Its own blocks are 16 pixels, so smaller pixel sizes make no difference; larger ones run the codec at a lower resolution. Strength, reach, push, the hand and input b work here too: the codec is made to encode that movement itself.

## Source

- **open image / video**: pictures, animated GIF, WebP and PNG, and any video the browser can play.
- **live cam**: the camera, mirrored like a mirror. On phones the camera key in the corner of the picture switches front and back.
- **input b**: the next clip, camera or demo. Add as many as eight more, or drop several files at once. The list under the cut key shows the order: click one to make it next, × takes it away.
- **cut to input b** (X): goes to the next clip without a clean frame. The picture of the first is worn by the second. With two clips, press it again to go back; with more, it goes round.
- **motion comes from**: *input b* holds the picture of a still and drags it around with the movement of b. This is the way to mosh a still with a video. *both* keeps a playing, moshed by its own movement, while b pushes it around on top. Where b is still, a repairs itself.

## Mosh

| Control | What it does |
| --- | --- |
| pixel size | The size of the moving pieces, 1 to 128. At 1 every pixel moves by itself. |
| break up | Some blocks split into smaller ones, as a real codec does in busy areas. |
| blocks to liquid | From hard squares to a smooth pull. |
| strength | Multiplies the movement. |
| reach | The movement also drags the still parts around it. |
| push harder on calm clips | MOSH measures how much the clip moves. When little does, it turns up strength and reach by itself, so a fixed camera moshes as well. |
| keep moving | Pixels carry on after the motion stops. |
| ignore small moves | Movement under this many pixels is left out, so only fast parts smear. |
| turn direction | Rotates every movement. 180° plays the smear backwards. |
| new detail | How much correction comes through. 1 gives the normal clip. Near 0 only the movement is left. |
| crush | Coarser corrections, as at a very low bitrate. |
| lost blocks | Blocks whose correction never arrives. |
| colour drift | Colour slides further than light. |
| fade back, clean blocks | Repair: the clean picture fades in, or returns block by block. |

## Bloom

Hold **M** or the bloom key: the movement of that moment is held and repeats. **Force** changes how far each repeat goes; below zero it runs backwards. **Timer** fires blooms by itself. **Clean frame every** at *never* gives a perpetual mosh.

**Cuts.** *Melt through cuts* keeps the old picture when the clip changes, so the new shot drags it around. Off, every cut starts clean. *Melt length* is how long the new clip takes to take over completely, patch by patch. At *no end* the old picture only goes where something moves.

**Sound.** *Bloom on beats* fires a bloom on every beat, *beat sensitivity* decides how much a beat has to stand out, *each beat* how long the bloom lasts. *Loudness drives strength* calms the picture when it is quiet and moves it more when it is loud. Both listen to the clip's own sound, or to a microphone. Beats from a clip are in the export, beats from a microphone only in a recording.

## Push

For stills, and for motion the clip doesn't have. Drag on the picture to push by hand. **Scatter** sends every block its own way. **Strength**, **in / out**, **spin** and **swirl** move the whole frame. They can run always, only where something moves, or only on bloom. **Edges** decides what comes in from outside.

## Mask

Only the selection is moshed. With no selection the whole picture is.

- **pick colour**: a chroma key on any colour. Click again to add shades, up to six. *Tolerance* and *falloff* set the range, *ignore light and shade* keeps a surface selected in its shadows, *tidy specks* removes noise.
- **colour wand**: the connected area of similar colour.
- **smart select**: click a thing and it is followed through the video. More clicks add to it. It runs on WebGPU where the browser has it. Without it the live selection trails behind, and an export still gets every frame right.
- **person**: everybody in the frame, or only face, hair, skin, clothes or the background.
- **brightness** and **what moves**: a range of light, or of speed.
- **brush, lasso, box, oval**: painted by hand. *Follow the motion* makes the area ride along with what is under it, and it starts again where you painted it at every cut or loop.

Alt-click or Alt-drag takes away. Every selection is a layer that is **added**, **cut out** or **kept only** where it overlaps the ones above. Each has shrink / grow, feather, invert and its own **pixel size**.

**Look here** gives a selection a look of its own: liquid on the person, scatter behind. *Mosh the rest too* moshes everything outside the selections with the look of the console. This needs the motion blocks engine.

**Spill** lets moshed pixels leave the selection. At 100% they never come back until a clean frame. **Cut along the blocks** gives the selection a stepped edge.

## Timeline

**timeline** (T) opens a strip under the picture. It plays the clips one after the other, from the start, and it is what **export every frame** exports while it is open.

- **cut**, **clean** and **bloom** land where the line is, while it plays or while it is paused. Drag them to move them, drag the end of a bloom to make it longer, press Delete to remove the selected one. The arrow keys move it a frame at a time.
- At every cut the next clip starts. With no cuts the timeline is the first clip.
- **trim** sets the part of the clip on air that is used. It counts with the timeline closed too. For a still or a demo it sets the length.
- **record moves** plays from the start and keeps every setting you change, every look you pick and every push of your hand. Export renders them with every frame. Change one of those settings by hand later and it lets go of its recorded moves; undo brings them back.
- *Motion comes from: input b* works up to the first cut.

## Before and after

**split** (D) shows the clean clip on the left and the mosh on the right. Drag the line. It is in pictures, recordings and exports too.

## Undo, surprise, share

- **undo** (Ctrl / ⌘ Z) takes back settings, looks, selections and timeline changes, forty steps.
- **surprise me** makes a look nobody chose.
- **copy link to this look** puts the whole look in a web address. Nothing is stored anywhere: whoever opens it has the look in their grid.
- The thumbnails are made from the clip you have open.
- MOSH keeps your clips, selections and timeline in this browser for next time, clips up to 600 MB each. Nothing leaves your computer. Pick a demo to let go of the clip.

## Output

- Output size and shape are set in the output panel. **move picture** lets you drag and zoom the clip inside its frame, each clip on its own.
- Pixel sizes are counted in output pixels, so a look gets finer at a larger size.
- **record** captures live, at 30 frames a second, with the sound of the clip on air, or of the microphone when *sound* is set to it. If the computer drops frames, the recording holds the last one so the timing stays right.
- **export every frame** renders the clip, or the open timeline, one frame at a time however long that takes, with its sound. It keeps the clip's own frame rate up to 60; *30 fps max* makes a lighter file. A still, or a demo, exports ten seconds unless the timeline says otherwise.
- **4K** is meant for exports. Few computers play it live.
- **output window** is a clean picture for a projector, a second screen or OBS.
- **save look** and the link keep settings and colour, light, motion and person layers. Painted and smart selections belong to one clip and are not saved.
