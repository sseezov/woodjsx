import { test, expect } from './fixtures.js';

test('redirect, back and refresh handle dynamic routes synchronously', async ({ page }) => {
  await page.evaluate(async () => {
    const { h, Routes, Route, initRouter } = core;
    window.visits = 0;
    Routes({ mountTo: '#app', children: [
      Route({ path: '/home', component: () => h('h1', null, 'Home') }),
      Route({ path: '/users/:id', component: () => {
        return h('h1', null, `User ${location.pathname.split('/').pop()}, visit ${++window.visits}`);
      } }),
    ] });
    history.replaceState({}, '', '/home');
    initRouter();
  });
  await expect(page.getByRole('heading')).toHaveText('Home');
  await page.evaluate(() => core.redirect('/users/42/'));
  await expect(page.getByRole('heading')).toHaveText('User 42, visit 1');
  await expect(page).toHaveURL(/\/users\/42$/);
  await page.evaluate(() => core.refreshPage());
  await expect(page.getByRole('heading')).toHaveText('User 42, visit 2');
  await page.evaluate(() => core.navigateBack());
  await expect(page.getByRole('heading')).toHaveText('Home');
  await expect(page).toHaveURL(/\/home$/);
});

test('package exports register routes that work with public navigation', async ({ page }) => {
  await page.evaluate(() => fixtures.mountRoutesFromPackage());
  await expect(page.getByRole('heading')).toHaveText('Home');
  await page.evaluate(() => core.redirect('/settings'));
  await expect(page.getByRole('heading')).toHaveText('Settings');
  await expect(page).toHaveURL(/\/settings$/);
});

test('wildcard handles unknown URLs but never shadows a regular route', async ({ page }) => {
  await page.evaluate(() => {
    const { Routes, Route } = core;
    Routes({ mountTo: '#app', children: [
      Route({ path: '*', component: () => 'Not found' }),
      Route({ path: '/home', component: () => 'Home' }),
    ] });
    history.replaceState({}, '', '/home');
    core.initRouter();
  });
  await expect(page.locator('#app')).toHaveText('Home');
  await page.evaluate(() => core.redirect('/missing'));
  await expect(page.locator('#app')).toHaveText('Not found');
  await page.evaluate(() => core.navigateBack());
  await expect(page.locator('#app')).toHaveText('Home');
});

for (const asyncPage of [false, true]) {
  test(`shared error component handles ${asyncPage ? 'invalid async component' : 'synchronous throw'} and navigation recovers`, async ({ page }) => {
    await page.evaluate(async (asyncPage) => {
      const { h, Routes, Route, redirect } = core;
      const failure = new Error('Page failed');
      const fail = () => { throw failure; };
      Routes({ mountTo: '#app', errorComponent: ({ error }) => {
        if (asyncPage ? !(error instanceof TypeError) : error !== failure) throw new Error('Original error was lost');
        return h('p', { role: 'alert' }, asyncPage ? error.name : error.message);
      }, children: [
        Route({ path: '/home', component: () => h('button', { onClick: () => {} }, 'Home') }),
        Route({ path: '/broken', component: asyncPage ? async () => fail() : fail }),
      ] });
      redirect('/home');
      redirect('/broken');
    }, asyncPage);
    await expect(page.getByRole('alert')).toHaveText(asyncPage ? 'TypeError' : 'Page failed');
    await page.evaluate(() => core.refreshPage());
    await expect(page.getByRole('alert')).toHaveText(asyncPage ? 'TypeError' : 'Page failed');
    await page.evaluate(() => core.redirect('/home'));
    await expect(page.getByRole('button')).toHaveText('Home');
  });
}

