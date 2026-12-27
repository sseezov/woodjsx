export function synchronous(value) {
  if (typeof value?.then === 'function') {
    // A rejected result must not produce a second, unhandled error.
    Promise.resolve(value).catch(() => {});
    throw new TypeError('WoodJSX: components and render() require synchronous content. Use onMount for async work.');
  }
  return value;
}
