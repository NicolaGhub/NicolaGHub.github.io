# Trinity animation

Owned by the Trinity agent. The rules are in `AGENTS.md`, under "The Trinity animation".

## Entry point

```html
<link rel="stylesheet" href="trinity/trinity.css">
<div id="fly-in"></div>
<script type="module">
import {mountTrinity} from './trinity/trinity.js';
mountTrinity(document.querySelector('#fly-in'), {parts: ['launch'], assets: 'assets/'});
</script>
```

- `parts`: any of `launch`, `reel`, `posters`, in the order wanted. Call it more than once to place them in different spots, each part once per page.
- `assets`: base path of the `assets/` folder, ending with a slash.

| File | Part |
|---|---|
| `trinity.js` | entry point and the markup of every part |
| `launch-flower.js` | `launch`: the flight that draws the flower, WebGL 2 |
| `reel-scroll.js` | `reel`: the film moved by scrolling. Paused at Nicola's request until it is redrawn in code: `mountTrinity` skips it, so pages need no change |
| `posters.js` | `posters`: poster row and mission patch |
| `trinity.css` | styles of all parts, scoped under `.tr` |

## Variables set by the page

| Variable | Default | |
|---|---|---|
| `--tr-bg` | `#000` | background, and the ground of the launch after dark. Keep it dark: the flower is made of light. The film is drawn on black |
| `--tr-accent` | not set | flower and red paths of the launch. Not set means the poster's own reds |
| `--tr-ink` | `#fff` | text and buttons |
| `--tr-body` | Archivo | text typeface |
| `--tr-head` | same as `--tr-body` | heading typeface |
| `--tr-case` | `uppercase` | capitals in headings and buttons, or `none` |
| `--tr-fade` | `24svh` | height of the soft lower edge of the launch, which fades into whatever is behind it. `0px` for a hard edge |

The page loads the typefaces.

## Files read from `assets/`

- `other/trinity-3d/`: `trinity-flower-flight.json`, `trinity-trajectory.json`, `trinity-rocket-v3.bin`, `trinity-descents.json`, `launch-ground.webp`, `launch-ground-near.webp`, `launch-plants.bin`, `launch-pad-v2.bin`
- `video/`: `trinity-story.mp4`, `trinity-story-small.mp4`
- `photos/`: the posters, their `-s` versions and the two patches

## The 3D launch site

- The launch opens on a 3D scene: ground, trees, hedges, corn and the pad, with the real direction of the sun.
- It is filmed as if by a drone that circles the pad: slowly by itself, faster while scrolling. When the flower is complete it settles in front of it and only sways.
- With `prefers-reduced-motion` the camera stays still.
- Dragging sideways steers the drone, which goes on by itself four seconds later. With a mouse, dragging up and down tilts it. Vertical swipes still scroll the page.
- It draws only while on screen, and lowers its resolution on slow devices.
- No parent of the container may have `overflow: hidden`, or the scene stops staying in place. `overflow: clip` is fine.
- `launch-pad-v2.bin` uses the rocket's vertex format, in metres. The rocket starts on its holder; the lift is taken out again as it climbs.
- `launch-plants.bin` holds 16 bytes per plant or tuft of leaves: position in cm (3 × int16), width and height (2 × uint8, / 20 = metres), normal (3 × int8), kind (0 leaves, 1 stalk, 2 post), colour (3 × uint8), seed.
- The end of the flight: the two nose halves swing open on their hinges at 2.85 s, the parachute comes out folded, fills from the crown and pulls the cord tight at about 4.7 s. Times come from the ground video. The linkage that opens the nose is not drawn. The halves then come off: set `SHED` to `Infinity` in `launch-flower.js` to keep them attached. The full canopy has the proportions of the real one: 0.8 m wide, 0.29 m deep.
- After the nose opens the measured spin is faster than playback can show, so the module smooths and slows the attitude it draws. The data files are untouched, and so is the path.
- One second after liftoff the firmware commands a quarter turn about the long axis. The climb is slower there, the drone comes closer and an arc shows the measured roll, counted from liftoff (about 93° at its peak). With `prefers-reduced-motion` the drone does not move in.
- Smoke and flames are decoration. The flames stop at the deck of the pad.
- The ground after dark is the cost surface with real relief, drawn at half resolution.
- What is real: the flight. The ground is a photo stitched from the onboard video. Plants stand where the photo shows them, but shapes and most heights are estimated. The rocket and its pad are drawn 23 times larger, its sway 28 times. Beyond 140 m from the pad the ground is a mirrored copy, not the real surroundings.
- `launch-field.webp`, `trinity-rocket.bin`, `trinity-rocket-v2.bin` and `launch-pad.bin` are no longer used by the module.

## Changes made by the site agent when importing the zip

- Added `trinity.js`, with the markup taken from the zip's `index.html`.
- Pointed the 3D files to `other/trinity-3d/`.
- Added the variables above to `trinity.css`. The defaults look the same as before.
- Left out the real and rebuilt video comparison (`compare.js`, its markup and styles), the demo `index.html` and the font, which the site already has.
