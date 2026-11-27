---
layout: default
title: 'CanvasView'
---

{% raw %}
# `<CanvasView>`

Renders the picture of an `HTMLCanvasElement` — from a third-party module or elsewhere in the same page — inside the current Canvas. Only the pixel content is embedded; the source Canvas's DOM or event handlers are not brought into the current Canvas.

| Prop               | Type                                      | Required |     Default | Description                                                                                                                                                             |
| ------------------ | ----------------------------------------- | -------: | ----------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `HTMLCanvasElement`                       |      Yes |           — | The source Canvas instance to display.                                                                                                                                  |
| `width` / `height` | `number`                                  |      Yes |           — | Logical size occupied in the current Canvas.                                                                                                                            |
| `fit`              | `'contain' \| 'cover' \| 'fill'`          |       No | `'contain'` | Preserve aspect and fit fully, preserve aspect and crop to fill, or stretch to fill.                                                                                    |
| `onPointerEvent`   | `(event: CanvasViewPointerEvent) => void` |       No |           — | Provides mapped `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, and `click` events; synthetic events are not dispatched to the source Canvas automatically. |

```tsx
import { Canvas, CanvasView } from '@web-canvas-ui/react';

<Canvas ref={canvasRef} width={640} height={360}>
    <CanvasView
        x={20}
        y={20}
        source={thirdPartyCanvas}
        width={320}
        height={180}
        fit="contain"
        onPointerEvent={(event) => {
            thirdPartyApi.handlePointer({
                type: event.type,
                x: event.sourceX,
                y: event.sourceY,
                pointerId: event.pointerId,
            });
        }}
    />
</Canvas>;

// After the third-party Canvas updates its content, request a redraw of the host Canvas:
canvasRef.current?.requestRender();
```

Events include `x`/`y` (CanvasView-local logical coordinates), `sourceX`/`sourceY` (source Canvas bitmap pixel coordinates), source canvas size, button state, `pointerId`, `pointerType`, `pressure`, and `isPrimary`. `contain` letterbox areas do not register hits. During drags, events keep reporting source canvas coordinates even when the pointer briefly leaves the component's bounds. Use this data to call the third-party library's interaction APIs. The source Canvas does not automatically notify the host Canvas of content changes — call the host's `requestRender()` after updating the source, or update the source inside an animation frame and call `requestRender()` there. If the source Canvas contains images without proper CORS authorization, the host Canvas becomes tainted and export will fail — Canvas cross-origin restrictions cannot be bypassed by this component.
{% endraw %}
