---
layout: default
title: Flex layout
---

{% raw %}
# `<Flex>`

Arrange children horizontally or vertically, optionally growing or shrinking their dimensions without scaling text.

```tsx
<Flex x={20} y={20} width={400} gap={10} wrap>
    <Input width={160} flexGrow={1} flexShrink={1} placeholder="Search" />
    <Button width={80} text="Search" onClick={search} />
</Flex>
```

| Prop              | Type                             | Default        | Description                                                                                                                |
| ----------------- | -------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `direction`       | `'horizontal'` / `'vertical'`    | `'horizontal'` | Horizontal requires a positive finite `width`; vertical requires a positive finite `height`.                               |
| `width`, `height` | `number`                         | —              | The main-axis dimension is fixed; the cross-axis dimension is a minimum. Other dimensions must be finite and non-negative. |
| `gap`             | `number`                         | `0`            | Non-negative finite spacing between children and lines.                                                                    |
| `align`           | `'start'` / `'center'` / `'end'` | `'start'`      | Cross-axis alignment within each line.                                                                                     |
| `wrap`            | `boolean`                        | `false`        | Wrap into additional rows, or columns in vertical direction.                                                               |

Direct children accept `flexGrow` and `flexShrink`, non-negative finite numbers defaulting to `0`. Remaining space is distributed by grow ratios; shrink uses the product of shrink factor and original size. Sizes generally shrink to zero; DatePicker and Dropdown retain a minimum width of 40 and height of 20, or their original size if smaller. Fixed children retain their size; any remaining overflow is not clipped. Wrapping groups children by their original sizes before each line distributes space. A child's `x` and `y` offset its final position without changing its slot.

Resizable dimensions in this version: horizontally, the width of Rect, Button, GlassButton, Image, Input, GlassInput, InputNumber, Textarea, Slider, GlassSlider, DatePicker, Dropdown, Video, CustomDraw and CanvasView; vertically, the height of Rect, Button, GlassButton, Image, Slider, GlassSlider, DatePicker, Dropdown, Video, CustomDraw and CanvasView. Other components can be fixed-size children. A Rect's stroke is included in its occupied space and cannot shrink. Enabling resizing on an unsupported dimension or a rotated or scaled child throws an error. For Image, `objectFit` determines how the image fits its resized area.

React Native uses its rendered text box (default 100 × 40) for layout instead of intrinsic text measurement.

Content and state changes trigger layout recalculation; many children, deep nesting or per-frame changes increase cost. This is not a virtual list. Import `Flex` from the appropriate Vue or Svelte entry. In Angular use `<canvas-flex [width]="400">` and `[flexGrow]="1"` on a child.
{% endraw %}
