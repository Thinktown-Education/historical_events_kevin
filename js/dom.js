// Small helper to build DOM nodes safely. Text is always set as text, never as HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'className') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  if (children.length > 0) setChildren(node, ...children);
  return node;
}

// Like replaceChildren, but also accepts nested arrays and skips empty values.
export function setChildren(node, ...children) {
  node.replaceChildren(
    ...children.flat(Infinity).filter((child) => child != null && child !== false && child !== ''),
  );
}

// marker comes from map.marker_type in content.yaml; null keeps the default color.
export function applyMarkerColors(node, marker) {
  if (!marker) return;
  node.style.setProperty('--marker-color', marker.color);
  node.style.setProperty('--marker-text', marker.textColor);
}
