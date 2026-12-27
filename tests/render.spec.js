import { test, expect } from './fixtures.js';

test('render updates only the selected container synchronously', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { h, render } = core;
    const app = document.querySelector('#app');
    const other = document.querySelector('#other');
    let clicks = 0;
    const button = h('button', { onClick: () => clicks++ });
    render(other, 'Other');
    render('#app', h('div', null, button));
    render(app, button);
    button.click();
    return { reused: app.firstChild === button, other: other.textContent, clicks };
  })).toEqual({ reused: true, other: 'Other', clicks: 1 });
});

test('passing a Promise throws and keeps the mounted content', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { render } = core;
    render('#app', 'Keep');
    try {
      render('#app', Promise.resolve('Late'));
    } catch (error) {
      return [error instanceof TypeError, document.querySelector('#app').textContent];
    }
  })).toEqual([true, 'Keep']);
});

test('initWood throws on repeated calls before running App', async ({ page }) => {
  expect(await page.evaluate(() => {
    try {
      core.initWood(() => { throw new Error('App was called'); }, '#app');
    } catch (error) {
      return error.message;
    }
  })).toMatch(/only be called once/);
});

test('nested components and Promise children fail before DOM replacement', async ({ page }) => {
  expect(await page.evaluate(() => {
    const { h, render } = core;
    render('#app', 'Keep');
    const invalid = [
      () => h(async () => 'Late', null),
      () => h('div', null, Promise.resolve('Late')),
      () => h(() => Promise.reject(new Error('Failed')), null),
    ];
    return invalid.map(create => {
      try { render('#app', create()); }
      catch (error) { return [error.name, document.querySelector('#app').textContent]; }
    });
  })).toEqual(Array(3).fill(['TypeError', 'Keep']));
});

test('async app startup fails synchronously', async ({ page }) => {
  expect(await page.evaluate(async () => {
    const { initWood } = await import('/src/initWood.js?isolated-startup');
    try { initWood(async () => 'Late', '#app'); }
    catch (error) { return error.name; }
  })).toBe('TypeError');
});
