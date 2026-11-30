# Changelog

## Unreleased (0.2.0 planned)

### Added

- Added the `Video` component with playback controls, looping, muting, progress callbacks, and object-fit options. Videos with the same source share resources.
- Added opt-in `virtual` mode for `Grid`, mounting only items near the viewport while supporting row and column spans and scroll callbacks.
- Added click event support to `Text`, `Image`, and `Icon`.
- Added a React form example demonstrating controlled inputs, choices, validation, submission results, and reset.
- Added a component development guide and updated multilingual documentation and examples.

### Improvements and fixes

- Optimized virtual Grid layout and drawing: static content is reused where possible to reduce redraws during other interactions, while dynamic content continues to update.
- In React, memoizing the entire virtual Grid element with `useMemo` reduces child creation and compilation during unrelated updates.
- Improved text wrapping, line limits, and ellipsis in Grid, and fixed multiline input wrapping, scrolling, and caret positioning.
- Video loading first attempts CORS and falls back to non-CORS mode on failure. Cross-origin video in non-CORS mode may taint the Canvas, preventing pixel access and export.
- Added tests for virtualization, component children, text caret positioning, and video resources.

### Packages and compatibility

- Configured separate builds for `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, and `@web-canvas-ui/angular`. Use the entry for your framework and do not mix adapters in one Canvas tree.
- Pass `Text` content through the `text` prop; text children are no longer supported. Other non-container components do not accept children, and `Button` accepts only plain-text children.
- Virtual Grid requires `height`. Items outside the viewport are unmounted; use stable keys and controlled state to preserve data.
