function eventType(type, { closest = false, capture = false, preventDefault = false } = {}) {
  return { type, closest, capture, preventDefault, listeners: new WeakMap() };
}

const events = {
  onClick: eventType('click', { closest: true }),
  onSubmit: eventType('submit', { preventDefault: true }),
  onChange: eventType('change'),
  onInput: eventType('input'),
  onMouseEnter: eventType('mouseenter', { capture: true }),
  onMouseLeave: eventType('mouseleave', { capture: true }),
  onContextMenu: eventType('contextmenu', { closest: true, preventDefault: true }),
};

export const handlersTypes = Object.keys(events);

export function registerHandler(element, type, handler) {
  events[type].listeners.set(element, handler);
}

function closestHandler(element, listeners) {
  while (element) {
    if (listeners.has(element)) return listeners.get(element);
    element = element.parentElement;
  }
}

export function initListeners() {
  for (const { type, listeners, closest, capture, preventDefault } of Object.values(events)) {
    document.addEventListener(type, event => {
      const handler = closest ? closestHandler(event.target, listeners) : listeners.get(event.target);
      if (!handler) return;
      if (preventDefault) event.preventDefault();
      handler(event);
    }, capture);
  }
}
