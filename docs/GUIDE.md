# MOSH: the guide

## What datamoshing is here

A video file holds a few complete pictures (keyframes) and, between them, only what moved plus small corrections. Lose the keyframe and the player keeps moving the wrong picture around.

MOSH has two ways to do that:

- **Motion blocks** finds the movement between every two frames in blocks, from 2 to 128 pixels, on the graphics card. It moves the old picture along that movement, then adds as much of the correction as you allow. Every control works here, and every selection can have its own pixel size.
- **Real codec** encodes the picture with a real video codec (VP8), throws keyframes away at cuts, repeats single frames for blooms and loses some on purpose, then shows whatever the decoder makes of it. It needs a browser with WebCodecs. Its own blocks are 16 pixels, so smaller pixel sizes make no difference; larger ones run the codec at a lower resolution.

## Source

- **open image / video**: pictures, animated GIF, WebP and PNG, and any video the browser can play.
- **live cam**: the camera, mirrored like a mirror. On phones the camera key in the corner of the picture switches front and back.
- **input b**: a second clip, camera or demo.
- **cut to input b** (X): swaps the two without a clean frame. The picture of the first is worn by the second. Press it again to go back.
- **motion comes from**: *input b* holds the picture of a still and drags it around with the movement of b. This is the way to mosh a still with a video. *both* keeps a playing, moshed by its own movement, while b pushes it around on top. Where b is still, a repairs itself. Both need the motion blocks engine.

## Mosh

| Control | What it does |
| --- | --- |
| pixel size | The size of the moving pieces, 1 to 128. At 1 every pixel moves by itself. |
| break up | Some blocks split into smaller ones, as a real codec does in busy areas. |
| blocks to liquid | From hard squares to a smooth pull. |
| strength | Multiplies the movement. |
| keep moving | Pixels carry on after the motion stops. |
| ignore small moves | Movement under this many pixels is left out, so only fast parts smear. |
| turn direction | Rotates every movement. 180° plays the smear backwards. |
| new detail | How much correction comes through. 1 gives the normal clip. Near 0 only the movement is left. |
| crush | Coarser corrections, as at a very low bitrate. |
| lost blocks | Blocks whose correction never arrives. |
| colour drift | Colour slides further than light. |
| fade back, clean blocks | Repair: the clean picture fades in, or returns block by block. |

## Bloom

Hold **M** or the bloom key: the movement of that moment is held and repeats. **Force** changes how far each repeat goes; below zero it runs backwards. **Timer** fires blooms by itself. **Melt through cuts** decides what a cut inside the clip does: melt, or start clean. **Clean frame every** at *never* gives a perpetual mosh.

## Push

For stills, and for motion the clip doesn't have. Drag on the picture to push by hand. **Scatter** sends every block its own way. **Strength**, **in / out**, **spin** and **swirl** move the whole frame. They can run always, only where something moves, or only on bloom. **Edges** decides what comes in from outside.

## Mask

Only the selection is moshed. With no selection the whole picture is.

- **pick colour**: a chroma key on any colour. Click again to add shades, up to six. *Tolerance* and *falloff* set the range, *ignore light and shade* keeps a surface selected in its shadows, *tidy specks* removes noise.
- **colour wand**: the connected area of similar colour.
- **smart select**: click a thing and it is followed through the video. More clicks add to it. It runs on WebGPU where the browser has it. Without it the live selection trails behind, and **export clip** still gets every frame right.
- **person**: everybody in the frame, or only face, hair, skin, clothes or the background.
- **brightness** and **what moves**: a range of light, or of speed.
- **brush, lasso, box, oval**: painted by hand. *Follow the motion* makes the area ride along with what is under it, and it starts again where you painted it at every cut or loop.

Alt-click or Alt-drag takes away. Every selection is a layer that is **added**, **cut out** or **kept only** where it overlaps the ones above. Each has shrink / grow, feather, invert and its own **pixel size**.

**Spill** lets moshed pixels leave the selection. At 100% they never come back until a clean frame. **Cut along the blocks** gives the selection a stepped edge.

## Output

- Output size and shape are set in the output panel. Pixel sizes are counted in output pixels, so a look gets finer at a larger size.
- **record** captures live, at 30 frames a second, without sound. If the computer drops frames, the recording holds the last one so the timing stays right.
- **export clip, every frame** seeks through the clip and renders every frame however long that takes. Clips above 30 frames a second are exported at half their rate. Timed blooms are included, hand moves are not. A still, or a demo, exports ten seconds.
- **output window** is a clean picture for a projector, a second screen or OBS.
- **save look** keeps settings and colour, light, motion and person layers. Painted and smart selections belong to one clip and are not saved.
