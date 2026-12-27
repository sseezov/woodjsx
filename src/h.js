import { synchronous } from './synchronous.js';
import { handlersTypes, registerHandler } from './handlers.js';
import { registerMount } from './lifecycle.js';

// HTML attributes whose presence determines their value.
const booleanAttributes = new Set([
  'allowfullscreen', 'alpha', 'async', 'autofocus', 'autoplay', 'checked', 'controls',
  'default', 'defer', 'disabled', 'formnovalidate', 'inert', 'ismap', 'itemscope',
  'loop', 'multiple', 'muted', 'nomodule', 'novalidate', 'open', 'playsinline',
  'readonly', 'required', 'reversed', 'selected', 'shadowrootclonable',
  'shadowrootdelegatesfocus', 'shadowrootserializable',
]);

const setProps = (element, props) => {
  Object.entries(props).forEach(([key, value]) => {
    if (key === 'onMount') {
      registerMount(element, value);
    }
    else if (handlersTypes.includes(key)) {
      registerHandler(element, key, value);
    }
    else if (value != null) {
      const name = key.toLowerCase();
      if (element.namespaceURI === 'http://www.w3.org/1999/xhtml' && booleanAttributes.has(name)) {
        if (value !== false && value !== 0) element.setAttribute(key, '');
      }
      else if (element.namespaceURI === 'http://www.w3.org/1999/xhtml'
        && ['hidden', 'capture', 'download'].includes(name) && typeof value === 'boolean') {
        // Preserve string values such as hidden="until-found" and download filenames.
        if (value) element.setAttribute(key, '');
      }
      else {
        element.setAttribute(key, String(value));
      }
    }
  });
};

const isSvg = (tag) => [
  'svg', 'path', 'circle', 'rect', 'line', 'g', 'defs',
  'use', 'text', 'tspan', 'ellipse', 'polygon', 'polyline',
].includes(tag);

const toTextNode = (child) => (
  child instanceof Node
    ? child
    : document.createTextNode(String(synchronous(child)))
);

export function h(tag, props, ...children) {
  const flatChildren = children.flat();

  if (tag === 'Fragment') {
    const fragment = document.createDocumentFragment();
    flatChildren.forEach((child) => fragment.append(toTextNode(child)));
    return fragment;
  }

  if (typeof tag === 'function') {
    return synchronous(tag({ ...props, children: flatChildren }));
  }

  const element = isSvg(tag)
    ? document.createElementNS('http://www.w3.org/2000/svg', tag)
    : document.createElement(tag);

  if (props) {
    setProps(element, props);
  }

  flatChildren.forEach((child) => element.appendChild(toTextNode(child)));

  return element;
}

export const Fragment = 'Fragment';
