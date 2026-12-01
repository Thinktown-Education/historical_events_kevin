import { loadConfig, ConfigError } from './config.js';
import { createTimeline } from './timeline.js';
import { createMap } from './map.js';
import { createPanel } from './panel.js';
import { el, setChildren } from './dom.js';

const CONFIG_FILE = 'content.yaml';

async function main() {
  const config = await loadConfig(CONFIG_FILE);
  const { periods } = config;
  let periodIndex = -1;
  let eventIndex = null;

  document.title = config.site.title;
  document.getElementById('site-title').textContent = config.site.title;
  document.getElementById('site-subtitle').textContent = config.site.subtitle;

  const timeline = createTimeline(document.getElementById('timeline'), periods, (i) => selectPeriod(i));
  const map = createMap(document.getElementById('map'), config.map, (i) => selectEvent(i));
  const panel = createPanel(document.getElementById('panel'), {
    onOverview: () => selectPeriod(periodIndex),
    onEvent: (i) => selectEvent(i),
  });

  function selectPeriod(i, startEvent = null) {
    periodIndex = i;
    eventIndex = null;
    timeline.setActive(i);
    map.showPeriod(periods[i], { fit: startEvent == null });
    if (startEvent != null) {
      selectEvent(startEvent);
    } else {
      panel.showPeriod(periods[i]);
      updateHash();
    }
  }

  function selectEvent(j) {
    const period = periods[periodIndex];
    if (j < 0 || j >= period.events.length) return;
    eventIndex = j;
    map.selectEvent(j, period.events[j]);
    panel.showEvent(period, j);
    updateHash();
  }

  // Hash format: #period-id or #period-id/2 (event number starts at 1).
  function updateHash() {
    const id = periods[periodIndex].id;
    const hash = eventIndex == null ? `#${id}` : `#${id}/${eventIndex + 1}`;
    if (window.location.hash !== hash) history.replaceState(null, '', hash);
  }

  function applyHash() {
    const [id, num] = decodeURIComponent(window.location.hash.slice(1)).split('/');
    const i = Math.max(0, periods.findIndex((p) => p.id === id));
    const j = Number.parseInt(num, 10) - 1;
    selectPeriod(i, j >= 0 && j < periods[i].events.length ? j : null);
  }

  window.addEventListener('hashchange', applyHash);
  applyHash();
}

function showError(err) {
  console.error(err);
  const isConfig = err instanceof ConfigError;
  const title = isConfig ? err.message : 'Something went wrong while starting the page.';
  const problems = isConfig ? err.problems : [String(err?.message || err)];

  const box = document.getElementById('error');
  setChildren(
    box,
    el('h2', { text: title }),
    problems.length > 0 && el('ul', {}, problems.map((p) => el('li', { text: p }))),
  );
  box.hidden = false;
  document.querySelector('.layout').hidden = true;
  document.getElementById('timeline').hidden = true;
}

main().catch(showError);
