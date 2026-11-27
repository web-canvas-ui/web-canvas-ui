---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

Creates a Canvas scene. Sizes are in logical pixels; the underlying bitmap is multiplied by the pixel ratio.

| Prop                                               | Type                                                                             | Required |                                                                 Default | Description                                                                                                                           |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------- |
| `width`                                            | `number`                                                                         |      Yes |                                                                       — | Logical Canvas width.                                                                                                                 |
| `height`                                           | `number`                                                                         |      Yes |                                                                       — | Logical Canvas height.                                                                                                                |
| Pixel ratio                                        | Automatic                                                                        |        — | Reads `window.devicePixelRatio` with a floor of `1`; no prop is needed. | Canvas rendering resolution ratio.                                                                                                    |
| `className` (React/Angular) / `class` (Vue/Svelte) | `string`                                                                         |       No |                                                                       — | CSS class for the outer container.                                                                                                    |
| `style`                                            | Framework-specific style object or string                                        |       No |                                                                       — | Style for the outer container; `position`, `width`, and `height` are managed by the component.                                        |
| `ariaLabel`                                        | `string`                                                                         |       No |                                                              `"Canvas"` | Accessibility label for the Canvas element.                                                                                           |
| `onFrame`                                          | `(time: number) => void`                                                         |       No |                                                                       — | Per-frame callback; `time` is the browser animation-frame timestamp.                                                                  |
| `onEvent`                                          | `(event: CanvasUIEvent) => void`                                                 |       No |                                                                       — | Unified event entry point for the Canvas, receiving `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, and `wheel`. |
| Children                                           | React children / Vue default slot / Svelte children / Angular content projection |       No |                                                                       — | Canvas UI component tree.                                                                                                             |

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
