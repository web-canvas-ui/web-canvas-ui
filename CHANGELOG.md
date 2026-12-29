# Changelog

## Released — 2.3.0

### Added

- Added the `Counter` component with controlled and uncontrolled values, bounds, step size, and customizable button and text styling.
- Added `Dialog` background and border colors, `footer={null}` to hide its footer, and `hideCancelButton` to show only the confirm button.
- Added `Collapse.borderRadius`, `PopoverContent` background and border colors, and a click trigger for `Tooltip`.
- Added linear gradients with configurable endpoints to `Rect`, and conic and radial gradients to `Circle`.
- Added theme variables for Counter buttons.
- Added `scrollTop` and `scrollDuration` to `ScrollView`, `Grid`, `Menu`, and `Table` for requested scroll positions and optional animated transitions.
- Added optional `onText`, `offText`, `onIcon`, and `offIcon` to `Switch`.
- Added Flex resizing support for `InputNumber`, `Slider`, `GlassSlider`, and stroked rectangles on supported axes.

### Changed

- Dialog headers are now shown only when `title` is supplied.
- Scrollbar thumbs instantly expand around their center while held by touch and return to normal on release or cancellation.
- Button and Counter press feedback now derives from their actual background colors; Counter values default to the theme text color.
- Improved partial repainting for scrollbar interactions, Counter updates, and Worker `CustomDraw` bitmap updates when `staticCache` is enabled and safe.
- React Native Menu supports scrolling, and overflowing Table bodies use a separate native scrolling viewport with a fixed header.

### Fixed

- Highlighted the selected `Dropdown` option when its menu is open.
- Restored `InputNumber` stepper clicks when accessibility is disabled, with the same press feedback as when it is enabled.
- Fixed stale Worker pointer-capture requests affecting completed or reused pointer gestures.
- Fixed Flex sizing and hit regions for supported resizable controls and accounted for rectangle strokes.

### Compatibility notes

- Dialog no longer displays the default `Confirm` title. Set `title` explicitly to display a header.
- A `scrollTop` change requests a clamped position; manual scrolling is temporarily blocked during a `scrollDuration` transition.
- React Native Table's separate scrolling body is clipped to its viewport, excluded from parent Canvas exports, and may stack differently from Canvas content.

### Docs

- Added Counter documentation and updated the English and Chinese component and theme guides, including scrolling, Switch labels, and partial repaint behavior.

## Released — 2.2.0

### Added

- Added the uni-app x `WCanvas.uvue` mini-program entry and `canvasH` / `defineCanvasScene` helpers for reactive component scenes or direct engine node arrays.
- Added `getCanvas()`, `toDataURL()`, and `toBlob()` to uni-app x `Canvas` and `WCanvas` refs.
- Added the opt-in `touchEnabled` Canvas prop for touch dragging, scrolling, and carousel swipes across adapters.
- Added configurable scrollbar appearance and visibility to `Grid`, `Menu`, and `Table`.
- Added built-in icons to `TabItem` and GlassTabs options, plus `activeColor` and `fontWeight` to GlassTabs.
- Added uni-app x native text and video overlays and mini-program glass rendering support.

### Changed

- Prefer the uni-app x `CanvasContext` frame scheduler when available, with a fallback to global scheduling.
- Improved partial repainting for glass controls, switches, and linear progress updates when `staticCache` is enabled and safe.
- Updated uni-app packaging to include the `WCanvas.uvue` subpath, native components, and adapter-specific scene APIs.
- Expanded uni-app x runtime theming and native file selection support.
- Changed GlassTabs default height from `40` to `44` and default font size from `14` to `12`.

### Fixed

- Fixed uni-app x scene compilation and updates for mini-program runtimes, including `canvasH` function children and default slots.
- Improved touch routing, scroll bounds, and carousel gestures across web, React Native, and uni-app x.
- Improved native input, textarea, popup, video, and image handling in the uni-app x adapter.
- Improved text and icon alignment across controls, including Tabs, GlassTabs, and Upload.

### Compatibility notes

