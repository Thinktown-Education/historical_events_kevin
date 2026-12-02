/* global L */
import { el, applyMarkerColors } from './dom.js';

const FIT_PADDING = L.point(40, 40);
const FIT_MAX_ZOOM = 8;

export function createMap(element, mapConfig, onMarkerClick) {
  const map = L.map(element, { center: mapConfig.center, zoom: mapConfig.zoom });
  L.tileLayer(mapConfig.tiles, { attribution: mapConfig.attribution, maxZoom: 19 }).addTo(map);
  if (mapConfig.markerTypes.size > 0) addLegend(map, mapConfig.markerTypes);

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
    map.flyTo(event.location, event.zoom ?? mapConfig.clickZoom ?? Math.max(map.getZoom(), periodZoom));
  }

  return { showPeriod, selectEvent };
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
