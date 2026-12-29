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
| `reel-scroll.js` | `reel`: the film moved by scrolling: captions, layout and controls |
| `film.js`, `film-gl.js`, `film-views.js` | the film itself, drawn live in WebGL 2: scenes, drawing layer, camera tracks |
| `posters.js` | `posters`: poster row and mission patch |
| `trinity.css` | styles of all parts, scoped under `.tr` |

## Variables set by the page

| Variable | Default | |
|---|---|---|
| `--tr-bg` | `#000` | background, and the ground of the launch after dark. Keep it dark: the flower is made of light. The film is drawn on near-black |
| `--tr-accent` | not set | flower and red paths of the launch. Not set means the poster's own reds |
| `--tr-ink` | `#fff` | text and buttons |
| `--tr-body` | Archivo | text typeface |
| `--tr-head` | same as `--tr-body` | heading typeface |
| `--tr-case` | `uppercase` | capitals in headings and buttons, or `none` |
| `--tr-fade` | `24svh` | height of the soft lower edge of the launch, which fades into whatever is behind it. `0px` for a hard edge |
| `--tr-top` | `84px` | distance of the reel's text from the top of the window when it stands above the drawing (phones, narrow tall windows) |

The page loads the typefaces.

## Files read from `assets/`

- `other/trinity-3d/`: `trinity-flower-flight.json`, `trinity-trajectory.json`, `trinity-rocket-v3.bin`, `trinity-descents.json`, `launch-ground.webp`, `launch-ground-near.webp`, `launch-plants.bin`, `launch-pad-v2.bin`, `trinity-film.bin`, `trinity-film-flight.json`, `trinity-film-descents.bin`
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

## The film

- Every scene is a function of time in a 720 x 972 frame. The canvas fills the screen; the frame sits to the right of the text, or below it on narrow screens.
- Camera moves are B-splines and shots are joined by moving one camera from one to the next, so nothing jumps. Each wire is one curve from contact to chip pad. The cost surface is a mesh and the point on it is simulated. The nose linkage is solved from the servo horn outwards.
- `trinity-film.bin` holds the CAD parts as line drawings: a JSON header (parts, gimbal linkages, board axes), then vertices, faces and feature lines. The gimbals move by their real linkages.
- `trinity-film-flight.json` is height, attitude, gimbal angles (`tilt`, degrees, outer then inner) and motors on, every 0.02 s, from the flight log. The three strips of the climb are the exhaust lines of the nozzles, with the sideways part of the gimbal angle drawn ten times larger. `trinity-film-descents.bin` holds 2400 of the solver's searches: int16 x, y for 54 steps each, then one byte per search that says when its line turns red.
- It loads when the section comes near and draws only while time moves. On slow devices it lowers its resolution. Without WebGL 2 the captions become plain text.
- The clips in `assets/video/trinity-story*.mp4` are no longer used by the module.

## Changes made by the site agent when importing the zip

- Added `trinity.js`, with the markup taken from the zip's `index.html`.
- Pointed the 3D files to `other/trinity-3d/`.
- Added the variables above to `trinity.css`. The defaults look the same as before.
- Left out the real and rebuilt video comparison (`compare.js`, its markup and styles), the demo `index.html` and the font, which the site already has.
