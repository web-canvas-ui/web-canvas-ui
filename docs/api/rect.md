---
layout: default
title: 'Rect'
---

{% raw %}
# `<Rect>`

Draws a rectangle. Supports [Common Props](common.html).

| Prop          | Type                             |                 Default | Description                            |
| ------------- | -------------------------------- | ----------------------: | -------------------------------------- |
| `width`       | `number`                         |                   `100` | Width.                                 |
| `height`      | `number`                         |                    `40` | Height.                                |
| `color`       | `string \| CanvasLinearGradient` | theme / `"transparent"` | Fill color or linear gradient.         |
| `radius`      | `number`                         |                     `0` | Corner radius.                         |
| `stroke`      | `string`                         |                       — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number`                         |                     `1` | Stroke width.                          |

For a linear gradient, `from` and `to` set the gradient line's start and end as coordinates
between `0` and `1`, relative to the rectangle. For example:
`{ type: 'linear', from: { x: 0.2, y: 0.1 }, to: { x: 0.8, y: 0.9 }, stops: [{ offset: 0, color: '#1677ff' }, { offset: 1, color: '#52c41a' }] }`.
If omitted, `direction` supports `vertical` (default), `horizontal`, or `diagonal`.

React Native draws centered strokes with WebGPU; stroke width must be positive and colors use hex, `transparent`, `black`, or `white`.
{% endraw %}
