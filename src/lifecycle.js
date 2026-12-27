const mounts = new WeakMap();
const unmounts = new WeakMap();

export function registerMount(element, callback) {
  if (callback == null) return;
  mounts.set(element, callback);
  element.setAttribute('data-onmount', '');
}

/**
 * Register synchronous cleanup for an element removed by render().
 * @param {Element} element
 * @param {() => void} callback
 */
export function onUnmount(element, callback) {
  if (!unmounts.has(element)) {
    unmounts.set(element, []);
    element.setAttribute('data-onunmount', '');
  }
  unmounts.get(element).push(callback);
}

function runUnmount(element, errors) {
  const callbacks = unmounts.get(element);
  if (!callbacks) return;
  unmounts.delete(element);
  element.removeAttribute('data-onunmount');
  for (const callback of callbacks) {
    try {
      callback();
    }
    catch (error) {
      errors.push(error);
    }
  }
}

export function cleanRemovedNodes(nodes, errors) {
  for (const node of nodes) {
    if (node.nodeType !== 1 || node.isConnected) continue;

    for (const element of [node, ...node.querySelectorAll('[data-onunmount]')]) {
      if (!element.isConnected) runUnmount(element, errors);
    }
  }
}

export function runMounts(parent, errors) {
  for (const element of parent.querySelectorAll('[data-onmount]')) {
    if (!element.isConnected) continue;
    const callback = mounts.get(element);
    if (!callback) continue;
    mounts.delete(element);
    element.removeAttribute('data-onmount');
    try {
      callback(element);
    }
    catch (error) {
      errors.push(error);
    }
  }
}
