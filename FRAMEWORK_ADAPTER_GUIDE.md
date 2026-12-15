# Canvas UI Framework Adapter Guide

This guide records issues found while integrating uni-app x and provides a checklist for future framework and platform adapters. The existing implementation is a reference, not a universal solution: verify native APIs on each target platform.

## 1. Architecture

- `CanvasEngine` is this project's shared engine, not a browser or uni-app API. Reuse shared components, layout, hit testing, and drawing; adapters handle framework lifecycle, compilation, events, and platform capabilities.
- Start with the [uni-app entry point](./uniapp/index.ts), [Canvas adapter](./uniapp/Canvas.ts), [runtime bridge](./uniapp/runtime.ts), and [bridge interfaces](./types.ts). Compare the web implementation in [input-bridge.ts](./input-bridge.ts).
- Prefer adapter-specific fixes. If shared code must change, reuse existing mechanisms or add optional capabilities; preserve behavior for frameworks that do not opt in, and add both shared and adapter regression tests.
- List the supported platform versions, rendering modes, and official API requirements first. H5, native apps, and mini-programs require separate verification.

## 2. Issues and solutions

### Canvas initialization and drawing

1. Start the engine only when the canvas and its 2D context are ready. Report initialization failures and dispose of the engine, listeners, timers, and native resources on unmount. The uni-app adapter uses the standalone `canvas` component and `getContext('2d')`, not `DrawableContext`.
2. Verify logical size, physical pixel size, and DPR scaling on the first frame, resize, scrolling, and recreation. A type assertion does not add missing runtime APIs.
3. Check Canvas API support on each target. Shared [draw-utils.ts](./components/draw-utils.ts) provides path fallbacks for `roundRect` and `ellipse`; reuse them instead of assuming those methods exist. These fallbacks cover the parameter forms currently used by the project.
4. When `getTransform` or an offscreen canvas is unavailable, the relevant partial rendering and virtual Grid **bitmap cache** paths in [renderer.ts](./renderer.ts) fall back safely. This does not guarantee all drawing features work: glass effects and some cutout icons still depend on transform matrices, offscreen canvases, and other capabilities. Verify these separately; do not fabricate a matrix or erase the main canvas.
5. CSS `transform` changes an element's presentation; Canvas `getTransform()` reads the drawing matrix. They are not interchangeable. Verify the adapter's `matrix(...)` overlay transforms against platform and version support.

### Events, coordinates, and overlays

1. Normalize mouse, touch, and wheel positions to the **canvas coordinate system**, including scrolling, DPR, canvas offsets, and events forwarded from popups. Prefer `changedTouches` for touch end; queue events in order while initial canvas bounds are measured asynchronously, and handle measurement failure and cancellation.
2. Handle the complete down / move / up / cancel / leave lifecycle, pointer capture, and release outside the control. Check page scrolling, `preventDefault` timing, and duplicate mouse/touch events.
3. Transparent accessibility overlays can still intercept pointers. Decide per control whether Canvas or the native overlay owns pointer interaction; do not blindly intercept or pass through everything. Preserve focus, keyboard, and assistive-technology behavior.
    - Slider and GlassSlider: pass pointer input to Canvas while retaining slider semantics and keyboard adjustment.
    - GlassTabs: pass pointer input through the option overlays so the engine receives drag gestures; retain keyboard activation.
    - Normal Dropdown, including pagination page size: uni-app passes pointers through the `select` overlay to the Canvas dropdown. The current uni-app overlay is a transparent button, **not a complete native select or keyboard implementation**; future adapters must implement and verify those separately.
    - Menu: if transparent buttons receive mouse input, forward movement and leave events so Canvas can update hover state.
    - Ordinary Button: if an overlay receives the click, synchronize the engine's pressed state so Canvas draws its existing feedback. Clear it on cancellation, disablement, and leave; never trigger the click twice.
    - InputNumber: do not cover the stepper area with the text input. Verify boundaries, read-only/disabled states, and pressed feedback. The uni-app stepper currently uses overlay feedback; ordinary button feedback is drawn on Canvas.
4. Dropdown popups must appear above ordinary components. Search must remain visible and editable; route pointer/touch/wheel input using canvas-relative coordinates, and prevent option clicks from activating underlying controls. Test with accessibility both enabled and disabled: uni-app uses `requiresFunctionalControls` for search, popup routing, and numeric steppers independently of the optional accessibility layer.
5. Test overlap, nesting, disabled controls, transparent layers, scaling, clipping, dialogs, and release outside the canvas. On a real page, inspect the hit element, canvas bounds, screen coordinates, and actual value changes rather than relying only on animation or automation timing.

### State, compilation, and performance

1. Distinguish controlled values from `defaultValue` and other initial values. Templates can emit kebab-case properties: an unnormalized `default-value` previously prevented the initial GlassTabs selection from appearing. [vue/compile.ts](./vue/compile.ts) now normalizes it and rejects conflicts. Check all public properties and event names in the new framework.
2. Event callbacks must use the latest closure even when other component properties are unchanged. Coalescing overlay updates must not discard business-state updates. Test initial values, external controlled updates, repeated renders, and unmount/recreation.
3. Reuse unchanged virtual Grid compilation and layout, but invalidate caches when reactive children change. Partial rendering must preserve real dirty regions and explicit redraws; fall back to a full frame when layout or capabilities require it.
4. Worker messages and callback results must be structured-cloneable. For example, do not return a Svelte reactive proxy array from a Worker callback. Test batched updates, callback errors, and messages after disposal.

