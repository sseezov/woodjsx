import { cleanRemovedNodes, runMounts } from './lifecycle.js';

/**
 * @param {string | Element} container
 * @param {Node | string} content
 */
export function render(container, content) {
  if (typeof content === 'object' && content !== null && 'then' in content && typeof content.then === 'function') {
    throw new TypeError('WoodJSX: await content before calling render()');
  }
  const parent = typeof container === 'string' ? document.querySelector(container) : container;
  if (!parent) throw new Error(`WoodJSX: container not found (${container})`);
  const previousNodes = Array.from(parent.childNodes);

  parent.replaceChildren(content);
  const errors = [];
  cleanRemovedNodes(previousNodes, errors);
  runMounts(parent, errors);
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, 'WoodJSX lifecycle callbacks failed');
}
