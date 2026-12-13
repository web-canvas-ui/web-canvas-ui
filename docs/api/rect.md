---
layout: default
title: 'Rect'
---

{% raw %}
# `<Rect>`

Draws a rectangle. Supports [Common Props](common.html).

| Prop          | Type     |                 Default | Description                            |
| ------------- | -------- | ----------------------: | -------------------------------------- |
| `width`       | `number` |                   `100` | Width.                                 |
| `height`      | `number` |                    `40` | Height.                                |
| `color`       | `string` | theme / `"transparent"` | Fill color.                            |
| `radius`      | `number` |                     `0` | Corner radius.                         |
| `stroke`      | `string` |                       — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number` |                     `1` | Stroke width.                          |

React Native draws centered strokes with WebGPU; stroke width must be positive and colors use hex, `transparent`, `black`, or `white`.
{% endraw %}
