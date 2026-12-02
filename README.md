# History Map

A website that shows historical events on a map. Pick a time period on the timeline, then click a point on the map to read about the event.

- No backend, no build step. Plain HTML, CSS, and JavaScript.
- Map: [Leaflet](https://leafletjs.com) with free [OpenStreetMap](https://www.openstreetmap.org) tiles.
- All content is in one file: `content.yaml`.

## Run on your computer

Opening `index.html` by double-clicking it will **not** work. The browser blocks the page from reading `content.yaml` from your disk. Start a small local server instead:

```sh
cd history_map_kevin
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser. Press `Ctrl + C` in the terminal to stop the server.

## Put it online

Any static web host works. Two free options:

- **GitHub Pages**: push this folder to a GitHub repository. Go to *Settings > Pages*, pick the branch, and save.
- **Netlify**: go to https://app.netlify.com/drop and drag this folder onto the page.

After you change `content.yaml`, upload or push the folder again.

## Project files

| File | What it does |
|---|---|
| `content.yaml` | All website content. **This is the only file you need to edit.** |
| `content.yaml.example` | A short example that shows every option. Not used by the website. |
| `assets/` | Put your own images and videos here. |
| `index.html` | Page layout |
| `css/style.css` | Colors and layout |
| `js/` | Code that reads `content.yaml` and builds the page |
| `vendor/` | Leaflet and js-yaml libraries. Do not edit. |

---

## Editing guide

You do not need to know how to code. You only edit `content.yaml` with any text editor (for example Notepad, TextEdit, or VS Code).

### How the file is organized

```yaml
site:        # Website title and subtitle
map:         # Where the map starts
periods:     # The timeline. Each period has a list of events.
  - name: "Ice Age"
    events:
      - title: "First event"
      - title: "Second event"
  - name: "Warm Age"
    events:
      - title: "Another event"
```

- Each period is one button on the timeline. They show in the same order as in the file.
- Each event is one numbered point on the map.

### Add a new period

Copy this block and paste it at the end of the file. Keep the `-` lined up with the other periods.

```yaml
  - name: "Modern Age"
    years: "1500 AD - today"
    description: "A short intro. It shows before anyone clicks a point."
    events:
```

### Add a new event

Copy this block and paste it under `events:` of a period. Keep the `-` lined up with the other events.

```yaml
      - title: "Event headline"
        subtitle: "Smaller line under the headline"
        location: [48.8530, 2.3499]
        media:
          type: image
          url: "assets/my-photo.jpg"
          credit: "Photo: Jane Doe"
          caption: "What the photo shows."
        body: |
          First paragraph.

          Second paragraph. Leave an empty line between paragraphs.
        see_also:
          - text: "Name of the link"
            url: "https://example.com"
        references:
          - "Author, A. (2020). Book Title. Publisher. p. 12."
```

### Event fields

| Field | Required? | What it is |
|---|---|---|
| `title` | **Yes** | Headline |
| `location` | **Yes** | Point on the map: `[latitude, longitude]` |
| `subtitle` | No | Sub-headline |
| `media` | No | Image, video, or YouTube video (see below) |
| `body` | No | Main text |
| `see_also` | No | List of external links |
| `references` | No | List of sources |
| `zoom` | No | How close the map zooms in for this event (1 to 18). Overrides `click_zoom`. |
| `marker_type` | No | Color group of the point, from `map: marker_type` (see "Marker colors") |
| `radius_km` | No | Size of the circle shown around the point when it is selected, in kilometers. `0` = no circle. Overrides the map `radius_km`. |

If you leave out a field that is not required, that part is simply hidden.

### Media types

| `type` | `url` example |
|---|---|
| `image` | `"assets/my-photo.jpg"` or `"https://.../photo.jpg"` |
| `video` | `"assets/my-video.mp4"` or `"https://.../video.mp4"` |
| `youtube` | `"https://www.youtube.com/watch?v=..."` or `"https://youtu.be/..."` |

`credit` and `caption` are optional and work with all types.

### Image size and shape

Images can be any size or shape. On the page, every image sits in the same wide box (16:9), so the layout stays the same from event to event.

- By default, the whole image is shown. Tall or narrow images get empty space on the sides. Small images are not stretched, so they stay sharp.
- To fill the box instead, add `fit: cover` under `media:`. The edges of the image will be cut off, so only use it when the edges are not important.
- Readers can click any image to open it full size in a new tab.

```yaml
        media:
          type: image
          url: "assets/tall-photo.jpg"
          fit: cover
```

Tip: wide images about 1600 x 900 pixels look best and need no empty space.

### Find latitude and longitude

- **Google Maps**: right-click a place. The first line in the menu is `latitude, longitude`. Click it to copy.
- **OpenStreetMap**: right-click a place and choose *Show address*. The numbers are shown at the top left.

Write them as `[latitude, longitude]`, for example `[48.8530, 2.3499]`.

### Add your own image or video

1. Copy the file into the `assets/` folder.
2. In the event, set `type` and `url`. The file name must match exactly, including upper/lower case.

```yaml
        media:
          type: image
          url: "assets/your-photo.jpg"
```

```yaml
        media:
          type: video
          url: "assets/your-video.mp4"
```

Tips:

- Images: use `.jpg`, `.png`, `.webp`, `.gif`, or `.svg`.
- Videos: use `.mp4` (works in all browsers) or `.webm`.
- Keep files small. Big videos load slowly, and GitHub does not accept files over 100 MB. For long videos, upload to YouTube and use `type: youtube` instead.

Only use images and videos you have the right to use, and write the source in `credit`.

### Change map settings

```yaml
map:
  center: [48.0, 8.0]   # Where the map starts
  zoom: 4               # 1 = whole world, 18 = one street
  click_zoom: 6         # How close the map zooms in when a point is clicked
  radius_km: 300        # Circle around a selected point, in kilometers
```

- `click_zoom` is optional. If you leave it out, clicking a point only moves the map to it.
- An event's own `zoom` wins over `click_zoom`, so you can zoom closer on one special place.
- Zoom guide: 2 = most of the world, 4 = a continent, 6 = a large country, 8 = a region, 10 = a city.

### Highlight circle

When a reader selects a point, the map can draw a soft circle around it to show the region the event is about.

- `radius_km` under `map:` sets the circle size for every event. Leave it out for no circles.
- `radius_km` in an event sets the size for that event only. Use `0` to turn the circle off for one event.
- The circle uses the point's color (`marker_type`).
- The map zooms to show the whole circle, but never closer than `click_zoom`. An event's own `zoom` wins.
- Size guide: 100 = a city and its area, 300 = a small country, 600 = a large country, 1500 = a large empire.

```yaml
      - title: "Pax Mongolica"
        location: [48.5, 52.0]
        radius_km: 1500
```

A period can also have its own `center` and `zoom`. If it does not, the map zooms to fit all of its events.

### Marker colors

You can give points different colors, for example one color for wars and another for golden ages.

1. List the types and their colors under `map:`. Pick any names you like.

   ```yaml
   map:
     marker_type:
       prosperity: "#2a9d8f"
       conflict: "#6d2e46"
   ```

2. Add `marker_type` to an event, using one of those names:

   ```yaml
         - title: "The Fronde & Absolutist Consolidation"
           subtitle: "Western Europe"
           location: [48.86, 2.35]
           marker_type: conflict
   ```

- The color shows on the map point and on the number in the side list.
- A legend in the bottom-left corner of the map lists every type and its color, in the same order as in `content.yaml`. The legend shows the names exactly as you write them. For names with spaces, use quotes: `"Golden age": "#2a9d8f"`.
- **Always put colors in quotes.** Without quotes, `#2a9d8f` is read as a note (comment) and the color is lost.
- Colors use the `#rrggbb` format. Find colors with any "color picker" web search.
- Events without `marker_type` use the default red.
- The number on the point turns dark on light colors so it stays readable.

### Common mistakes

| Problem | Fix |
|---|---|
| Used Tab to indent | Use spaces only |
| Lines not lined up | Items at the same level must start at the same column |
| Text has `:` or `#` in it | Put the text in `"double quotes"` |
| Marker color is missing | Put the color in quotes: `"#0000ff"`, not `#0000ff` |
| Text has `"` in it | Use `'single quotes'` around the text, or use `body: \|` with the text on the next lines |
| Forgot the `-` before a new period or event | Each period and each event starts with `- ` |

### If something is wrong

If `content.yaml` has a mistake, the website shows a red box that lists each problem and, for format errors, the line number. Fix those lines, save, and refresh the browser.
