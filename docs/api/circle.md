---
layout: default
title: 'Circle'
---

{% raw %}
# `<Circle>`

Draws a circle. Supports [Common Props](common.html).

| Prop          | Type     |             Default | Description                            |
| ------------- | -------- | ------------------: | -------------------------------------- |
| `radius`      | `number` |                `10` | Circle radius.                         |
| `color`       | `string` | theme / `"#e74c3c"` | Fill color.                            |
| `stroke`      | `string` |                   — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number` |                 `1` | Stroke width.                          |

React Native draws centered strokes with WebGPU; stroke width must be positive and colors use hex, `transparent`, `black`, or `white`.
{% endraw %}
