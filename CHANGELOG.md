# Changelog

## Released — 1.0.2

### Changed

- Canvas adapters (React, Vue, Svelte, Angular) reuse the existing engine and call `resize()` on size changes instead of destroying and rebuilding, retaining scene state.
- Canvas transfers the canvas to the Worker via `transferControlToOffscreen()`, and the Worker draws directly on it; the `bitmaprenderer` / `transferToImageBitmap` approach is removed. Browser requirements changed to support `Worker` and `transferControlToOffscreen()` (no main-thread rendering fallback).
- Worker introduces pointer gesture merging: during scrollbar drags, intermediate pointer moves may be coalesced when rendering falls behind; pointer events report positions actually processed, including the final position, rather than every mouse movement.
- Added the `requestRender` refresh mechanism with `refreshId` request-response synchronization and the `refresh-complete` response type.
- `Input` text areas only draw the scrollbar when `contentHeight > height + 4`.
- Cross-origin or inaccessible stylesheets are skipped during style color collection instead of throwing an error.

### Docs

- Canvas API documentation adds notes on offscreen canvas transfer and scene state retention on resize.
- Grid and ScrollView documentation adds notes on pointer move coalescing during scrollbar drags.
- Development guide updates the Worker renderer description to use `transferControlToOffscreen()`.

### Tests

- Updated Worker transport, ScrollView, virtual Grid, and Vue Canvas reactivity tests.

## Released — 1.0.1

### Improved

- Fix the bug：Cannot use 'import.meta' outside a module.

## Released — 1.0.0

### Added

- Added `Table` with a fixed bold header, vertical scrolling, configurable borders, and optional row selection and select-all. Selection is keyed and preserves keys outside the current rows.
- Added independent `Pagination` with controlled or uncontrolled page and page-size state. Changing the page size requests the first page.
- Exported both components and their types through the React, Vue, Svelte, and Angular adapters, with English and Chinese documentation.
- Added a mixed-control React performance demo comparing direct rendering, `ScrollView`, and virtualized `Grid` layouts.
- Added the opt-in `Canvas` `staticCache` option for reusing supported unchanged top-level subtrees as offscreen layers.

### Improved

- Added a spatial index for hit testing and conservative viewport culling for supported nodes and Group subtrees.
- Improved keyed scene reconciliation, incremental hit-index updates, and reuse of scene and accessibility data.
- Updated the React physics playground to render and interact with multiple objects, including dragging, clearing, and gravity controls.

### Compatibility notes

- `Table` clips its scrollable body but does not virtualize rows. Applications using `Pagination` must slice or fetch their own data.
- `staticCache` is disabled by default and falls back to normal drawing for unsupported scenes. Explicit `requestRender()` invalidates the cache; see the Canvas documentation for its limits.

### Tests

- Added coverage for Table and Pagination behavior, adapters and accessibility, as well as spatial indexing, viewport culling, static caching, and the physics demo.

## Released — 0.9.0

### Added

- Added `ScrollView`, a vertically scrolling container with a fixed viewport, automatic content-height measurement, an optional `contentHeight` override, and wheel, scrollbar, and keyboard interaction.
- Added `Tooltip` and `Popover` for text hints and interactive popup content. Popups can extend beyond a `ScrollView` but remain within the Canvas.
- Added `Alert` with information, success, warning, and error styles, and an optional close button.
- Added the page-level `message` API with stacked messages, automatic or manual dismissal, and four feedback styles.
- Added `InputNumber` with nullable numeric values, decimal steps, range handling, keyboard interaction, and Form support.
- Added `Stack` for automatic horizontal or vertical arrangement, and `Flex` for opt-in growth, shrinkage, and wrapping. Flex resizing is supported only for the component dimensions listed in its documentation.
- Exported the new components and APIs through the React, Vue, Svelte, and Angular adapters.

### Changed

- `FormItem` can bind one supported direct control alongside other children. Use `formItemControl` to select or exclude controls when multiple candidates are present; multiple selected controls produce a configuration error.
- Form submission now calls `onSubmit(values, errors?)` after normal validation, including ordinary validation failures. Check `errors` before submitting values. `onInvalid(errors, values)` is reserved for validation exceptions and configuration conflicts. Angular's `formSubmit` emits `values` on success and `{ values, errors }` on ordinary validation failure.
- `FormValue` now includes `null` for empty `InputNumber` fields.
- Improved solid Icon rendering with transparent internal cutouts and outline fallback for line-only icons. Icon documentation previews now use the library's drawing logic.
- Added English and Chinese documentation, navigation entries, and previews for the new components; expanded the React demo. Except for Icon, documentation previews are Canvas illustrations rather than the library components themselves.

### Tests

- Added coverage for form binding and submission, Icon rendering, the new components, framework adapters, and documentation previews.

## Released v0.3.2

### Added

- Extended the `Canvas` `onFrame` callback with `CanvasFrameContext`, providing frame delta time (`deltaTime`), keyed node lookup, single and batch node transform updates, runtime transform override clearing, and render requests.
- Added grouped component navigation and component previews to the bilingual documentation site. Previews use DOM/CSS approximations and are clearly labeled as not being actual Canvas components.

### Improved

- Runtime transform overrides are preserved across scene reconciliations and cleaned up when nodes are unmounted. Clearing an override restores the declarative props.
- Updated the React, Vue, Svelte, and Angular adapters and their public types so each framework's `onFrame` callback receives the new frame context.
- Expanded the Chinese and English Canvas API documentation with details about the frame context and node transform APIs; streamlined and aligned the structure of the multilingual READMEs.
- Updated the documentation site's component navigation, branding, and icons, and added local Jekyll build configuration.

### Tests

- Added tests for frame context, node lookup, runtime transform override persistence and clearing, `onFrame` execution order, and the `deltaTime` cap.
