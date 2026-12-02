# AGENTS.md

Notes for AI coding agents working on this project. Keep this file up to date as the project changes.

## Project

A static history map website. A timeline picks a time period. The map shows markers for that period. Clicking a marker shows the event story in a side panel. All content lives in `content.yaml`.

- Requirements: [prompt.md](prompt.md)
- Full plan: [plan.md](plan.md)

## Rules

- No backend. No npm, no build step, no frameworks. Plain HTML, CSS, and JavaScript only.
- Use the libraries in `vendor/` (Leaflet 1.9.4, js-yaml 4.1.0). Do not load them from a CDN.
- All site content must come from `content.yaml`. Do not hard-code content in HTML or JS.
- Non-coders edit `content.yaml`. Keep its format simple. If you change its format, update the editing guide in `README.md` and the sample in `plan.md`.
- All local media (images and videos) goes in `assets/`. Do not create other media folders.
- Missing optional fields in an event must hide that section, not break the page.
- Show clear, readable errors on the page when `content.yaml` is invalid.
- Write docs and comments in simple English.

## Security

- Build DOM from config with `textContent` / `createElement`. Do not use `innerHTML` with config text.
- Only allow `http:`, `https:`, and relative URLs. Block `javascript:` and other schemes.
- External links: `target="_blank" rel="noopener noreferrer"`.
- YouTube: extract the video ID and build `https://www.youtube-nocookie.com/embed/<id>`. Never put a raw config URL in an iframe.

## File Layout

```
index.html        page layout
content.yaml      all site content (real project text from testdata.txt)
content.yaml.example  small sample that shows every option; not loaded by the site
testdata.txt      raw research text from the content owner
README.md         project info + editing guide for non-coders
AGENTS.md         this file
plan.md           project plan
css/style.css
js/app.js         start-up, state, URL hash
js/config.js      load + validate content.yaml (all checks and defaults live here)
js/dom.js         el() / setChildren() helpers for safe DOM building
js/timeline.js    timeline widget
js/map.js         Leaflet map + markers
js/panel.js       detail panel
assets/           all local media (images, videos) used by content.yaml; placeholder.svg is used by sample content
vendor/           Leaflet, js-yaml (do not edit)
```

## Run Locally

Opening `index.html` directly (`file://`) does not work because `fetch()` is blocked. Run a local server:

```sh
cd history_map_kevin
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Status

Build steps are listed in `plan.md` section 9. Update this list as work is done.

- [x] Plan written (`plan.md`)
- [x] 1. Skeleton
- [x] 2. Config loader + sample `content.yaml`
- [x] 3. Map
- [x] 4. Timeline
- [x] 5. Panel
- [x] 6. Media
- [x] 7. Navigation
- [x] 8. Styling
- [x] 9. README
- [ ] 10. Deploy (needs the owner's GitHub / Netlify account)

`content.yaml` holds the real project text from `testdata.txt` (5 periods, 66 events). Body text is copied as-is (typos included). The owner's Chinese notes were moved out of the body text into `# Author note:` comments.

Still placeholders in `content.yaml`:

- Marker locations are best guesses.
- All media is sample media, not related to the events: local `assets/` files (`placeholder.svg`, `sample-chart.svg`, `sample-map.png`, `sample-diagram.png`, `sample-sunset.jpg`, `sample-city.jpg`, `sample-portrait.jpg` (450x800), `sample-small.png` (200x150)), picsum.photos images, the MDN `flower.mp4` video, and YouTube video `jNQXAC9IVRw`.
- `see_also` links are Wikipedia guesses. `references` all say "Project research notes (testdata.txt)".

`content.yaml.example` is the old sample content. Keep it working when the config format changes.

## Code Notes

- `config.js` turns raw YAML into a clean object. Other modules trust that object and do not re-check it.
- Event extras beyond the plan: optional `zoom` per event; optional `map.click_zoom` (zoom on marker click; order is event `zoom` > `click_zoom` > fallback that keeps the current zoom or fits the period, never zooming out); `media.type` is guessed from the URL if left out; images have optional `media.fit` (`contain` default, or `cover`); optional `map.marker_type` (name -> `#rrggbb`) with per-event `marker_type` to color markers and side-list numbers.
- Marker colors are applied as CSS variables `--marker-color` / `--marker-text` via `applyMarkerColors()` in `dom.js`. Text color is picked automatically for contrast.
- A bottom-left Leaflet control (`.map-legend`, `addLegend()` in `map.js`) lists all `map.marker_type` entries. It is hidden when no types are defined.
- Highlight circle: `map.radius_km` (default) and per-event `radius_km` (wins; `0` = off), resolved in `config.js` into `event.radiusKm`. `selectEvent()` in `map.js` draws an `L.circleMarker` (pixel radius from `radius_km` at the marker's latitude, updated on `zoomend`) so it stays centered on the marker. Do not switch back to `L.circle`: Web Mercator pulls its center north of the marker. The map fits `circleBounds()` with `click_zoom` as max zoom (event `zoom` wins). A GeoJSON area approach was tried and removed at the owner's request.
- In YAML, an unquoted `#color` is a comment, so the value is empty. `config.js` reports this with a "put the color in quotes" message.
- Images always render in a fixed 16:9 `.image-frame`, wrapped in a link that opens the full-size file in a new tab. `contain` never enlarges small images.
- `el()` children: arrays are flattened, and `null`, `false`, `''` are skipped. Use `setChildren()` instead of `replaceChildren()` when passing arrays.
- Do not put a CSS `transform` on `.event-marker`. Leaflet uses `transform` to position markers. Style the inner `span` instead.
- Browsers cache JS modules. Hard-refresh after editing JS while testing.

## Testing

No automated tests. Check by hand in a browser:

- Switch periods, click markers, use prev/next and the overview button.
- Open a link like `#warm-age/3` directly.
- Break `content.yaml` (bad indent, missing `location`, `javascript:` URL) and check the red error box.
- Narrow the window below 800px for the mobile layout.
