# Brief

## What I delivered
Everything comes from Nicola's own project: CAD, flight data, posters and reel. No third-party imagery. No licence has been chosen yet.

- `map/launch-map.webp`: the launch site from above, 2048 × 1536, stitched from the rocket's onboard video. Trees look stretched because of that.
- `map/launch-map.json`: launch and landing points in pixels, and the scale. No coordinates.
- `flight/trinity-flight.csv`: the whole flight, 20 rows per second: time, height, sideways position, events.
- `flight/trinity-flight.json`: what was measured, what was estimated, and how the flight was rebuilt.
- `photos/trinity-poster-flower.webp`: the flight as a flower, over the cost surface of the control algorithm.
- `photos/trinity-poster-snowdrop.webp`: the same flight in green and white.
- `photos/trinity-poster-poppy.webp`: longer rays, wider petals.
- `photos/trinity-poster-blue.webp`: petals coloured by the way the rocket tumbles.
- `photos/trinity-poster-petals.webp`: the top of the flight, close up.
- `photos/trinity-poster-flame.webp`: 6000 simulated launches, each starting tilted, pulled upright by the control.
- `photos/trinity-poster-chase.webp`: three motor torques reach for a moving target.
- `photos/trinity-poster-exploded.webp`: every part of Trinity, from its CAD model.
- `photos/trinity-poster-*-s.webp`: the same eight posters, 640 px wide, for thumbnails.
- `photos/trinity-patch-red.webp`, `photos/trinity-patch-black.webp`: the mission patch with a red or a black ring.
- `video/trinity-story.mp4` and `video/trinity-story-small.mp4`: the reel, 97 s, drawn animation without captions or sound. The small one is for phones.
- `other/trinity-3d/trinity-rocket.bin`: light 3D model, 11,432 triangles. 16 bytes per vertex: position as int16 (value / 20000 = metres) plus 2 unused bytes, normal as int8 plus 1 unused byte, colour as 4 uint8.
- `other/trinity-3d/trinity-trajectory.json`: the flight with rotation. Each row: time, x, y, z, quaternion w x y z, km/h, tilt in degrees, motors on.
- `other/trinity-3d/trinity-flower-flight.json`: the first 6.3 s in finer steps, with the drawing weights that shape the flower.
- `other/trinity-3d/launch-field.webp`: the same ground as a square, 280 m wide, launch point at the centre, as the scroll animation uses it.
- `other/trinity-3d/trinity-descents.json`: paths of the control algorithm on the ground. First value 1 is red, 0 is grey; then points in metres.

## The idea
The page opens on the launch site, seen by a fixed camera in the sky. Scrolling makes the rocket climb, and its trail draws the flower of the poster. The ground turns dark and the red paths run to the foot of the stem. The rocket comes down under its parachute. A Launch button plays the same thing.

A working version of this exists as code. It is not in this repository, because the guide has no place for code: Nicola has it as `trinity-codice.zip`. It is plain JavaScript modules and one stylesheet, scoped under `.tr`. It reads the `other/trinity-3d/` files from `assets/flight/`, and `launch-field.webp` from `assets/map/`. It also has a slider between real and rebuilt video, whose clips are not delivered: leave that section out.

## Inspiration
Nicola's own Trinity poster and reel. No external references.

## Decided by Nicola
- "una di quelle cose che scorrendo si evolve, o cliccando"
- "scorrendo il sito, si veda il sito di lancio e scorrendo c'è il razzo che sale, e disegna il fiore. Con telecamera fissa in cielo magari"
- The site will hold several things, not only the rocket.
- The image of the launch site can be public. The real flight videos stay out of this repository.
- Nothing private in this repository. The launch coordinates are not public.

## My suggestions
- Below the opening: the reel moved by scrolling, a row of posters that open full size, and the patch changing ring colour on click.
- `launch.js` could read height and time from `flight/trinity-flight.csv`.

## Missing or uncertain
- **The map is not north-up**, and north is unknown.
- The real flight videos are on YouTube. The links are still to come from Nicola.
- **There are no coordinates to wait for.** All positions are metres from the launch point, along the rocket board's own axes `x` and `y`. They are not east and north, and north is unknown.
- 0 to 19.66 s comes from the motion sensor, corrected with video. After that, rotation comes from video only.
- Between 32 and 34 s the height is uncertain by up to 1.7 m. The barometer was broken and is not used.
- Highest point 81 m, at 3.6 s. Landing at 37.1 s, 25 m from the launch point.
- The flight date is missing.
