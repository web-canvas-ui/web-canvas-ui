---
layout: default
title: 'ScrollView'
---

{% raw %}
# `<ScrollView>`

`ScrollView` clips its children to a fixed viewport and scrolls vertically. Children keep their own `x` and `y` positions relative to the container; it does not arrange them.

Set `scrollTop` to a non-negative finite offset in logical pixels to jump on mount or when the value changes. The offset is clamped to the scrollable range. Users can still scroll afterwards; passing the same value again does not repeat the jump.

Set `scrollDuration` to a positive number of milliseconds to animate the change; the default `0` jumps immediately. Manual scrolling is temporarily blocked during the animation. A new `scrollTop` animates from the current position; changing the duration alone does not restart it.

When Canvas `touchEnabled` is enabled, touching the scrollbar thumb instantly enlarges it around its center into a rounded button (at least 40 × 56 logical pixels when space permits). It may extend beyond the scroll view and instantly returns to normal on release or cancellation without changing the scroll range.

When their paint bounds are known, offscreen Rect, Circle, Switch, Progress without text, and eligible Group subtrees are skipped during drawing. Transformed and nested ScrollViews use conservative viewport bounds. Custom drawing, uncertain bounds, and inherited effects fall back to normal drawing; this optimization does not unmount children or replace Grid virtualization.

During scrolling, text overlays that remain outside the viewport avoid detailed clipping and redundant updates; they are synchronized when they re-enter. With `staticCache` enabled, eligible scrolls repaint the viewport rather than the whole Canvas; global changes and overlays can still require a full repaint. All children are still mounted, so initial Worker updates include the full subtree.

```tsx
<ScrollView
    x={20}
    y={20}
    width={280}
    height={180}
    scrollTop={60}
    scrollDuration={600}
    onScroll={(top) => console.log(top)}
>
    <Text x={12} y={12} text="Contact details" />
    <Input x={12} y={60} placeholder="Name" />
    <Input x={12} y={220} placeholder="Email" />
</ScrollView>
```

| Prop                      | Type                             | Required | Description                                                                  |
| ------------------------- | -------------------------------- | -------- | ---------------------------------------------------------------------------- |
| `width`                   | `number`                         | Yes      | Viewport width in logical pixels; positive and finite.                       |
| `height`                  | `number`                         | Yes      | Viewport height in logical pixels; positive and finite.                      |
| `contentHeight`           | `number`                         | No       | Override the automatically measured content height; non-negative and finite. |
| `scrollTop`               | `number`                         | No       | Requested offset in logical pixels; non-negative and finite.                 |
| `scrollDuration`          | `number`                         | No       | Animation duration in milliseconds; non-negative and finite, default `0`.    |
| `showScrollbar`           | `boolean`                        | No       | Whether to draw and drag the vertical scrollbar; defaults to `true`.         |
| `scrollbarWidth`          | `number`                         | No       | Scrollbar track width in logical pixels; defaults to `6`.                    |
| `scrollbarThumbMinHeight` | `number`                         | No       | Minimum thumb height in logical pixels; defaults to `18`.                    |
| `scrollbarTrackColor`     | `string \| CanvasLinearGradient` | No       | Scrollbar track color or gradient; defaults to the current theme.            |
| `scrollbarThumbColor`     | `string \| CanvasLinearGradient` | No       | Scrollbar thumb color or gradient; defaults to the current theme.            |
| `scrollbarRadius`         | `number`                         | No       | Track and thumb corner radius; defaults to `3`.                              |
| `scrollbarThumbInset`     | `number`                         | No       | Horizontal thumb inset; defaults to `1`.                                     |
| `onScroll`                | `(scrollTop: number) => void`    | No       | Called when user scrolling changes the offset, in logical pixels.            |
| `children`                | Child components                 | No       | Canvas components positioned in the content coordinate system.               |

Without `contentHeight`, the engine measures the lowest visible child boundary after layout, including nested groups, component dimensions, rotation and scaling. For example, an untransformed child at `y={300}` with height `40` has a bottom edge at `340`; a 200-pixel viewport can scroll 140 pixels. A nested clipped container contributes its viewport, not its offscreen contents. Dynamic layout changes are remeasured.

Gradient colors use serializable Canvas gradient descriptions:

```tsx
scrollbarThumbColor={{
    type: 'linear',
    direction: 'vertical',
    stops: [
        { offset: 0, color: '#69b1ff' },
        { offset: 1, color: '#1677ff' },
    ],
}}
```

Measurement uses component bounds, not pixel inspection. In particular, drawing outside `CustomDraw`'s declared width and height is not measurable; use `contentHeight` when the declared bounds do not describe the content. Coordinates above `y=0` are clipped and cannot be reached by scrolling upward. The override replaces the measured height, so make it large enough for all content.

Use the mouse wheel, drag the scrollbar thumb, or focus the scroll control and use Up/Down. Nested ScrollViews pass wheel movement to an outer ScrollView at their boundary; when none can scroll in that direction, wheel events can scroll the page. Touch dragging on the scrollbar is supported; swiping the content is not yet supported. Children remain mounted; this is not virtual scrolling. For large uniform lists, consider [Grid virtualization](grid.html).

During a scrollbar drag, the Worker may coalesce intermediate pointer moves when rendering falls behind. Pointer events and `onScroll` report positions actually processed, including the final position, rather than every mouse movement.

Vue uses `<ScrollView :width="280" :height="180" :content-height="400">`. Angular imports `ScrollView` and uses `<canvas-scroll-view [width]="280" [height]="180" [contentHeight]="400">`; use `[onScroll]` for the callback. Svelte exports `ScrollView` from its framework entry.

React Native uses a native scrolling viewport with a separate WebGPU canvas and a draggable scrollbar. Gradient scrollbar paints use React Native's experimental background-image support. Popup overlays are clipped to the viewport, and its content is not included in the parent Canvas export. Automatic content height uses the RN scene's untransformed bounds; specify `contentHeight` when those bounds are insufficient. Very tall content is subject to the device's maximum WebGPU texture size.
{% endraw %}
