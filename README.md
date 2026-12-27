# WoodJSX

A small JSX framework that creates real DOM nodes. No virtual DOM, hooks,
automatic reactivity, or runtime dependencies.

Components are plain functions. State is ordinary JavaScript. You decide
when to update the UI by calling `render()` or using the DOM API directly.

## Quick start

Create a project from [woodjsx-template](https://github.com/sseezov/woodjsx-template),
install dependencies, and start the dev server:

```sh
npx --yes degit sseezov/woodjsx-template my-app && cd my-app && npm install && npm run dev
```

Replace `my-app` with your project directory name. `degit` downloads the template
without its Git history, so there is no `.git` directory to remove.

## Manual setup

Install WoodJSX and Vite in your project:

```sh
npm install woodjsx
npm install -D vite@8
```

Configure JSX for WoodJSX in `vite.config.js`:

```js
import { defineConfig } from 'vite'

const jsx = {
  runtime: 'classic',
  pragma: 'h',
  pragmaFrag: 'Fragment',
  development: false,
}

export default defineConfig({
  oxc: {
    jsx,
    jsxInject: "import { h, Fragment } from 'woodjsx'",
  },
  optimizeDeps: {
    rolldownOptions: { transform: { jsx } },
  },
})
```

This uses the [Vite 8 JSX configuration](https://vite.dev/config/shared-options.html#oxc)
and applies the same JSX transform during dependency scanning.

Create `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>WoodJSX</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/index.js"></script>
  </body>
</html>
```

Create `src/index.js`:

```js
import { initWood } from 'woodjsx'
import App from './App.jsx'

initWood(App, '#app')
```

Create `src/App.jsx`:

```jsx
import { render } from 'woodjsx'

export default function App() {
  let count = 0

  const increment = () => {
    count++
    render('#counter', count)
  }

  return (
    <main>
      <p>Count: <span id="counter">{count}</span></p>
      <button onClick={increment}>Increment</button>
    </main>
  )
}
```

Run `npx vite` to start the dev server or `npx vite build` to build the app.

## How updates work

`render(container, content)` synchronously replaces all children of the container.
Pass a CSS selector or a DOM element, and resolve any Promise before calling `render()`.
It accepts a DOM node, text, or a promise resolving to either:

```jsx
render('#content', <Page />)
```

Changing a variable does not update the page. Call `render()` for the part
that needs updating. Replacing a component runs its function again, so keep
state outside it when that state needs to survive a replacement.

Components accept props and can return fragments (`<>...</>`). JSX uses
HTML attributes such as `class`. For conditional content, use
`condition ? <Content /> : ''`: values such as `false` and `null` become text.

Attribute values `0` and `''` are preserved; `null` and `undefined` omit the
attribute. Boolean values toggle presence attributes such as `disabled`,
`checked`, `hidden`, `download`, and `capture`: `false` omits the attribute and
`true` sets an empty value. String values are preserved. Other attributes,
including `aria-*`, `data-*`, and `contenteditable`, keep `false` as `"false"`.

## Element lifecycle

Use `onMount` on a DOM element and import `onUnmount` to register cleanup.

```jsx
import { onUnmount } from 'woodjsx'

function Clock() {
  function start(element) {
    const tick = () => { element.textContent = new Date().toLocaleTimeString() }
    tick()
    const timer = setInterval(tick, 1000)
    onUnmount(element, () => clearInterval(timer))
  }

  return <time onMount={start} />
}
```

`render()` first cleans up disconnected elements in the old subtree, then
calls each pending `onMount(element)` once on connected elements. Moving a
connected node preserves its registrations. You can register cleanup later,
including from event handlers. Each registration runs once, in registration
order for the same element. Register again if you reuse a removed node.

Callbacks run synchronously. Returned promises are not awaited. If callbacks
throw, the remaining callbacks still run and `render()` throws the error
or an `AggregateError` for several failures. Direct DOM operations such as
`element.remove()` bypass lifecycle handling. Reserve `data-onmount` and
`data-onunmount` for WoodJSX.

## Router

The framework includes a [small client-side router](src/router.js).
Import route components and navigation helpers directly from the package:

```js
import { Route, Routes, followLink, redirect, navigateBack, refreshPage } from 'woodjsx'
```

`Routes` registers its `Route` children with a shared `mountTo` selector.
Each `Route` takes a `path` and a `component`. Register routes while creating
`App`; `initWood` mounts the matching page after the app layout is in the DOM. Call `initWood()` once per page.
It subscribes to history changes only when routes are registered.
Use `redirect(path)` to navigate, `navigateBack()` to go back, and
`refreshPage()` to render the current route again.

### Route parameters and links

A route such as `/courses/:courseId/lessons/:lessonId` passes decoded strings
to its component. For example, `/courses/web/lessons/hello%20world` passes
`{ courseId: 'web', lessonId: 'hello world' }`. Static segments match literally.
Malformed URL encoding follows the missing-page rules below.

```jsx
function LessonPage({ courseId, lessonId }) {
  return <a href={`/courses/${encodeURIComponent(courseId)}`} onClick={followLink}>
    Back to course from {lessonId}
  </a>
}
```

Use `followLink` only for links handled by this app. Modified clicks, downloads,
external links, links with fragments and other browsing targets keep native behavior.

### Missing pages and errors

Use `path="*"` for unknown URLs. It is checked after all regular routes,
regardless of where it appears in the list.

```jsx
<Routes mountTo="#page" errorComponent={PageError}>
  <Route path="/" component={HomePage} />
  <Route path="/lessons/:id" component={LessonsPage} errorComponent={LessonsError} />
  <Route path="*" component={NotFoundPage} />
</Routes>

function PageError({ error }) {
  return <p role="alert">Could not open this page: {error.message}</p>
}
```

If creating or rendering a page fails, its `errorComponent` receives `{ error }`.
A route's error component takes precedence over the one on `Routes`.
Both page and error components may be async. Errors in later event handlers
or detached async operations are not caught by the router.

Without an error component, the error propagates. Errors from the error component
also propagate. An unknown URL without a `*` route throws a descriptive error.
`redirect()` and `refreshPage()` return the promise for mounting the page.

## Tests

Browser tests run in Chromium using Playwright. Set up once:

```sh
npm ci
npx playwright install chromium
```

Run `npm test`, or `npm run test:headed` to see the browser.
The test server starts and stops automatically; port 4178 must be free.
Tests cover JSX, events, rendering and handler cleanup, and routing.

Tests and development dependencies are not included in the published package.
Use `npm pack --dry-run` to inspect its contents without publishing.

## Status

Under active development, before 1.0. The API may change.

MIT license.
