/* global jsyaml */

const DEFAULT_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const MEDIA_TYPES = ['image', 'video', 'youtube'];
const IMAGE_FITS = ['contain', 'cover'];
const MAX_ZOOM = 19;
const MAX_RADIUS_KM = 5000;

export class ConfigError extends Error {
  constructor(message, problems = []) {
    super(message);
    this.problems = problems;
  }
}

export async function loadConfig(url) {
  let response;
  try {
    response = await fetch(url, { cache: 'no-cache' });
  } catch {
    throw new ConfigError(`Could not load "${url}".`, [
      'If you opened index.html by double-clicking it, start a local server instead. See README.md.',
    ]);
  }
  if (!response.ok) {
    throw new ConfigError(`Could not load "${url}" (HTTP ${response.status}).`);
  }

  let data;
  try {
    // CORE_SCHEMA keeps values like 2020-01-01 as plain text instead of dates.
    data = jsyaml.load(await response.text(), { schema: jsyaml.CORE_SCHEMA });
  } catch (err) {
    const where = err.mark ? `Line ${err.mark.line + 1}: ` : '';
    throw new ConfigError(`"${url}" has a format error.`, [where + (err.reason || err.message)]);
  }

  const problems = [];
  const config = normalizeConfig(data, problems);
  if (problems.length > 0) {
    throw new ConfigError(`"${url}" has ${problems.length} problem(s) to fix:`, problems);
  }
  return config;
}

function normalizeConfig(data, problems) {
  if (!isObject(data)) {
    problems.push('The file is empty or not in the expected format.');
    return null;
  }
  const site = isObject(data.site) ? data.site : {};
  const config = {
    site: { title: text(site.title) || 'History Map', subtitle: text(site.subtitle) },
    map: normalizeMap(isObject(data.map) ? data.map : {}, problems),
    periods: [],
  };

  if (!Array.isArray(data.periods) || data.periods.length === 0) {
    problems.push('"periods" is missing or empty. Add at least one period.');
    return config;
  }
  const usedIds = new Set();
  data.periods.forEach((period, i) => {
    config.periods.push(normalizePeriod(period, i, usedIds, config.map, problems));
  });
  return config;
}

function normalizeMap(map, problems) {
  const result = {
    center: [20, 0],
    zoom: 2,
    tiles: DEFAULT_TILES,
    attribution: DEFAULT_ATTRIBUTION,
    clickZoom: null,
    radiusKm: 0,
    markerTypes: new Map(),
  };
  if (map.center != null) result.center = latLng(map.center, 'map: "center"', problems) || result.center;
  if (map.zoom != null) result.zoom = zoomLevel(map.zoom, 'map: "zoom"', problems) ?? result.zoom;
  if (map.click_zoom != null) result.clickZoom = zoomLevel(map.click_zoom, 'map: "click_zoom"', problems);
  if (map.radius_km != null) result.radiusKm = radiusKm(map.radius_km, 'map: "radius_km"', problems);
  if (map.tiles != null) {
    const tiles = text(map.tiles);
    if (/^https?:\/\//i.test(tiles)) {
      result.tiles = tiles;
      result.attribution = '';
    } else {
      problems.push('map: "tiles" must start with https://');
    }
  }
  // Leaflet shows attribution as HTML. Removing < and > blocks tags but keeps entities like &copy;.
  if (map.attribution != null) result.attribution = text(map.attribution).replace(/[<>]/g, '');
  if (map.marker_type != null) result.markerTypes = normalizeMarkerTypes(map.marker_type, problems);
  return result;
}

function normalizeMarkerTypes(value, problems) {
  const types = new Map();
  if (!isObject(value)) {
    problems.push('map: "marker_type" must be a list of names and colors, like  history: "#0000ff"');
    return types;
  }
  for (const [rawName, rawColor] of Object.entries(value)) {
    const name = rawName.trim();
    // Unquoted #0000ff is read as a YAML comment, so the value arrives empty.
    if (rawColor == null) {
      problems.push(`map: marker_type "${name}" has no color. Put the color in quotes, like "#0000ff".`);
      continue;
    }
    let color = text(rawColor);
    if (!color.startsWith('#')) color = `#${color}`;
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
      problems.push(`map: marker_type "${name}" color must look like "#0000ff".`);
      continue;
    }
    types.set(name, { color, textColor: readableTextColor(color) });
  }
  return types;
}

function readableTextColor(hex) {
  const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1f2933' : '#ffffff';
}

function normalizePeriod(period, index, usedIds, mapSettings, problems) {
  const fallback = `Period ${index + 1}`;
  if (!isObject(period)) {
    problems.push(`${fallback} is not in the expected format.`);
    return { id: `period-${index + 1}`, name: fallback, years: '', description: [], events: [] };
  }

  const name = text(period.name);
  if (!name) problems.push(`${fallback} is missing "name".`);
  const label = name ? `Period "${name}"` : fallback;

  let id = slug(text(period.id)) || slug(name) || `period-${index + 1}`;
  for (let n = 2; usedIds.has(id); n++) id = `${id}-${n}`;
  usedIds.add(id);

  const result = {
    id,
    name: name || fallback,
    years: text(period.years),
    description: paragraphs(period.description),
    center: period.center == null ? null : latLng(period.center, `${label}: "center"`, problems),
    zoom: period.zoom == null ? null : zoomLevel(period.zoom, `${label}: "zoom"`, problems),
    events: [],
  };

  if (period.events == null) return result;
  if (!Array.isArray(period.events)) {
    problems.push(`${label}: "events" must be a list. Start each event with "- title:".`);
    return result;
  }
  result.events = period.events.map((event, j) => normalizeEvent(event, j, label, mapSettings, problems));
  return result;
}

