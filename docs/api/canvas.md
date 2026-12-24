---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

Creates a Canvas scene. Sizes are in logical pixels; the underlying bitmap is multiplied by the pixel ratio.

The Worker, `getCanvas()`, and HTML element details below describe the React, Vue, Svelte, and Angular adapters. Uni-app x uses a native Canvas on the main thread and its handle exposes `getContext()` instead of `getCanvas()`; see the [uni-app x guide](../guide/uniapp.html) for its adapter-specific API.

For the web adapters, the visible canvas is transferred to a Worker. `getCanvas()` returns its HTML element for events and image export, but its rendering context and bitmap dimensions cannot be changed directly on the main thread. Change `width` and `height` through the Canvas props; resizing retains the existing scene state.

For web adapters, `staticCache` opts into caching unchanged consecutive top-level subtrees as offscreen layers when other subtrees change. It is off by default. Retained layers are limited to 32 MiB of RGBA pixels in total, excluding temporary and GPU overhead. They only support Group, Rect, Circle, Text, Button, Switch, Slider, Progress, Input, Checkbox and Radio scenes; other scenes fall back to normal drawing. Resizing, font changes, theme changes and explicit `requestRender()` invalidate the cache; exports use normal drawing. Do not enable it when external code modifies the Canvas context, especially its clipping region. Compositing can produce minor pixel-rounding differences. Eligible paint-only updates, clipped carousel transitions and ScrollView scrolling clear and repaint a damaged region; unsafe or global changes redraw the full canvas.

`touchEnabled` opts into touch dragging for scrollable content and carousels, and defaults to `false` on every adapter. Existing taps remain available. React Native retains its native ScrollView scrolling independently of this setting. On React, Vue, Svelte, Angular and uni-app web canvases, enabling it disables browser panning and pinch zoom starting on the Canvas (`touch-action: none`); page scrolling outside the Canvas is unchanged.

On web canvases, the switch also controls touch dragging of sliders, scrollbars, menus, dropdown lists, GlassTabs and video seek bars. When it is off, taps and mouse dragging remain available. It has the same control scope on native uni-app. Other existing native uni-app and React Native control interactions are unchanged.

uni-app render scheduling uses `requestAnimationFrame` from the Canvas 2D context when the target platform provides it, including WeChat Mini Program Canvas and uni-app x frame support. It also checks global `requestAnimationFrame` and only falls back to a 16ms timer when neither API is available.

