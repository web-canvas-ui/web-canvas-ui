---
layout: default
title: 'Circle'
---

{% raw %}
# `<Circle>`

Draws a circle. Supports [Common Props](common.html).

| Prop          | Type                                                    |             Default | Description                            |
| ------------- | ------------------------------------------------------- | ------------------: | -------------------------------------- |
| `radius`      | `number`                                                |                `10` | Circle radius.                         |
| `color`       | `string \| CanvasConicGradient \| CanvasRadialGradient` | theme / `"#e74c3c"` | Fill color or gradient.                |
| `stroke`      | `string`                                                |                   — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number`                                                |                 `1` | Stroke width.                          |

React Native draws centered strokes with WebGPU; stroke width must be positive and colors use hex, `transparent`, `black`, or `white`.

Use `type: 'conic'` for a clockwise gradient starting at the top, or `type: 'radial'` for a
center-to-edge gradient. Set `stops` with offsets from `0` to `1`; gradient geometry is fixed.
Example: `color={{ type: 'radial', stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#1677ff' }] }}`.
{% endraw %}
