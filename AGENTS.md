# Working on WoodJSX

Read README.md and the relevant browser specs before changing behavior.
Check src/index.js for public exports and index.d.ts for consumer types.
Keep the runtime dependency-free and usable as native ES modules.

## Ownership

- src/h.js creates real nodes and invokes components. Preserve one-level
  child flattening, HTML attribute semantics and SVG namespaces.
- src/handlers.js delegates events. Keep registration weakly keyed by
  element, including for JSX trees that never reach the document.
- src/render.js replaces children synchronously. src/lifecycle.js owns
  cleanup and mounting. Preserve connected nodes and run all callbacks
  before reporting errors.
- src/initWood.js guards startup. src/router.js handles history, route
  selection, synchronous page components and route errors.
- src/synchronous.js guards component results and rendered content.
  Keep startup and navigation synchronous. Use onMount or event handlers
  for async work and handle failures inside those callbacks.
- Keep application-specific fetching, authentication and UI outside the runtime.

## Verification

Update README.md, index.d.ts and relevant tests together for public API
changes. Prefer tests of observable behavior through package exports.
Use a fresh document for each initialization scenario.

- Install dependencies with npm ci. Install Chromium with
  npx playwright install chromium when needed.
- Run npm test for browser coverage when authorized. Playwright starts
  its own server on port 4178. Report which checks actually ran.
- For type changes, install a local npm pack tarball in a temporary
  consumer and check valid and invalid TSX calls with tsc --noEmit.
- Inspect npm pack --dry-run before release. Check that src, index.d.ts,
  README.md and LICENSE are included.

The patch, minor and major scripts both change the version and publish
to npm. Use them only for an explicitly requested release.
