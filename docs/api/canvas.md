---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

Creates a Canvas scene. Sizes are in logical pixels; the underlying bitmap is multiplied by the pixel ratio.

The Worker, `getCanvas()`, and HTML element details below describe the React, Vue, Svelte, and Angular adapters. Uni-app x uses a native Canvas on the main thread and its handle exposes `getContext()` instead of `getCanvas()`; see the [uni-app x guide](../guide/uniapp.html) for its adapter-specific API.

For the web adapters, the visible canvas is transferred to a Worker. `getCanvas()` returns its HTML element for events and image export, but its rendering context and bitmap dimensions cannot be changed directly on the main thread. Change `width` and `height` through the Canvas props; resizing retains the existing scene state.

The engine maintains a spatial index for hit testing. Paint-only changes reuse it; individual leaf geometry changes are updated incrementally, while structural or more complex changes trigger a rebuild. Canvas rendering does not skip nodes based on the bitmap viewport; the bitmap still clips pixels outside its dimensions. [ScrollView](scroll-view.html) can skip known offscreen content within its own viewport.

For web adapters, `accessibility` enables DOM-backed accessibility controls for assistive technology and is off by default. Uni-app x uses native accessibility elements. When disabled, web proxy controls are not created; native transparent inputs required for text editing remain available.

For web adapters, `staticCache` opts into caching unchanged consecutive top-level subtrees as offscreen layers when other subtrees change. It is off by default. Retained layers are limited to 32 MiB of RGBA pixels in total, excluding temporary and GPU overhead. They only support Group, Rect, Circle, Text, Button, Switch, Slider, Progress, Input, Checkbox and Radio scenes; other scenes fall back to normal drawing. Resizing, font changes, theme changes and explicit `requestRender()` invalidate the cache; exports use normal drawing. Do not enable it when external code modifies the Canvas context, especially its clipping region. Compositing can produce minor pixel-rounding differences. Eligible paint-only updates, clipped carousel transitions and ScrollView scrolling clear and repaint a damaged region; unsafe or global changes redraw the full canvas.

Input, GlassInput, Textarea and InputNumber editing, focus and selection changes are eligible
for partial repaint. Open overlays and other unsafe or global changes still require a full repaint.
Menu hover, selection, expansion and scrolling, as well as eligible Pagination updates, can also
repaint locally. Opening or closing a pagination dropdown overlay requires a full repaint; unrelated
scene changes can also cause a full repaint.