- Mini programs should use `WCanvas.uvue`; the slot-based uni-app `Canvas` is not supported there.
- Touch dragging is disabled by default; enable `touchEnabled` when needed. React Native's native ScrollView scrolling is independent of this setting.
- Uni-app image export reads the current canvas bitmap and excludes native overlays. Export size and pixel-ratio options are unsupported; Android and iOS do not support native `toBlob`.
- `getCanvas()` returns platform-specific objects. React Native returns `null` on iOS and Android.

### Docs

- Updated the bilingual uni-app x, Canvas ref, and image export guides, and improved narrow table layouts.

## Released — 2.1.0

### Added

- Added development-only `showGridGuides` and `showComponentBounds` Canvas options for independently displaying coordinate grids and component dimensions across React, Vue, Svelte, Angular, React Native, and uni-app x.
- Added bilingual component overview pages with colorful glass-style cards and on-demand interactive demos.
- Added `frosted` and `gradient` options to Glass components, with theme and documentation support.
- Added vertical sliding to `Carousel`, with vertically arranged arrows and indicator dots.
- Added `TableColumn.renderCell` for custom nested Canvas content such as buttons in table cells.
- Added circular mode to `Progress`, including configurable stroke width and centered percentage text.
- Added `Text.textDecoration` for underline, strikethrough, overline, and combined decorations.
- Added pixel-based `Image.objectPosition` coordinates for selecting the source crop origin.
- Added `Tabs.indicatorWidth` to control the centered active-tab indicator line width.
- Added `Table` column `headerAlign` for left, center, or right header text alignment.
- Added `Table` `compact` mode with smaller header and row heights.
- Added theme-colored row hover highlighting to web tables, with partial repaint when `staticCache` is enabled and safe.

### Changed

- Redesigned Pagination buttons and enlarged navigation arrows while preserving selection and disabled states.
- Restyled `Collapse` headers with theme-tinted backgrounds and expanded-state chevrons.
- Updated GlassTabs, GlassSwitch, and GlassSlider backgrounds and tracks, including their gradient and frosted effects.
- Updated Menu and Table colors to follow light, dark, and primary-color themes; improved table header contrast.
- Limited Vite dependency scanning to the app entry to avoid scanning Jekyll templates during development.
- Removed `Table` `headerHeight` and `rowHeight`; use `compact` to select the table density.

### Fixed

- Fixed reactive changes to Svelte's development guide options after Canvas initialization.
- Fixed uni-app x package staging so its table type declarations are included.
- Removed dark edge shadows from frosted glass surfaces.
- Aligned the input clear icon, its hit area, and text spacing.
- Handled percentage-based `rgb()` theme colors in glass rendering.
- Angular Optimize performance.

### Compatibility notes

- React Native layout containers flattened during compilation may not have their own component bounds.
- Table row hover is web-only. React Native currently applies custom GlassTabs, GlassSwitch, and GlassSlider gradients to the lens or thumb rather than the background or track.
- `staticCache` remains opt-in; unsupported partial-rendering cases fall back to full drawing.

### Docs

- Updated English and Chinese API docs and examples for the new component features, added live `objectFit` previews, and regenerated the documentation demos.

## Released — 2.0.5

### Added

- Optimize performance
- Split documentation live-component bundles into one JavaScript entry per component.
- Added lazy loading for documentation demos, including intersection-based loading near the viewport.

### Changed

- Documentation demo pages now load only the bundle for their active component instead of one shared bundle containing all demos.
- Shared React and engine code is emitted through a common chunk referenced by component entries.

### Docs

- Updated the documentation build notes for per-component demo bundles and on-demand loading.

## Released — 2.0.4

- Optimize performance

## Released — 2.0.3

- Optimize performance

### Fixed

- Prevented Worker callback results containing non-serializable values, such as a `MessageHandle`, from causing a `DataCloneError`.

## Released — 2.0.2

### Added

- Added `ScrollView` scrollbar styling props for visibility, width, minimum thumb height, track and thumb colors, radius, and thumb inset.
- Added serializable linear gradient support for ScrollView scrollbar track and thumb colors.
- Added `createCarouselController()` with `previous()`, `next()`, and `goTo(index)` navigation for React, Vue, Svelte, and Angular.
- Added the `@web-canvas-ui/<framework>/apis` package subpath for `createFormController()`, `createCarouselController()`, and `message`.

