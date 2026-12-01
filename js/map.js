/* global L */
import { el } from './dom.js';

const FIT_PADDING = L.point(40, 40);
const FIT_MAX_ZOOM = 8;

export function createMap(element, mapConfig, onMarkerClick) {
  const map = L.map(element, { center: mapConfig.center, zoom: mapConfig.zoom });
  L.tileLayer(mapConfig.tiles, { attribution: mapConfig.attribution, maxZoom: 19 }).addTo(map);

  const layer = L.layerGroup().addTo(map);
  let markers = [];
  let activeMarker = null;
  let periodZoom = mapConfig.zoom;

  function showPeriod(period, { fit = true } = {}) {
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
    map.flyTo(event.location, event.zoom ?? Math.max(map.getZoom(), periodZoom));
  }

  return { showPeriod, selectEvent };
}
