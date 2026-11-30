# Changelog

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
