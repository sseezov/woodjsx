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

test('initWood rejects repeated calls before running App', async ({ page }) => {
  expect(await page.evaluate(async () => {
    try {
      await core.initWood(() => { throw new Error('App was called'); }, '#app');
    } catch (error) {
      return error.message;
    }
  })).toMatch(/only be called once/);
});