| Prop                                                         | Type                                                                                           | Required |                                                                                               Default | Description                                                                                                                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `width`                                                      | `number`                                                                                       |      Yes |                                                                                                     — | Logical Canvas width.                                                                                                                            |
| `height`                                                     | `number`                                                                                       |      Yes |                                                                                                     — | Logical Canvas height.                                                                                                                           |
| Pixel ratio                                                  | Automatic                                                                                      |        — | Web: `window.devicePixelRatio`; uni-app x: `uni.getDeviceInfo().devicePixelRatio`; no prop is needed. | Canvas rendering resolution ratio.                                                                                                               |
| `className` (React/Angular) / `class` (Vue/Svelte/uni-app x) | `string`                                                                                       |       No |                                                                                                     — | CSS class for the outer container.                                                                                                               |
| `style`                                                      | Framework-specific style object or string                                                      |       No |                                                                                                     — | Style for the outer container; `position`, `width`, and `height` are managed by the component.                                                   |
| `ariaLabel`                                                  | `string`                                                                                       |       No |                                                                                            `"Canvas"` | Accessibility label for the Canvas element.                                                                                                      |
| `accessibility`                                              | `boolean`                                                                                      |       No |                                                                                               `false` | Create DOM-backed accessibility controls for assistive technology.                                                                               |
| `staticCache`                                                | `boolean`                                                                                      |       No |                                                                                               `false` | Opt into caching unchanged static subtrees during partial scene updates.                                                                         |
| `touchEnabled`                                               | `boolean`                                                                                      |       No |                                                                                               `false` | Enable touch dragging for scrollable content and carousels.                                                                                      |
| `showGridGuides`                                             | `boolean`                                                                                      |       No |                                                                                               `false` | Development only: show an alignment grid with coordinate labels.                                                                                  |
| `showComponentBounds`                                        | `boolean`                                                                                      |       No |                                                                                               `false` | Development only: show component outlines and logical dimensions.                                                                                 |
| `onReady`                                                    | `() => void`                                                                                   |       No |                                                                                                     — | Web: called after the first Worker render. Uni-app x: called after Canvas engine initialization; remote media may still be loading.              |
| `onFrame`                                                    | `(time: number, context: CanvasFrameContext) => void`                                          |       No |                                                                                                     — | Per-frame callback executed before rendering; `time` is the animation-frame timestamp and `context` provides `deltaTime` and keyed node helpers. |
| `onEvent`                                                    | `(event: CanvasUIEvent) => void`                                                               |       No |                                                                                                     — | Unified event entry point for the Canvas, receiving `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, and `wheel`.            |
| Children                                                     | React children / Vue and uni-app x default slot / Svelte children / Angular content projection |       No |                                                                                                     — | Canvas UI component tree.                                                                                                                        |

Set `showGridGuides` for the grid and `showComponentBounds` for component outlines and size labels. The switches are independent and only take effect in development builds (React Native uses `__DEV__`, Angular uses `isDevMode()`, and the other adapters use `process.env.NODE_ENV === 'development'`). Guides are rendered in an overlay, not on the Canvas, and are excluded from Canvas exports.

`Tooltip` and `Popover` wrappers have no size of their own and do not show bounds; their trigger and Canvas-drawn popup content can still show bounds.

In React Native, layout containers such as `Stack` and `Flex` may be flattened during compilation and therefore may not have their own outlines.

```tsx
<Canvas width={400} height={300} showGridGuides showComponentBounds>
    <Rect x={40} y={40} width={120} height={60} />
</Canvas>
```

In Vue and uni-app x, use `:show-grid-guides="true"` and `:show-component-bounds="true"`; in Angular, use `[showGridGuides]="true"` and `[showComponentBounds]="true"`.

To enable touch dragging, use `touchEnabled` in React, React Native or Svelte, `:touch-enabled="true"` in Vue or uni-app x, or `[touchEnabled]="true"` in Angular.

The scene tree accepts Canvas UI components, not ordinary host DOM or framework wrapper components:

- React, React Native, Vue and uni-app x reject wrapper components that are not registered Canvas components. Use a function/render function that returns a Fragment or array of Canvas UI components.
- Svelte and Angular should also keep wrapper content inside the same Canvas scope and expose only Canvas UI directives/components, rather than mixing DOM nodes into the scene tree.
- Framework components that only prepare state or layout props can be used outside `<Canvas>`; build the final Canvas UI tree from their returned props.

Example in React:

```tsx
function NameInputs() {
    return (
        <>
            <Input
                x={40}
                y={130}
                width={280}
                placeholder="Type a name..."
                value="Ada"
            />
            <Button x={340} y={130} text="Submit" />
        </>
    );
}

<Canvas width={480} height={220}>
    <Group x={16} y={16}>{NameInputs()}</Group>
</Canvas>
```

Calling `NameInputs()` expands the Canvas UI elements at compile time, so they remain part of the same scene tree. Do not place the wrapper as `<NameInputs />` inside React or React Native `<Canvas>`.

For web adapters, `onReady` runs once after the Worker has completed the first render of the Canvas scene. Uni-app x calls it after initializing the Canvas engine. Remote images and videos may still be loading.

React Native supports the props above. Its `onReady` runs once after the first successful WebGPU frame is submitted and presented. `className` selects the shared theme classes rather than applying CSS.

React Native's `CustomDraw` and `CanvasView` do not yet support Canvas 2D drawing.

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