### Native platform capabilities

| Capability     | Current uni-app x approach and checks                                                                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Input and date | Synchronize input value, caret, selection, focus, visibility, and layout. Dates use [`picker mode=\"date\"`](./uniapp/NativeDatePicker.uvue); test initial value, bounds, confirmation, cancellation, disabled state, and focus lifecycle.                                           |
| File selection | Return the original `tempFiles` from `uni.chooseFile`; validate types and extensions per platform without fabricating empty browser `File` objects. The component selects files; application code uploads them. Test cancellation, errors, multiple selection, and unavailable APIs. |
| Video          | Bind VideoContext to the correct component instance. Synchronizing time events must not trigger another seek. Test play, pause, seek, end, fullscreen, errors, and disposal.                                                                                                         |
| Messages       | Uni-app messages use the shared Canvas Alert overlay. Preserve stacking, duration, dismissal, and theme behavior across adapters.                                                                                                                                                    |

Build bridges for the new framework's actual APIs; do not assume its file objects or lifecycle match uni-app.

## 3. Acceptance checklist

1. **Initialization:** defaults and controlled values, property names, size and DPR, recreation, and disposal.
2. **Basic interactions:** button feedback and single activation, input focus and caret, slider drag and keyboard, and numeric stepper boundaries.
3. **Complex interactions:** Menu hover, Dropdown search and popup stacking, page-size selection, GlassTabs initialization/drag/cancellation, dialogs, and nested clipping.
4. **Platform capabilities:** date confirmation/cancellation, original file objects, the complete video lifecycle, and message timing/failures.
5. **Updates and performance:** latest callbacks, controlled component synchronization, large Grid cache invalidation, partial rendering, and full-frame fallback; verify Worker cloning where applicable.
6. **Cross-platform regression:** accessibility on/off, mouse/touch/keyboard, DPR, scrolling, and overlapping controls. When shared code changes, also test existing React, Vue, Svelte, and other entry points.

## 4. Existing regression tests

- [uniapp-runtime.test.ts](./__tests__/uniapp-runtime.test.ts): native bridges, files, video, defaults, Dropdown, pagination, and numeric steppers.
- [uniapp-canvas-reactivity.test.ts](./__tests__/uniapp-canvas-reactivity.test.ts): overlays, event routing, button feedback, date picker, reactive updates, and coordinate measurement.
- [leaf-click.test.ts](./engine/__tests__/leaf-click.test.ts): shared pointer interactions, including GlassTabs dragging and cancellation.
- [pagination.test.ts](./__tests__/pagination.test.ts), [utils.test.ts](./__tests__/utils.test.ts), [static-cache.test.ts](./__tests__/static-cache.test.ts), and [virtual-grid-renderer.test.ts](./__tests__/virtual-grid-renderer.test.ts): pagination, path compatibility, and rendering caches.

The root `vitest.config.ts` currently includes only tests under `src`. Run the following from the project root; the temporary config is removed afterward:

```powershell
$config = Join-Path $env:TEMP ("canvas-ui-vitest-" + [guid]::NewGuid().ToString("N") + ".mjs")
Set-Content -LiteralPath $config -Value "export default { test: { include: ['components/canvas-ui/**/__tests__/**/*.test.ts'] } };" -Encoding UTF8
try {
    & .\node_modules\.bin\vitest.cmd run --config $config `
        components\canvas-ui\__tests__\uniapp-runtime.test.ts `
        components\canvas-ui\__tests__\uniapp-canvas-reactivity.test.ts `
        components\canvas-ui\__tests__\pagination.test.ts `
        components\canvas-ui\engine\__tests__\leaf-click.test.ts
} finally {
    Remove-Item -LiteralPath $config -Force
}
```

Run the targeted strict type check for the shared engine and uni-app source:

```powershell
.\node_modules\.bin\tsc.cmd --ignoreConfig --noEmit --strict --skipLibCheck --target es2022 --module esnext --moduleResolution bundler --types vite/client components\canvas-ui\engine.ts components\canvas-ui\uniapp\Canvas.ts
```

The relevant H5 interactions and targeted tests have been checked. Android, iOS, HarmonyOS, and other native targets still require individual device testing. Some other existing accessibility tests fail because their setup does not enable accessibility; those failures are not expected results for the command above.

## 5. Official references

- [uni-app x Canvas component](https://doc.dcloud.net.cn/uni-app-x/component/canvas.html)
- [CanvasRenderingContext2D](https://doc.dcloud.net.cn/uni-app-x/api/canvasrenderingcontext2d.html)
- [Date picker](https://doc.dcloud.net.cn/uni-app-x/component/picker.html)
- [pointer-events](https://doc.dcloud.net.cn/uni-app-x/css/pointer-events.html)
- [CSS transform](https://doc.dcloud.net.cn/uni-app-x/css/transform.html)
