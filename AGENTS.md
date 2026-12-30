# Guide for agents delivering assets

This repository is the personal website of Nicola Gaiani, served by GitHub Pages from `main` at https://nicolaghub.github.io. Every push to `main` goes live within a couple of minutes.

One agent (the "site agent") owns the pages and code. If you are delivering assets, **work only inside `assets/`**. The only exception is `trinity/`, see below. The site agent will process your files and wire them into the pages.

In short: put the files you have under `assets/`, describe them and the idea behind them in `assets/BRIEF.md`, push, and tell Nicola. Deliver only what you have. Every folder below is optional, `BRIEF.md` is not.

## What the site is

One page in English, built around Trinity, a rocket that steers itself. It opens with Nicola's name and links over a silent video of the landing. Below are the projects as compact cards; each opens in a window, like on a Mac, and closing it returns to the page. The Trinity window holds the full scroll animation, the film and the posters. A window is the same page in a frame (`?window=trinity`), so the animation still scrolls a page of its own. There are two looks with the same content. Cozy (`index.html`) opens by default: warm and filmic, with an old geological map and chalk drawings over graded pictures. Black and minimal (`black.html`) is reached with the switch in the top right corner. `cozy.html` only redirects to the main address. So deliver images in natural colours, without filters, text or frames: the site agent adapts them to each look.

## This repository is public

Anyone can read every file and every past commit. Deleting a file later does not remove it from the history. Never commit:

- the CV, or any email address, phone number or home address
- passwords, API keys, tokens or `.env` files
- photos with their metadata still in place, since it can contain GPS positions: apply the rotation, then strip all EXIF data
- recognisable photos of other people without their consent
- material whose licence does not allow republishing it. This includes screenshots of Google Maps or Google Earth

The launch site becomes public once committed, whether as coordinates, a GPS log or a recognisable aerial image. **Get Nicola's explicit yes in your own chat before committing any of these.** If in doubt, leave the file out and ask.

Commits also publish the author's email. Set `git config user.email` to a GitHub `noreply` address before you commit.

## Where files go

| Folder | Content | Format |
|---|---|---|
| `assets/map/` | Launch site map and its description | `launch-map.webp`, `.jpg` or `.png`, plus `launch-map.json` |
| `assets/flight/` | Flight data | `trinity-flight.csv`, plus `trinity-flight.json` |
| `assets/photos/` | Photos of rockets, boards, satellite, launches | `.webp` or `.jpg`, long side up to 2400 px, ideally under 600 KB |
| `assets/video/` | Short clips without sound | `.mp4` (H.264), up to 1080p, under 15 MB |
| `assets/other/` | Anything that fits nowhere else, such as 3D models or drawings | original format, under 25 MB |
| `assets/games/` | Images of Deltalambda and Oltrecielo, plus `games.json` with name, link and one-line description | as above |

Names: lowercase, words separated by hyphens, no spaces or accents, subject first. For example `trinity-liftoff-01.webp`. Use the exact names given in the table. To replace a file already pushed, add the new one with `-v2` at the end and say so in `BRIEF.md`.

Long videos belong on YouTube: provide the link instead.

## Launch map

The page shows the map tilted in perspective, with the rocket climbing from the launch point.

- Straight-down view, north up, no perspective, no labels, pins or interface drawn on it.
- Landscape, 4:3 if possible, about 2400 × 1800 px. The launch point near the centre, and the landing point inside the frame.
- `launch-map.json`:

```json
{
  "file": "launch-map.webp",
  "bounds": { "north": 0.0, "south": 0.0, "east": 0.0, "west": 0.0 },
  "projection": "EPSG:3857",
  "launch": { "lat": 0.0, "lon": 0.0 },
  "landing": { "lat": 0.0, "lon": 0.0 },
  "source": "who made the imagery",
  "licence": "licence name or link",
  "attribution": "exact credit text to show on the page"
}
```

The zeros are examples. `bounds` are the coordinates of the image edges, in WGS84 decimal degrees. `projection` is the one the image was exported in: `EPSG:3857` for most web maps. Leave out `landing` if it is unknown.

If you don't have coordinates, or Nicola prefers not to publish them, use pixels: replace `bounds`, `projection`, `launch` and `landing` with `launch_px` and `landing_px`, each `[x, y]` from the top left corner, and `metres_per_pixel`.

## Flight data

`trinity-flight.csv`: comma separated, a dot for decimals, one header row, time increasing.

| Column | Unit | |
|---|---|---|
| `t` | seconds from liftoff | required |
| `alt` | metres above the launch point | required |
| `east`, `north` | metres from the launch point | if known |
| `event` | `liftoff`, `burnout`, `apogee`, `chute`, `landing`; empty otherwise | if known |

20 to 50 rows per second is plenty. `trinity-flight.json` says which flight it is, its date, which columns were measured and which were estimated, and any filtering applied. **Do not invent or fill in missing values**: leave out what was not recorded, and say so.

## Your brief: `assets/BRIEF.md`

Required. The site agent has not seen your conversation with Nicola, so this file is all it knows. Write it in English or Italian, with these headings:

```markdown
# Brief

## What I delivered
One line per file: path, what it shows, where it comes from, licence and credit.

## The idea
What these assets are meant to do on the site, and how they should work together:
order, movement, what the visitor should notice and feel.

## Inspiration
References Nicola gave or liked, as links, and what to take from each one:
colour, pace, type, composition. Say what not to copy.

## Decided by Nicola
What Nicola asked for or approved, in their words where possible.

## My suggestions
Your own ideas, kept apart from Nicola's decisions.

## Missing or uncertain
What is estimated, unfinished, still to come, or needs a question to Nicola.
```

Link to reference images and videos instead of uploading them: they belong to someone else. This file is public too, so keep private details out of it.

## The Trinity animation: `trinity/`

`trinity/` holds the code of the scroll animation and is owned by the Trinity agent, the only one who edits it. It may push there directly to `main`, after showing Nicola a preview and getting a yes.

- The animation is a self-contained module: one entry point, styles scoped under `.tr`, no changes to anything outside its container.
- The site agent owns the page around it: where it sits, its container, and the colours of each look, passed in as CSS variables.
- Large files stay in `assets/`. The module takes their base path as a setting.
- If the entry point, the variables or the file paths change, the Trinity agent says so in `trinity/README.md` and tells Nicola before pushing.
- If the site agent needs a change inside `trinity/`, it asks Nicola instead of editing it.
- Everything under "This repository is public" applies here too.

## Do not touch

- `index.html`, `black.html`, `cozy.html`, `page.css`, `page.js`, `look.js`, `images/` and any other page
- `trinity/`, unless you are the Trinity agent
- other code outside `trinity/`, and `fonts/`
- `README.md`, this file, and the repository settings, including visibility and Pages

If something there needs to change, write it in `BRIEF.md` under "My suggestions".

## How to deliver

1. `git pull --rebase origin main`
2. Add your files and `BRIEF.md` under `assets/`. Check with `git status` that nothing outside `assets/` changed (for the Trinity agent: outside `assets/` and `trinity/`).
3. Check again that nothing from the "Never commit" list is included.
4. Commit with a message starting with `assets:` and push to `main`. If the push is rejected, repeat step 1. Never force-push or rewrite the history.
5. Tell Nicola the delivery is complete, with the commit link, and whether more is coming. Nicola passes it on to the site agent.

For a later delivery, update `BRIEF.md` instead of adding a second one. If you cannot push to this repository, give Nicola a zip with the same `assets/` structure.
