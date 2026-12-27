# WoodJSX

WoodJSX creates real DOM nodes from JSX. Components are functions. State is
ordinary JavaScript. The runtime has zero dependencies.

WoodJSX is small enough to read in one sitting. If anything is unclear,
start with the [public exports](src/index.js) and follow the imports through
the [source code](src/). You can also read the installed version directly
in `node_modules/woodjsx/src/`.

## Migrating from 1.0

Version 1.1 changes the component contract. Root, nested, route and error
components must return immediately. A Promise or thenable returned by a
component triggers a synchronous TypeError. A route can handle this through
its error component. An invalid component may already have started work
before returning a Promise. WoodJSX cannot cancel that work.

Move requests to [onMount](#async-data-loading) and return a loading view.
Remove Promise chains from initWood, redirect and refreshPage. Use try/catch
for startup and navigation failures. Handle asynchronous failures inside
the event or lifecycle callback that starts the operation.

## Core principles

- JSX runs immediately. Inserting a node twice moves it to the second parent.
- Update the smallest affected subtree with `render()`. For changes like
  `input.value`, use the DOM directly to keep focus and selection.
- Own timers, workers and requests in the element that needs them.
- Use closures and explicit updates. WoodJSX has no hooks, virtual DOM,
  automatic reactivity or keyed list reconciliation.

## Public API

Import from `woodjsx`. This guide targets 1.1. Check `npm ls woodjsx` in
existing apps and generated templates before using version-specific features.

| Export | Result | Contract |
| --- | --- | --- |
| `h(tag, props, ...children)` | Node or component result | Classic JSX factory |
| `Fragment` | `'Fragment'` | Factory marker for `<>...</>` |
| `initWood(App, container)` | `void` | Mount layout, mount initial route, then enable events |
| `render(container, content)` | `void` | Replace children synchronously |
| `onUnmount(element, cleanup)` | `void` | Register a zero-argument cleanup function |
| `Route({ path, component, errorComponent? })` | Route definition | Describe one page |
| `Routes({ mountTo, children, errorComponent? })` | `void` | Register an array of route definitions |
| `redirect(path)` | `void` | Push history and mount the destination |
| `refreshPage()` | `void` | Remount the current route |
| `navigateBack()` | `void` | Request browser history traversal |
| `followLink(event)` | `void` | Handle eligible link clicks |

## Quick start

Create a project from [woodjsx-template](https://github.com/sseezov/woodjsx-template),
install dependencies, and start the dev server:

```sh
npx --yes degit sseezov/woodjsx-template my-app && cd my-app && npm install && npm run dev
```

Check the generated package.json for the WoodJSX version. For 1.1, use the
manual setup with a 1.1 package.

Replace `my-app` with your project directory name. `degit` downloads the template
without its Git history, so there is no `.git` directory to remove.

## Manual setup

Install WoodJSX and Vite in your project. For a local checkout, run
`npm pack` in the framework directory and substitute the resulting tarball
path for `woodjsx@^1.1` in the first command.

```sh
npm install woodjsx@^1.1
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

## JSX

Use `class`, `for` and HTML attribute names. A function component receives
one props object. Its `children` property is an array, even for one child.
Each factory call flattens child arrays one level. Use `flatMap` when
each item produces several siblings.

```jsx
function Panel({ title, children }) {
  return <section><h2>{title}</h2>{children}</section>
}

function Inbox({ messages, busy }) {
  return (
    <Panel title="Inbox">
      {busy ? <p>Loading…</p> : []}
      <ul>{messages.map(message => <li>{message.subject}</li>)}</ul>
    </Panel>
  )
}
```

| Child expression | DOM result |
| --- | --- |
| `{[]}` | Zero nodes |
| `{''}` | Empty text node |
| `{false}`, `{true}`, `{null}`, `{undefined}`, `{0}` | Literal text from `String(value)` |
| `{node}` | The same node, moved if already attached |
| `<>...</>` | A DocumentFragment whose children move into the parent |

### Attributes

- `null` and `undefined` omit ordinary attributes. Other values become strings,
  including `false` on `aria-*`, `data-*` and `contenteditable`.
- For HTML boolean attributes such as `checked`, `disabled` and `required`,
  `false`, numeric `0` and nullish values omit the attribute. Other values
  set an empty attribute. Even `disabled="false"` disables the control.
- For `hidden`, `download` and `capture`, booleans toggle presence and strings
  retain their values, including `until-found` and filenames.
- `key` and `ref` have no special meaning. Use `onMount` to access the element.
- The factory uses the SVG namespace for `svg`, `path`, `circle`, `rect`,
  `line`, `g`, `defs`, `use`, `text`, `tspan`, `ellipse`, `polygon` and
  `polyline`. For other SVG tags use `document.createElementNS`.

## Rendering and state

`render(container, content)` accepts a CSS selector or an Element. It replaces
the container’s children with one DOM node or text. Wrap siblings in a
fragment. A missing target or a Promise passed as content throws synchronously.
Resolve data before rendering. Keep nested JSX components synchronous.
The same rule applies to the app root, route pages and error components.

Keep instance state in a closure, as in the counter above. Each call to
`App()` creates a new counter. To share state between siblings, keep it in
their parent and pass values and callbacks as props. For state that must
survive page replacement, use a longer-lived owner such as a module.
After a mutation, explicitly update each affected view.

## Events

WoodJSX delegates seven JSX events to `document`. Each event invokes at most
one WoodJSX handler. Automatic cancellation applies only if a handler exists.

| JSX prop | DOM event | Handler lookup | Cancel default |
| --- | --- | --- | --- |
| `onClick` | click | Target or nearest ancestor | No |
| `onContextMenu` | contextmenu | Target or nearest ancestor | Yes |
| `onSubmit` | submit | Target | Yes |
| `onChange` | change | Target | No |
| `onInput` | input | Target | No |
| `onMouseEnter` | mouseenter | Target, capture phase | No |
| `onMouseLeave` | mouseleave | Target, capture phase | No |

During dispatch `event.currentTarget` is the document. For a button with
nested markup, find the button before any asynchronous work.

```jsx
function SaveButton({ save }) {
  async function submit(event) {
    const button = event.target.closest('button')
    button.disabled = true
    try {
      await save()
    } finally {
      button.disabled = false
    }
  }

  return <button type="button" onClick={submit}><span>Save</span></button>
}
```

For other events attach a native listener. Clean up long-lived targets.

```jsx
import { onUnmount } from 'woodjsx'

function Shortcuts({ handleKey }) {
  function mount(element) {
    window.addEventListener('keydown', handleKey)
    onUnmount(element, () => window.removeEventListener('keydown', handleKey))
  }

  return <aside onMount={mount}>Keyboard shortcuts enabled</aside>
}
```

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

## Async data loading

Return a loading block immediately. Register cancellation before the first
`await`. Check the block again after asynchronous work so an old response
cannot update a later page.

```jsx
import { onUnmount, render } from 'woodjsx'

function UsersPage() {
  async function load(container) {
    const controller = new AbortController()
    const { signal } = controller
    onUnmount(container, () => controller.abort())

    try {
      const response = await fetch('/api/users', { signal })
      if (!response.ok) throw new Error('Request failed')
      const users = await response.json()
      if (signal.aborted || !container.isConnected) return
      render(container, <ul>{users.map(user => <li>{user.name}</li>)}</ul>)
    } catch {
      if (!signal.aborted && container.isConnected) {
        render(container, 'Could not load users.')
      }
    }
  }

  return <section onMount={load}>Loading…</section>
}
```

## Router

Register routes once before initialization or inside the root function.
`Routes` registers definitions as a side effect. Keep the registration
outside the returned DOM. The following example replaces the counter app.

```jsx
import { Route, Routes, followLink } from 'woodjsx'

export default function App() {
  Routes({
    mountTo: '#page',
    children: [
      Route({ path: '/', component: () => <h1>Home</h1> }),
      Route({ path: '/users/:id', component: ({ id }) => <h1>User {id}</h1> }),
      Route({ path: '*', component: () => <h1>Page not found</h1> }),
    ],
  })

  return <>
    <a href="/" onClick={followLink}>Home</a>
    <a href="/users/42" onClick={followLink}>User 42</a>
    <main id="page" />
  </>
}
```

Call `initWood(App, '#app')` once. A second call throws even after a
failed first attempt. With routes registered, initialization mounts the
current page and subscribes to `popstate`. The router matches the pathname
in registration order and removes a single trailing slash from non-root
URLs. Serve the app entry HTML on direct visits to client routes.

### Route parameters and links

A route such as `/courses/:courseId/lessons/:lessonId` passes decoded strings
to its component. For example, `/courses/web/lessons/hello%20world` passes
`{ courseId: 'web', lessonId: 'hello world' }`. Static segments match literally.
Malformed URL encoding follows the missing-page rules below.

```jsx
import { followLink } from 'woodjsx'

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
Both components run synchronously. Errors in later event handlers
or detached async operations are not caught by the router.

Without an error component, the error propagates. Errors from the error component
also propagate. An unknown URL without a `*` route throws a descriptive error.
`redirect()` and `refreshPage()` finish mounting before returning.

## Common mistakes

| Symptom | Fix |
| --- | --- |
| A conditional displays “false” | Replace `visible && <Panel />` with `visible ? <Panel /> : []` |
| A CSS class has no effect | Use `class` in JSX |
| A counter resets | Keep its owner mounted and render only the value |
| Clicking a nested icon breaks a button | Use `event.target.closest('button')` |
| A keyboard handler never fires | Register `keydown` with `addEventListener` |
| A timer survives navigation | Register cleanup and replace the subtree through `render()` |
| A component throws a synchronous content error | Resolve it before creating child nodes |
| A page displays “undefined” | Move route registration outside the returned JSX |

## TypeScript

The package includes `index.d.ts`. For TSX use `"jsx": "preserve"`,
`"jsxFactory": "h"`, `"jsxFragmentFactory": "Fragment"` and DOM libraries.
Import `h` and `Fragment` in TSX files so TypeScript can resolve `h.JSX`.
When using explicit imports throughout the app, remove `jsxInject` from
the Vite example to avoid duplicate imports. The declarations cover the
public API, supported JSX events and common HTML and SVG attributes.

## Tests

Browser tests run in Chromium using Playwright. Set up once:

```sh
npm ci
npx playwright install chromium
```

Run `npm test`, or `npm run test:headed` to see the browser.
The test server starts and stops automatically; port 4178 must be free.
Tests cover JSX, events, rendering and lifecycle cleanup, and routing.

Tests and development dependencies are not included in the published package.
Use `npm pack --dry-run` to inspect its contents without publishing.

## License

MIT.
