/* global L */
import { el, applyMarkerColors } from './dom.js';

const FIT_PADDING = L.point(40, 40);
const FIT_MAX_ZOOM = 8;
const DEFAULT_CIRCLE_COLOR = '#b4462b';
const EARTH_CIRCUMFERENCE_M = 40075016.686;

export function createMap(element, mapConfig, onMarkerClick) {
  const map = L.map(element, { center: mapConfig.center, zoom: mapConfig.zoom });
  L.tileLayer(mapConfig.tiles, { attribution: mapConfig.attribution, maxZoom: 19 }).addTo(map);
  if (mapConfig.markerTypes.size > 0) addLegend(map, mapConfig.markerTypes);

  const circleLayer = L.layerGroup().addTo(map);
  const layer = L.layerGroup().addTo(map);
  let markers = [];
  let activeMarker = null;
  let activeCircle = null;
  let periodZoom = mapConfig.zoom;

  map.on('zoomend', () => activeCircle?.update());

  function clearCircle() {
    circleLayer.clearLayers();
    activeCircle = null;
  }

  function showPeriod(period, { fit = true } = {}) {
    clearCircle();
    layer.clearLayers();
    activeMarker = null;
    markers = period.events.map((event, i) => {
      const marker = L.marker(event.location, {
        icon: L.divIcon({
          className: 'event-marker',
          html: `<span>${i + 1}</span>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
        riseOnHover: true,
      });
      marker.bindTooltip(el('span', { text: event.title }), { direction: 'top', offset: [0, -14] });
      marker.on('click', () => onMarkerClick(i));
      marker.addTo(layer);
      marker.getElement().setAttribute('aria-label', event.title);
      applyMarkerColors(marker.getElement(), event.marker);
      return marker;
    });

    const bounds = period.events.length ? L.latLngBounds(period.events.map((e) => e.location)) : null;
    if (period.center) periodZoom = period.zoom ?? map.getZoom();
    else if (bounds) periodZoom = Math.min(map.getBoundsZoom(bounds, false, FIT_PADDING), FIT_MAX_ZOOM);
    else periodZoom = mapConfig.zoom;

    if (!fit) return;
    if (period.center) map.flyTo(period.center, periodZoom);
    else if (bounds) map.flyToBounds(bounds, { padding: FIT_PADDING, maxZoom: FIT_MAX_ZOOM });
    else map.flyTo(mapConfig.center, mapConfig.zoom);
  }

  function selectEvent(i, event) {
    activeMarker?.getElement()?.classList.remove('active');
    activeMarker?.setZIndexOffset(0);
    activeMarker = markers[i];
    activeMarker.getElement().classList.add('active');
    activeMarker.setZIndexOffset(1000);

    clearCircle();
    const zoom = event.zoom ?? mapConfig.clickZoom ?? Math.max(map.getZoom(), periodZoom);
    if (event.radiusKm > 0) {
      const color = event.marker?.color ?? DEFAULT_CIRCLE_COLOR;
      const latlng = L.latLng(event.location);
      // A pixel-sized circle stays centered on the marker; L.circle is shifted north by the map projection.
      const circle = L.circleMarker(latlng, {
        radius: pixelRadius(latlng, event.radiusKm, map.getZoom()),
        interactive: false,
        color,
        weight: 2,
        opacity: 0.9,
        fillColor: color,
        fillOpacity: 0.15,
      }).addTo(circleLayer);
      activeCircle = { update: () => circle.setRadius(pixelRadius(latlng, event.radiusKm, map.getZoom())) };
    }
    if (event.radiusKm > 0 && event.zoom == null) {
      // Show the whole circle, but never zoom in closer than the click zoom.
      const bounds = circleBounds(map, L.latLng(event.location), event.radiusKm);
      map.flyToBounds(bounds, { padding: FIT_PADDING, maxZoom: zoom });
    } else {
      map.flyTo(event.location, zoom);
    }
  }

  return { showPeriod, selectEvent };
}

// Pixels that radiusKm covers at the point's latitude and the given zoom.
function pixelRadius(latlng, radiusKm, zoom) {
  const metersPerPixel = (EARTH_CIRCUMFERENCE_M * Math.cos((latlng.lat * Math.PI) / 180)) / 2 ** (zoom + 8);
  return (radiusKm * 1000) / metersPerPixel;
}

// Box around the drawn circle. Measured at zoom 0; it scales with the map at every zoom.
function circleBounds(map, latlng, radiusKm) {
  const center = map.project(latlng, 0);
  const r = pixelRadius(latlng, radiusKm, 0);
  return L.latLngBounds(map.unproject(center.subtract([r, r]), 0), map.unproject(center.add([r, r]), 0));
}

function addLegend(map, markerTypes) {
  const legend = L.control({ position: 'bottomleft' });
  legend.onAdd = () => {
    const items = [...markerTypes].map(([name, marker]) => {
      const swatch = el('span', { className: 'legend-swatch', 'aria-hidden': 'true' });
      applyMarkerColors(swatch, marker);
      return el('li', {}, swatch, el('span', { text: name }));
    });
    const box = el('div', { className: 'map-legend', 'aria-label': 'Marker colors' }, el('ul', {}, items));
    L.DomEvent.disableClickPropagation(box);
    L.DomEvent.disableScrollPropagation(box);
    return box;
  };
  legend.addTo(map);
}