| Prop                                               | Type                                                                             | Required |                                                                 Default | Description                                                                                                                                      |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `width`                                            | `number`                                                                         |      Yes |                                                                       — | Logical Canvas width.                                                                                                                            |
| `height`                                           | `number`                                                                         |      Yes |                                                                       — | Logical Canvas height.                                                                                                                           |
| Pixel ratio                                        | Automatic                                                                        |        — | Web: `window.devicePixelRatio`; uni-app x: `uni.getDeviceInfo().devicePixelRatio`; no prop is needed. | Canvas rendering resolution ratio. |
| `className` (React/Angular) / `class` (Vue/Svelte/uni-app x) | `string`                                                                 |       No |                                                                       — | CSS class for the outer container.                                                                                                               |
| `style`                                            | Framework-specific style object or string                                        |       No |                                                                       — | Style for the outer container; `position`, `width`, and `height` are managed by the component.                                                   |
| `ariaLabel`                                        | `string`                                                                         |       No |                                                              `"Canvas"` | Accessibility label for the Canvas element.                                                                                                      |
| `accessibility`                                    | `boolean`                                                                        |       No |                                                                 `false` | Create DOM-backed accessibility controls for assistive technology.                                                                               |
| `staticCache`                                      | `boolean`                                                                        |       No |                                                                 `false` | Opt into caching unchanged static subtrees during partial scene updates.                                                                         |
| `onReady`                                          | `() => void`                                                                     |       No |                                                                       — | Web: called after the first Worker render. Uni-app x: called after Canvas engine initialization; remote media may still be loading.             |
| `onFrame`                                          | `(time: number, context: CanvasFrameContext) => void`                            |       No |                                                                       — | Per-frame callback executed before rendering; `time` is the animation-frame timestamp and `context` provides `deltaTime` and keyed node helpers. |
| `onEvent`                                          | `(event: CanvasUIEvent) => void`                                                 |       No |                                                                       — | Unified event entry point for the Canvas, receiving `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, and `wheel`.            |
| Children                                           | React children / Vue and uni-app x default slot / Svelte children / Angular content projection |       No |                                                                       — | Canvas UI component tree. |

For web adapters, `onReady` runs once after the Worker has completed the first render of the Canvas scene. Uni-app x calls it after initializing the Canvas engine. Remote images and videos may still be loading.

React Native supports the props above. Its `onReady` runs once after the first successful WebGPU frame is submitted and presented. `className` selects the shared theme classes rather than applying CSS. Enabling `accessibility` exposes the implemented buttons, switches, sliders, radios, checkboxes, and alerts to assistive technology; native input and dropdown controls remain accessible independently.

React Native's `onFrame` indexes declared keyed components and applies transform overrides through React reconciliation; its render statistics cover WebGPU submissions, not native overlay rendering. Its `onEvent` reports pointer events for the owning Canvas; content rendered in a separate native Canvas layer may report its container or no target rather than an individual child. Wheel events are available on React Native Web. WebGPU geometry uses shared damage tracking, including clip changes, to repaint affected regions; native text, images and controls are separate overlays. With `staticCache`, unchanged GPU vertex ranges are reused during updates; unlike the web adapter, this does not create offscreen subtree textures.

Composite components use the same tracking for their WebGPU geometry. Layout containers do not paint independently; scroll views, transformed layers and dialogs may own separate canvases, while media and popups use native overlays. First paint, explicit redraws and sufficiently broad changes can repaint a whole canvas. `CustomDraw` and `CanvasView` do not yet support Canvas 2D drawing in React Native.

The React Native Canvas ref supports `requestRender()`. `getCanvas()` returns the WebGPU canvas element on React Native Web and `null` on iOS/Android. Image export (`toDataURL` / `toBlob`) is not supported because native overlays are not part of that bitmap; these methods report an error.

`onFrame` runs before the scene renders each frame and receives `(time, context)`. `context` (`CanvasFrameContext`) exposes:

- `deltaTime`: Milliseconds elapsed since the previous frame (`0` on the first frame, clamped to `100` ms).
- `renderStats`: Metrics from the latest completed render, or `null` before the first render. `renderId` increases for each render of the same renderer; compare it across callbacks to avoid counting the same render repeatedly. The duration measures Canvas rendering, not the complete browser frame. Only the latest render is reported if multiple renders occur between callbacks.
- `getNode(key)`: Looks up a mounted node by its declared `key` in $O(1)$ time via the engine index.
- `setNodeTransform(key, transform)` / `setNodeTransforms(updates)`: Updates transform props (`x`, `y`, `rotation`, `scaleX`, `scaleY`, `visible`) on keyed nodes. Web adapters do this without framework re-renders; React Native uses React reconciliation. Runtime overrides are preserved across reconciliations until cleared or unmounted. Transform changes can still require a full Canvas repaint.
- `clearNodeTransform(key)`: Releases a node's runtime transform override so its declarative props take effect again.
- `requestRender()`: Requests a scene redraw. React Native schedules it through React reconciliation.

```tsx
<Canvas
    width={420}
    height={220}
    onFrame={(_time, frame) => {
        const box = frame.getNode('box');
        const nextX = Number(box?.props.x ?? 0) + frame.deltaTime * 0.05;
        frame.setNodeTransform('box', { x: nextX });
    }}
>
    <Rect key="box" x={0} y={80} width={40} height={40} color="#3b82f6" />
</Canvas>
```

`onEvent` payloads include the Canvas logical coordinates `x`/`y`, the hit `target` (the component's `type` and user `key`; `null` on empty space), and the hit component's local coordinates `localX`/`localY`. `wheel` events additionally expose `deltaY`, and pointer events expose `pointerId`. The unified `click` fires only when the same target is pressed and released with movement no greater than 8 logical pixels; drags or cancellations do not emit `click`. Existing per-component callbacks such as `onClick` and `onChange` still run as usual; `onEvent` is best suited for cross-component logic or unified analytics.

```tsx
<Canvas
    width={420}
    height={220}
    onEvent={(event) => {
        if (event.type === 'click' && event.target?.type === 'button') {
            console.log('button clicked:', event.target.key);
        }
    }}
>
    {/* canvas components */}
</Canvas>
```

`CanvasHandle` also exposes `requestRender()`, used to schedule a redraw of the host Canvas after a source Canvas updates.
{% endraw %}
