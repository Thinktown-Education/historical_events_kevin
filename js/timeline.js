import { el } from './dom.js';

export function createTimeline(container, periods, onSelect) {
  let active = -1;

  const buttons = periods.map((period, i) =>
    el(
      'button',
      { type: 'button', className: 'timeline-item', onClick: () => onSelect(i) },
      el('span', { className: 'timeline-name', text: period.name }),
      period.years && el('span', { className: 'timeline-years', text: period.years }),
    ),
  );

  const prev = el('button', {
    type: 'button',
    className: 'timeline-arrow',
    'aria-label': 'Previous period',
    text: '‹',
    onClick: () => go(active - 1),
  });
  const next = el('button', {
    type: 'button',
    className: 'timeline-arrow',
    'aria-label': 'Next period',
    text: '›',
    onClick: () => go(active + 1),
  });
  const track = el('ol', { className: 'timeline-track' }, buttons.map((b) => el('li', {}, b)));

  track.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(active + (e.key === 'ArrowLeft' ? -1 : 1));
    buttons[active].focus();
  });

  container.replaceChildren(prev, track, next);

  function go(i) {
    if (i >= 0 && i < periods.length && i !== active) onSelect(i);
  }

  return {
    setActive(i) {
      active = i;
      buttons.forEach((button, k) => {
        button.classList.toggle('active', k === i);
        if (k === i) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      prev.disabled = i === 0;
      next.disabled = i === periods.length - 1;
      buttons[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    },
  };
}