function normalizeEvent(event, index, periodLabel, mapSettings, problems) {
  const { markerTypes } = mapSettings;
  const fallback = `${periodLabel}, event ${index + 1}`;
  if (!isObject(event)) {
    problems.push(`${fallback} is not in the expected format.`);
    return { title: '', location: [0, 0], body: [], seeAlso: [], references: [] };
  }

  const title = text(event.title);
  if (!title) problems.push(`${fallback} is missing "title".`);
  const label = title ? `${periodLabel}, event "${title}"` : fallback;

  let location = null;
  if (event.location == null) problems.push(`${label} is missing "location".`);
  else location = latLng(event.location, `${label}: "location"`, problems);

  let marker = null;
  const markerType = text(event.marker_type);
  if (markerType) {
    marker = markerTypes.get(markerType) ?? null;
    if (!marker) {
      const known = [...markerTypes.keys()].join(', ') || '(none defined)';
      problems.push(`${label}: marker_type "${markerType}" is not listed under map: marker_type. Known types: ${known}.`);
    }
  }

  return {
    title,
    subtitle: text(event.subtitle),
    location,
    marker,
    zoom: event.zoom == null ? null : zoomLevel(event.zoom, `${label}: "zoom"`, problems),
    radiusKm: event.radius_km == null ? mapSettings.radiusKm : radiusKm(event.radius_km, `${label}: "radius_km"`, problems),
    media: event.media == null ? null : normalizeMedia(event.media, label, problems),
    body: paragraphs(event.body),
    seeAlso: normalizeLinks(event.see_also, label, problems),
    references: list(event.references).map(text).filter(Boolean),
  };
}

function normalizeMedia(media, label, problems) {
  if (!isObject(media)) {
    problems.push(`${label}: "media" needs "type" and "url" lines under it.`);
    return null;
  }
  const rawUrl = text(media.url);
  const type = text(media.type).toLowerCase() || guessMediaType(rawUrl);
  if (!MEDIA_TYPES.includes(type)) {
    problems.push(`${label}: media "type" must be one of: ${MEDIA_TYPES.join(', ')}.`);
    return null;
  }

  const result = { type, credit: text(media.credit), caption: text(media.caption) };
  if (type === 'youtube') {
    result.youtubeId = youtubeId(rawUrl);
    if (!result.youtubeId) {
      problems.push(`${label}: media "url" is not a YouTube video link.`);
      return null;
    }
  } else {
    result.url = safeUrl(rawUrl);
    if (!result.url) {
      problems.push(
        `${label}: media "url" is missing or not allowed. Use a web link (https://...) or a file path like assets/photo.jpg.`,
      );
      return null;
    }
  }
  if (type === 'image') {
    result.fit = text(media.fit).toLowerCase() || 'contain';
    if (!IMAGE_FITS.includes(result.fit)) {
      problems.push(`${label}: media "fit" must be one of: ${IMAGE_FITS.join(', ')}.`);
      return null;
    }
  }
  return result;
}

function normalizeLinks(value, label, problems) {
  return list(value)
    .map((item, k) => {
      const linkText = isObject(item) ? text(item.text) : '';
      const url = safeUrl(isObject(item) ? item.url : item);
      if (!url) {
        problems.push(`${label}: see_also link ${k + 1} is missing "url" or the url is not allowed.`);
        return null;
      }
      return { text: linkText || url, url };
    })
    .filter(Boolean);
}

function guessMediaType(url) {
  if (youtubeId(url)) return 'youtube';
  if (/\.(mp4|webm|ogv|ogg)(\?|#|$)/i.test(url)) return 'video';
  return url ? 'image' : '';
}

function youtubeId(url) {
  const match = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i,
  );
  return match ? match[1] : null;
}

function safeUrl(value) {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(raw, document.baseURI);
    const allowed = ['http:', 'https:'];
    if (window.location.protocol === 'file:') allowed.push('file:');
    return allowed.includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function latLng(value, where, problems) {
  const ok =
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    Math.abs(value[0]) <= 90 &&
    Math.abs(value[1]) <= 180;
  if (!ok) {
    problems.push(`${where} must look like [latitude, longitude], for example [48.85, 2.35].`);
    return null;
  }
  return value;
}

function zoomLevel(value, where, problems) {
  if (typeof value !== 'number' || value < 0 || value > MAX_ZOOM) {
    problems.push(`${where} must be a number from 0 to ${MAX_ZOOM}.`);
    return null;
  }
  return value;
}

function radiusKm(value, where, problems) {
  if (typeof value !== 'number' || value < 0 || value > MAX_RADIUS_KM) {
    problems.push(`${where} must be a number of kilometers from 0 to ${MAX_RADIUS_KM}. Use 0 for no circle.`);
    return 0;
  }
  return value;
}

function paragraphs(value) {
  return text(value)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function list(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function text(value) {
  if (value == null || typeof value === 'object') return '';
  return String(value).trim();
}

function isObject(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}
