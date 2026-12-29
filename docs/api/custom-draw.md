---
layout: default
title: 'CustomDraw'
---

{% raw %}
# `<CustomDraw>`

When built-in components cannot cover your drawing needs, use `CustomDraw` to provide a Canvas 2D drawing callback. The callback's origin is the component's top-left corner, and it can use all common position/rotation/scale props.

In Web Worker mode, the callback runs on scene updates or `requestRender()` to produce a bitmap. Export uses the current canvas without rerunning the callback. When external data used by the callback changes, call `requestRender()` and wait for the redraw. With Canvas `staticCache` enabled, bitmap updates with unchanged size and transform can be repainted locally; other cases may fall back to a full redraw.

| Prop               | Type                                                                                   | Required | Description                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `width` / `height` | `number`                                                                               |      Yes | Size of the custom drawing region; must be non-negative finite numbers.                                                                                     |
| `draw`             | `(context: CanvasRenderingContext2D, size: { width: number; height: number }) => void` |      Yes | Executes synchronous drawing inside the region; `size` provides the corresponding width and height.                                                         |
| `onClick`          | `(event: CustomDrawClickEvent) => void`                                                |       No | Click callback; `x`/`y` are component-local coordinates, `canvasX`/`canvasY` are Canvas logical coordinates, and size plus `pointerId` are also provided.   |
| `hitTest`          | `(x: number, y: number, size: CustomDrawSize) => boolean`                              |       No | Custom hit testing for the shape; falls back to the full width/height rectangle when omitted. Returning `false` allows lower components to receive the hit. |

```tsx
import { Canvas, CustomDraw } from '@web-canvas-ui/react';

<Canvas width={320} height={180}>
    <CustomDraw
        x={20}
        y={20}
        width={160}
        height={100}
        hitTest={(x, y) => Math.abs(y - (x * 100) / 160) < 6}
        onClick={({ x, y }) => console.log('local position:', x, y)}
        draw={(ctx, { width, height }) => {
            ctx.strokeStyle = '#1668dc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.stroke();
        }}
    />
</Canvas>;
```

Each invocation is isolated from the rest of the Canvas drawing state — colors, line widths, and transforms set inside the callback do not leak to other components. Only draw inside the callback; do not update UI state or perform side effects. The renderer logs drawing errors to the console, skips the affected node, and continues drawing other nodes.
{% endraw %}
