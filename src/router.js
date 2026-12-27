import { render } from './render.js';

const routes = [];

const registerRoute = (route, mountTo, errorComponent) => {
  const { path, component } = route;
  routes.push({ path, component, mountTo, errorComponent: route.errorComponent ?? errorComponent });
};

export const Routes = (data) => {
  const { children, mountTo, errorComponent } = data;
  children.forEach((child) => registerRoute(child, mountTo, errorComponent));
  return;
};

export const Route = (data) => data;

const segments = (path) => path.replace(/\/$/, '').split('/');

function matchRoute(path, parts) {
  const pattern = segments(path);
  if (pattern.length !== parts.length) return null;

  /** @type {Record<string, string>} */
  const params = {};
  for (const [index, segment] of pattern.entries()) {
    if (segment.startsWith(':')) {
      if (!parts[index]) return null;
      params[segment.slice(1)] = parts[index];
    }
    else if (segment !== parts[index]) return null;
  }
  return params;
}

function navigate(pathname) {
  let parts;
  try {
    parts = segments(pathname).map(decodeURIComponent);
  }
  catch {
    parts = [];
  }

  for (const route of routes) {
    if (route.path === '*') continue;
    const params = matchRoute(route.path, parts);
    if (params) return { route, params };
  }
  return { route: routes.find(route => route.path === '*'), params: {} };
}

export const mountRoute = async () => {
  const { pathname } = window.location;
  const { route, params } = navigate(pathname);
  if (pathname !== '/' && pathname.endsWith('/') && !pathname.endsWith('//')) {
    const url = new URL(window.location.href);
    url.pathname = pathname.slice(0, -1);
    history.replaceState(history.state, '', url.href);
  }
  if (!route) throw new Error(`No route matches "${pathname}". Add a Route with path="*" for a not-found page.`);
  const { component, mountTo, errorComponent } = route;
  try {
    render(mountTo, await component(params));
  }
  catch (error) {
    if (!errorComponent) throw error;
    render(mountTo, await errorComponent({ error }));
  }
};

export const navigateBack = () => {
  history.back();
};

export const redirect = (route) => {
  history.pushState({}, '', `${route}`);
  return mountRoute();
};

export function followLink(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
    || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;

  const link = event.target.closest('a[href]');
  if (!(link instanceof HTMLAnchorElement) || link.origin !== window.location.origin
    || link.hasAttribute('download') || link.hash || (link.target && link.target !== '_self')) return;

  event.preventDefault();
  return redirect(link.href);
}

export const refreshPage = () => {
  const currentUrl = window.location.href;
  history.replaceState({}, '', currentUrl);
  return mountRoute();
};

export async function initRouter() {
  if (!routes.length) return;
  await mountRoute();
  window.addEventListener('popstate', mountRoute);
}
