import { test, expect } from './fixtures.js';

test('mounts connected elements once and preserves moved nodes', async ({ page }) => {
  const calls = await page.evaluate(async () => {
    const { h, render, onUnmount } = core;
    const calls = [];
    const child = h('span', { onMount(element) {
      calls.push(element === child && element.isConnected);
      onUnmount(element, () => calls.push('cleanup'));
    } });
    const tree = h('div', null, child);
    calls.push('created');
    await render('#app', tree);
    await render('#app', child);
    calls.push('moved');
    await render('#app', '');
    await render('#app', child);
    await render('#app', '');
    return calls;
  });
  expect(calls).toEqual(['created', true, 'moved', 'cleanup']);
});

test('cleans roots and descendants before mounting replacements even after a failure', async ({ page }) => {
  const calls = await page.evaluate(async () => {
    const { h, render, onUnmount, registry } = core;
    const calls = [];
    const child = h('button', { onClick() {} });
    const root = h('div', null, child);
    await render('#app', root);
    onUnmount(root, () => { throw new Error('failed'); });
    onUnmount(root, () => calls.push('root'));
    onUnmount(child, () => calls.push('child'));
    try {
      await render('#app', h('p', { onMount: () => calls.push('mounted') }));
    } catch (error) {
      calls.push(error.message);
    }
    calls.push(Object.keys(registry.handlers.onClick).length);
    return calls;
  });
  expect(calls).toEqual(['root', 'child', 'mounted', 'failed', 0]);
});
