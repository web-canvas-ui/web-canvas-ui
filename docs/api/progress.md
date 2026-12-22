---
layout: default
title: 'Progress'
---

{% raw %}
# `<Progress>`

Draws non-interactive linear or circular progress. `value` is clamped between `min` and `max`.
React Native uses the same modes, range, colors, and percentage display.

With Canvas `staticCache` enabled, linear progress value updates can repaint locally when safe. Circular progress and unsafe updates still fall back to a full canvas redraw.

| Prop                                 | Type                 |                                    Default | Description                                                                                                                       |
| ------------------------------------ | -------------------- | -----------------------------------------: | --------------------------------------------------------------------------------------------------------------------------------- |
| `value`                              | `number`             |                                   Required | Current progress value.                                                                                                           |
| `min` / `max`                        | `number`             |                                `0` / `100` | Progress range.                                                                                                                   |
| `type`                               | `'line' \| 'circle'` |                                   `'line'` | Linear or circular mode.                                                                                                          |
| `width` / `height`                   | `number`             |    Line `200` / `12`; circle `120` / `120` | Track size. In circle mode, a single dimension sets both; unequal dimensions center the ring using the smaller dimension.         |
| `strokeWidth`                        | `number`             |         8% of circle diameter (at least 2) | Circle track thickness, capped at half the diameter; circle only.                                                                 |
| `color` / `trackColor` / `textColor` | `string`             |                               Theme colors | Progress, track, and text colors; explicit props win.                                                                             |
| `borderRadius`                       | `number`             | Half of line height or circle stroke width | Linear track corner radius, or circular progress end radius; `0` makes flat ends and the circle maximum is half the stroke width. |
| `showText`                           | `boolean`            |                                    `false` | Show the percentage to the right of the line or inside the circle.                                                                |

```tsx
<Progress value={65} showText />
<Progress type="circle" value={65} width={120} strokeWidth={10} borderRadius={4} showText />
```

Vue and uni-app templates can use kebab-case attributes, such as
`<Progress :value="65" :border-radius="0" show-text />`.
{% endraw %}