### Changed

- Video components now mute by default while allowing an explicit `muted={false}` to enable sound.
- Native Video fullscreen and Picture-in-Picture controls now retain user mute and play/pause changes without declarative props immediately overriding them.
- Picture-in-Picture pauses redundant Canvas frame capture and drawing, keeps the last frame visible in the original video area, hides original Canvas controls, and resumes drawing when Picture-in-Picture closes.
- Native fullscreen playback-rate controls are hidden without affecting playback, seeking, mute, or fullscreen controls.
- Form and Carousel controller implementations now live in dedicated `controller.ts` modules; form, carousel, and message APIs are separated from component exports.

### Fixed

- Kept the original Video region visible after entering Picture-in-Picture.
- Prevented fullscreen mute and playback-speed controls from fighting the engine's declarative playback state.
- Prevented PiP play/pause actions from being reverted on the next animation frame.

### Compatibility notes

- Import `createFormController`, `createCarouselController`, and `message` from each framework's `/apis` subpath.
- `ScrollView` scrollbar gradient colors use plain serializable `{ type: 'linear', direction, stops }` objects so they can cross the Worker boundary.

### Tests

- Added coverage for Video mute defaults, fullscreen/PiP playback synchronization, retained PiP frames, Worker PiP suspension/resume, Carousel controllers, and ScrollView scrollbar colors and gradients.
- Verified all four framework packages, the new `/apis` subpath, package exports, and Angular 17 linking.

## Released — 2.0.1

### Fixed

- Kept Carousel arrows and dots visible over non-CORS image and video fallback overlays.
- Allowed React 18 and later in the React package's peer dependency.

### Changed

- Included the documentation site homepage in all framework package manifests.

### Compatibility notes

- Non-CORS image overlays remain excluded from Canvas exports.

### Tests

- Added Worker transport coverage for Carousel controls over fallback media.

## Released — 2.0.0

### Added

- Added the Glass component family: `GlassButton`, `GlassTabs`, `GlassCard`, `GlassSlider`, `GlassSwitch`, `GlassRadio`, `GlassCheckbox`, and `GlassInput`.
- Exported all Glass components and props types through the React, Vue, Svelte, and Angular adapters.
- Added Glass component demos and API documentation.
- Added `CanvasFrameContext.renderStats` for observing full versus partial rendering, rendered pixel area, and draw-call counts.

### Improved

- Worker pointer gestures now coalesce frequent Slider and GlassTabs moves while preserving the latest position and final release.
- Added paint-only scene reconciliation, incremental hit-geometry updates, and fine-grained partial repaint regions for animated controls.
- Added static subtrees caching for mixed scenes, so unchanged ordinary controls remain reusable alongside Glass components.
- Optimized Glass backdrop refraction by reusing bounded surfaces and reducing slice density during active motion.
- Ordinary Slider, Radio, Checkbox, Button, Switch, Text, and Glass controls now share the partial repaint path where their visual bounds can be determined safely.
- Slider thumb and active-track regions, Checkbox and Radio option regions, and Text regions are redrawn only when needed.
- Single-line input overlays now synchronize horizontal scrolling immediately after input events, keeping hyphens, consecutive spaces, text, and the Canvas caret aligned.
- Mixed text and controlled component updates no longer cause unnecessary dirty propagation from callback-function reference changes.
- Rebuilt all four framework npm packages with the shared latest engine, renderer, Glass components, worker runtime, and declarations.

### Compatibility notes

- `staticCache` remains opt-in. Unsupported scenes and operations with uncertain visual bounds safely fall back to full rendering.
- Partial repaint is disabled for scenes containing open dialogs, dropdowns, popovers, or when the dirty area exceeds the conservative threshold.
- Text geometry changes update hit-testing incrementally, while text-width changes use a local repaint when bounds are known.

### Tests

- Added tests for GlassTabs and Slider pointer coalescing, static and partial rendering, Glass refraction, repeated Slider sweeps, Checkbox/Radio repaint regions, input horizontal scrolling, and npm package exports across React, Vue, Svelte, and Angular.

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
