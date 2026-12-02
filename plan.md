# History Map Website - Plan

## 1. Goal

Build a static website (no backend) that shows historical events on a map.

- A timeline bar is always visible. The user picks a time period (for example: Ice Age, Warm Age, Middle Age).
- The map shows only the anchor points (markers) for the selected period.
- When the user clicks a marker, a detail panel shows the event story.
- All content comes from one config file (`content.yaml`). A person with no coding skills can change the site by editing only this file.

Reference style: StoryMapJS "Ancient Rome in Chicago" (map + story panel).

## 2. Tech Choices

| Need | Choice | Why |
|---|---|---|
| Map | Leaflet 1.9.4 (already in `vendor/leaflet/`) | Free, small, open source |
| Map tiles | OpenStreetMap tiles (default), set in config | Free, no API key |
| Config parsing | js-yaml 4.1.0 (already in `vendor/js-yaml/`) | YAML is easier to edit than JSON for non-coders |
| Code | Plain HTML + CSS + JavaScript (no build step) | Easy to host and maintain |
| Hosting | GitHub Pages / Netlify / any static host | Free, no server code |

No frameworks, no npm, no build tools.

## 3. File Structure

```
history_map_kevin/
├── index.html          # Page layout, loads CSS/JS
├── content.yaml        # ALL site content (the only file editors touch)
├── README.md           # Project info + editing guide for non-coders
├── AGENTS.md           # Rules and status for AI coding agents (keep updated)
├── css/
│   └── style.css       # Layout and look
├── js/
│   ├── app.js          # Start-up: load config, build UI
│   ├── config.js       # Load + validate content.yaml
│   ├── dom.js          # Safe DOM-building helpers
│   ├── timeline.js     # Timeline widget
│   ├── map.js          # Leaflet map + markers
│   └── panel.js        # Detail panel (headline, media, text, links)
├── assets/             # All local media (images, videos) used by content.yaml
└── vendor/             # Leaflet, js-yaml (already present)
```

## 4. Page Layout

```
+-----------------------------------------------------------+
| Site title / subtitle                                     |
+-----------------------------------------------------------+
| TIMELINE:  [Ice Age] [Warm Age] [Middle Age] [ ... ]      |
+-------------------------------+---------------------------+
|                               |  Headline                 |
|                               |  Sub-headline             |
|            MAP                |  [ Media: image/video/YT ]|
|     (markers for selected     |  Media credit             |
|        time period)           |  Media caption            |
|                               |  Body text                |
|                               |  See also / links         |
|                               |  Data references          |
+-------------------------------+---------------------------+
```

- Desktop: map on the left, panel on the right.
- Mobile (narrow screen): timeline on top, map in the middle, panel below the map.
- Before a marker is clicked, the panel shows the period intro (title + description of the selected period).

## 5. Config File Design (`content.yaml`)

One file, three parts: `site`, `map`, `periods`. Each period has its own list of `events`.

```yaml
site:
  title: "History of Our City"
  subtitle: "A journey through time"

map:
  center: [41.88, -87.63]   # [latitude, longitude]
  zoom: 5
  click_zoom: 6             # Optional. Zoom level when a marker is clicked.
  radius_km: 300            # Optional. Circle (km) around a selected marker; events can override.
  marker_type:              # Optional. Marker color groups; events pick one with marker_type.
    war: "#6d2e46"
  # Optional. Leave as-is to use OpenStreetMap.
  tiles: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  attribution: "&copy; OpenStreetMap contributors"

periods:
  - id: ice-age
    name: "Ice Age"
    years: "115,000 - 11,700 BC"
    description: "Short intro shown before a point is clicked."
    # Optional: move the map when this period is picked
    center: [45.0, -90.0]
    zoom: 4
    events:
      - title: "Glacier reaches the Great Lakes"   # Headline
        subtitle: "About 20,000 years ago"          # Sub-headline
        location: [43.0, -87.9]                     # [lat, lng] of the marker
        media:
          type: image          # image | video | youtube
          url: "assets/glacier.jpg"
          credit: "Photo: Jane Doe / Wikimedia"
          caption: "Artist view of the ice sheet."
        body: |
          First paragraph of the story.

          Second paragraph. Blank line = new paragraph.
        see_also:
          - text: "Wikipedia: Last Glacial Period"
            url: "https://en.wikipedia.org/wiki/Last_Glacial_Period"
        references:
          - "Smith, J. (2010). Ice Ages of North America. p. 45."

  - id: warm-age
    name: "Warm Age"
    years: "..."
    events: []
```

