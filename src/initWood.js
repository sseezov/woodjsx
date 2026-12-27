import { initListeners } from './handlers.js';
import { render } from './render.js';
import { initRouter } from './router.js';

let started = false;

export function initWood(App, selector) {
  if (started) throw new Error('WoodJSX: initWood() may only be called once');
  started = true;

  render(selector, App());
  initRouter();
  initListeners();
}
