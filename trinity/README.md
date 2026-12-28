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
| `--tr-bg` | `#000` | background. The launch and the film are drawn on black |
| `--tr-ink` | `#fff` | text and buttons |
| `--tr-body` | Archivo | text typeface |
| `--tr-head` | same as `--tr-body` | heading typeface |
| `--tr-case` | `uppercase` | capitals in headings and buttons, or `none` |

The page loads the typefaces.

## Files read from `assets/`

- `other/trinity-3d/`: `trinity-flower-flight.json`, `trinity-trajectory.json`, `trinity-rocket.bin`, `trinity-descents.json`, `launch-field.webp`
- `video/`: `trinity-story.mp4`, `trinity-story-small.mp4`
- `photos/`: the posters, their `-s` versions and the two patches

## Changes made by the site agent when importing the zip

- Added `trinity.js`, with the markup taken from the zip's `index.html`.
- Pointed the 3D files to `other/trinity-3d/`.
- Added the variables above to `trinity.css`. The defaults look the same as before.
- Left out the real and rebuilt video comparison (`compare.js`, its markup and styles), the demo `index.html` and the font, which the site already has.