Rules for the config:
- Only `title` and `location` are required for an event. All other fields are optional. If a field is missing, that section is hidden.
- `media.type`:
  - `image` - local path (`assets/x.jpg`) or full URL.
  - `video` - `.mp4` / `.webm` file in `assets/` or URL, shown with `<video controls>`.
  - `youtube` - any normal YouTube link (`youtube.com/watch?v=...` or `youtu.be/...`). Code turns it into an embed link.
- The order of `periods` in the file is the order on the timeline.
- The first period is selected when the page opens.

## 6. Components

### 6.1 Config loader (`config.js`)
- `fetch('content.yaml')` then `jsyaml.load(text)`.
- Check the data and fill in defaults (map tiles, zoom, empty lists).
- If something is wrong, show a clear message on the page, for example:
  `content.yaml: period "Ice Age", event 2 is missing "location".`
- If YAML has a syntax error, show the line number from js-yaml.

### 6.2 Timeline (`timeline.js`)
- A row of buttons, one per period (name + years).
- Clicking a button:
  1. marks it as active,
  2. tells the map to show that period's markers,
  3. resets the panel to the period intro.
- Prev / Next arrows to move between periods.
- Keyboard support: Left / Right arrow keys.
- Scrolls horizontally if there are many periods.

### 6.3 Map (`map.js`)
- Create the Leaflet map with tile URL and attribution from config.
- Keep one `L.layerGroup` per period. On period change, remove the old group and add the new one.
- On period change, fly to the period `center`/`zoom` if set; otherwise fit the map to the period's markers.
- Marker tooltip shows the event title on hover.
- Clicking a marker highlights it and opens the event in the panel.

### 6.4 Detail panel (`panel.js`)
Shows the 8 required items, in this order:
1. Headline (`title`)
2. Sub-headline (`subtitle`)
3. Media (`media.type` + `media.url`)
4. Media credit (`media.credit`)
5. Media caption (`media.caption`)
6. Body text (`body`, split into paragraphs on blank lines)
7. See also / external links (`see_also`, open in a new tab)
8. Data references (`references`)

Also:
- Prev / Next event buttons inside the current period (like StoryMapJS slides).
- "Back to period overview" button.

### 6.5 App start (`app.js`)
- Load config -> set title -> build timeline -> build map -> select first period.
- Support URL hash for sharing, for example `#ice-age/2` opens period `ice-age`, event 2.

## 7. Security Notes

Content comes from a file, but treat it as untrusted text:
- Build DOM with `textContent` and `createElement`, not `innerHTML`, for all config text.
- Only allow `http:`, `https:`, and relative URLs for links and media. Block `javascript:` URLs.
- External links use `target="_blank" rel="noopener noreferrer"`.
- YouTube: extract the video ID with a regex and build `https://www.youtube-nocookie.com/embed/<id>` ourselves. Never put a raw config URL into an iframe.

## 8. Known Limits

- **Opening `index.html` by double-click does not work** in most browsers, because `fetch()` of a local file is blocked (`file://`).
  - Fix for editors: use the hosted site, or run `python3 -m http.server` in the folder and open `http://localhost:8000`.
  - Write this clearly in the editing guide section of `README.md`.
- OpenStreetMap tile servers have a fair-use policy. Fine for a school project; for heavy traffic, switch to another free provider by changing `map.tiles` in config.
- YouTube needs an internet connection.

## 9. Build Steps

1. **Skeleton** - `index.html` with layout, link Leaflet + js-yaml from `vendor/`, empty `css/style.css`.
2. **Config** - write sample `content.yaml` (3 periods, 2-3 events each) and `config.js` loader with validation + error message.
3. **Map** - show the map with tiles from config.
4. **Timeline** - buttons from config; switching changes markers on the map.
5. **Panel** - show all 8 items for a clicked marker; handle missing fields.
6. **Media** - image, mp4 video, and YouTube embed.
7. **Navigation** - prev/next event, period overview, URL hash, keyboard keys.
8. **Styling** - clean look, responsive layout for mobile.
9. **README** - `README.md` with a short project intro, how to run locally, how to deploy, and an editing guide section with: how to add a period, add an event, find lat/lng (right-click in Google Maps or use openstreetmap.org), add an image, common YAML mistakes (indentation, quotes around text with `:`).
10. **Deploy** - push to GitHub Pages (or Netlify drag-and-drop).

## 10. Test Checklist

- [ ] Page loads with the first period selected.
- [ ] Every period button shows the correct markers, and old markers go away.
- [ ] Clicking a marker shows all 8 items.
- [ ] Event with only `title` + `location` shows without errors (empty sections hidden).
- [ ] Image, mp4, and YouTube (both link formats) all display.
- [ ] Bad YAML shows a readable error on the page, not a blank screen.
- [ ] `javascript:` link in config is blocked.
- [ ] Works on Chrome, Safari, Firefox, and a phone-size screen.
- [ ] A non-coder can add a new event by following the editing guide in `README.md` only.
