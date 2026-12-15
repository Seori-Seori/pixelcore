# Image-first experiment

The original 0.2.0 engine and main branch remain unchanged. This branch tests a different input workflow: image + sparse anchors -> deterministic masks -> existing Shape / PixelBuf interface. The renderer, clock, motion and procedural lighting stay intact.

## First implementation

`extractImageShape(rgba, width, height, options)` accepts already decoded RGBA bytes. It returns a cropped Shape-compatible mask, RGBA bytes, pixel count and centroid in source coordinates.

- Default mode: alpha threshold, suitable for transparent cutouts.
- Seed mode: 4-connected flood fill from one point, restricted to optional integer box [x,y,w,h], RGB Euclidean tolerance against the seed. No semantic segmentation; similar colors can leak, multicolored shapes can split.
- `paintImageShape(pb, asset, {dx,dy,z,mode})` writes masked pixels with the existing depth test. Default unlit avoids applying scene light twice to pre-lit artwork. Albedo mode is explicit and assumes genuinely unlit input; flat normals only.
- Original palette snapping/haze/effects can still alter output. Binary masks discard partial alpha. No hidden-surface reconstruction, inferred depth, normal estimation, temporal segmentation or image-model calls.

```js
import {extractImageShape,paintImageShape} from './assets/engine/pixelcore.js';
const asset = extractImageShape(imageData.data,imageData.width,imageData.height,
  {mode:'seed',seed:[20,30],box:[0,0,100,100],tolerance:45});
paintImageShape(layer,asset,{z:0.5,mode:'unlit'});
```

## Test

From repository root, Node 22+:
```sh
node skills/pixelcore/scripts/image-input-test.mjs
node skills/pixelcore/scripts/selftest.mjs
```
Seven assertions on synthetic RGBA and a mock PixelBuf passed when the exact functions were executed in an isolated JavaScript runtime. The committed Node test, full engine self-test and browser render have not yet been executed. The next experiment must use real image data and real PixelBuf, then connect layer/pivot motion and the existing Nutcracker MIDI cue timeline.

## Direction

Image generation/editing first; model only supplies sparse semantic labels and points if useful. Use measured pixels for shapes, deterministic transformations, explicit layer order and stable masks. Keep original images immutable. Do not claim that four extremal coordinates identify an object or recover occluded parts. Reject ambiguous regions or request correction. Keep generated JS minimal; no general engine rewrite before empirical results.
