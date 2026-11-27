---
layout: default
title: 'Progress'
---

{% raw %}
# `<Progress>`

Draws a non-interactive progress bar. `value` is clamped between `min` and `max`.

| Prop                                 | Type      |        Default | Description                                               |
| ------------------------------------ | --------- | -------------: | --------------------------------------------------------- |
| `value`                              | `number`  |       Required | Current progress value.                                   |
| `min` / `max`                        | `number`  |    `0` / `100` | Progress range.                                           |
| `width` / `height`                   | `number`  |   `200` / `12` | Track size.                                               |
| `color` / `trackColor` / `textColor` | `string`  |   Theme colors | Progress, track, and text colors; explicit props win.     |
| `borderRadius`                       | `number`  | Half of height | Corner radius.                                            |
| `showText`                           | `boolean` |        `false` | Whether to draw the percentage to the right of the track. |
{% endraw %}
