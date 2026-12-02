import { el, setChildren, applyMarkerColors } from './dom.js';

export function createPanel(container, { onOverview, onEvent }) {
  function showPeriod(period) {
    const events = period.events;
    setChildren(
      container,
      period.years && el('p', { className: 'panel-kicker', text: period.years }),
      el('h2', { className: 'panel-headline', text: period.name }),
      period.description.map((p) => el('p', { className: 'panel-text', text: p })),
      events.length > 0
        ? [
            el('h3', { className: 'panel-section-title', text: 'Places on the map' }),
            el(
              'ol',
              { className: 'event-list' },
              events.map((event, i) => {
                const number = el('span', { className: 'event-number', text: String(i + 1) });
                applyMarkerColors(number, event.marker);
                return el(
                  'li',
                  {},
                  el(
                    'button',
                    { type: 'button', className: 'event-link', onClick: () => onEvent(i) },
                    number,
                    el('span', { text: event.title }),
                  ),
                );
              }),
            ),
          ]
        : el('p', { className: 'panel-empty', text: 'No events for this period yet.' }),
    );
    container.scrollTop = 0;
  }

  function showEvent(period, i) {
    const event = period.events[i];
    const total = period.events.length;
    const media = event.media;

    setChildren(
      container,
      el(
        'div',
        { className: 'panel-nav' },
        el('button', { type: 'button', className: 'nav-overview', onClick: onOverview, text: `← ${period.name}` }),
        el('span', { className: 'nav-count', text: `${i + 1} / ${total}` }),
        el('button', {
          type: 'button',
          className: 'nav-arrow',
          'aria-label': 'Previous event',
          disabled: i === 0,
          text: '‹',
          onClick: () => onEvent(i - 1),
        }),
        el('button', {
          type: 'button',
          className: 'nav-arrow',
          'aria-label': 'Next event',
          disabled: i === total - 1,
          text: '›',
          onClick: () => onEvent(i + 1),
        }),
      ),
      el(
        'article',
        { className: 'event' },
        el('h2', { className: 'event-headline', text: event.title }),
        event.subtitle && el('p', { className: 'event-subheadline', text: event.subtitle }),
        media && renderMedia(media, event.title),
        media?.credit && el('p', { className: 'media-credit', text: media.credit }),
        media?.caption && el('p', { className: 'media-caption', text: media.caption }),
        event.body.length > 0 &&
          el('div', { className: 'event-body' }, event.body.map((p) => el('p', { text: p }))),
        event.seeAlso.length > 0 &&
          el(
            'section',
            { className: 'event-section' },
            el('h3', { className: 'panel-section-title', text: 'See also' }),
            el(
              'ul',
              {},
              event.seeAlso.map((link) =>
                el(
                  'li',
                  {},
                  el('a', { href: link.url, target: '_blank', rel: 'noopener noreferrer', text: link.text }),
                ),
              ),
            ),
          ),
        event.references.length > 0 &&
          el(
            'section',
            { className: 'event-section' },
            el('h3', { className: 'panel-section-title', text: 'References' }),
            el('ol', { className: 'references' }, event.references.map((ref) => el('li', { text: ref }))),
          ),
      ),
    );
    container.scrollTop = 0;
  }

  return { showPeriod, showEvent };
}

function renderMedia(media, title) {
  if (media.type === 'image') {
    const img = el('img', { src: media.url, alt: media.caption || title, loading: 'lazy' });
    const frame = el(
      'div',
      { className: `event-media image-frame fit-${media.fit}` },
      el(
        'a',
        {
          href: media.url,
          target: '_blank',
          rel: 'noopener noreferrer',
          title: 'Open full-size image',
          'aria-label': 'Open full-size image in a new tab',
        },
        img,
      ),
    );
    showErrorOnFail(img, `Image could not be loaded: ${media.url}`, frame);
    return frame;
  }
  if (media.type === 'video') {
    const video = el('video', { src: media.url, controls: true, preload: 'metadata' });
    showErrorOnFail(video, `Video could not be loaded: ${media.url}`);
    return el('div', { className: 'event-media' }, video);
  }
  return el(
    'div',
    { className: 'event-media video-frame' },
    el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${media.youtubeId}`,
      title,
      allow: 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin',
      loading: 'lazy',
    }),
  );
}

function showErrorOnFail(mediaElement, message, replaceTarget = mediaElement) {
  mediaElement.addEventListener(
    'error',
    () => replaceTarget.replaceWith(el('p', { className: 'media-error', text: message })),
    { once: true },
  );
}