test('route error component overrides the shared component, including on wildcard', async ({ page }) => {
  await page.evaluate(() => {
    const { Routes, Route } = core;
    const component = () => { throw new Error('Failed'); };
    Routes({ mountTo: '#app', errorComponent: () => 'Shared error', children: [
      Route({ path: '/broken', component, errorComponent: ({ error }) => `Local: ${error.message}` }),
      Route({ path: '*', component, errorComponent: () => 'Not-found error' }),
    ] });
    return core.redirect('/broken');
  });
  await expect(page.locator('#app')).toHaveText('Local: Failed');
  await page.evaluate(() => core.redirect('/missing'));
  await expect(page.locator('#app')).toHaveText('Not-found error');
});

test('missing handlers and failing error components propagate errors', async ({ page }) => {
  const messages = await page.evaluate(async () => {
    const { Routes, Route, redirect } = core;
    Routes({ mountTo: '#app', children: [
      Route({ path: '/broken', component: () => { throw new Error('Page failed'); } }),
      Route({ path: '/boundary', component: () => { throw new Error('Page failed'); },
        errorComponent: () => { throw new Error('Error component failed'); } }),
    ] });
    const messages = [];
    for (const path of ['/missing', '/broken', '/boundary']) {
      try { redirect(path); } catch (error) { messages.push(error.message); }
    }
    return messages;
  });
  expect(messages).toEqual([
    'No route matches "/missing". Add a Route with path="*" for a not-found page.',
    'Page failed',
    'Error component failed',
  ]);
});

test('route parameters decode once and static segments match literally', async ({ page }) => {
  await page.evaluate(() => {
    core.Routes({ mountTo: '#app', children: [
      core.Route({ path: '/v1.0/:course/:lesson', component: ({ course, lesson }) => course + ':' + lesson }),
      core.Route({ path: '*', component: () => 'Missing' }),
    ] });
    return core.redirect('/v1.0/a%2Fb/hello%20%2520/?x=1');
  });
  await expect(page.locator('#app')).toHaveText('a/b:hello %20');
  await expect(page).toHaveURL(/hello%20%2520\?x=1$/);
  for (const url of ['/v1x0/a/b', '/v1.0/a/%ZZ', '/v1.0//b']) {
    await page.evaluate(url => core.redirect(url), url);
    await expect(page.locator('#app')).toHaveText('Missing');
  }
});

test('followLink handles nested clicks and leaves modified clicks alone', async ({ page }) => {
  await page.evaluate(() => {
    const { h, Routes, Route, followLink } = core;
    Routes({ mountTo: '#app', children: [
      Route({ path: '/home', component: () => h('a', { href: '/next', onClick: followLink }, h('span', null, 'Next')) }),
      Route({ path: '/next', component: () => 'Done' }),
    ] });
    return core.redirect('/home');
  });
  expect(await page.locator('span').evaluate(span => {
    const event = new MouseEvent('click', { ctrlKey: true, cancelable: true, bubbles: true });
    let intercepted;
    document.addEventListener('click', e => {
      intercepted = e.defaultPrevented;
      e.preventDefault();
    }, { once: true });
    span.dispatchEvent(event);
    return intercepted;
  })).toBe(false);
  await page.locator('span').click();
  await expect(page.locator('#app')).toHaveText('Done');
});

test('a late page and async error view cannot overwrite the next route', async ({ page }) => {
  expect(await page.evaluate(async () => {
    const { Routes, Route, redirect } = core;
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    Routes({ mountTo: '#app', children: [
      Route({ path: '/slow', component: () => pending }),
      Route({ path: '/error', component: () => { throw Error('failed'); }, errorComponent: () => pending }),
      Route({ path: '/next', component: () => 'Next' }),
    ] });
    const errors = [];
    for (const path of ['/slow', '/error']) {
      try { redirect(path); } catch (error) { errors.push(error.name); }
    }
    redirect('/next');
    const app = document.querySelector('#app');
    const first = app.textContent;
    finish('Late');
    await pending;
    return [errors, first, app.textContent];
  })).toEqual([['TypeError', 'TypeError'], 'Next', 'Next']);
});
