---
layout: default
title: 'Slider'
---

{% raw %}
# `<Slider>`

Draggable slider. Supports [Common Props](common.html).
During a busy drag, intermediate pointer positions may be coalesced; the latest position and
the release position are retained.

| Prop               | Type                      |             Default | Description                    |
| ------------------ | ------------------------- | ------------------: | ------------------------------ |
| `width` / `height` | `number`                  |        `160` / `32` | Slider size.                   |
| `min` / `max`      | `number`                  |         `0` / `100` | Min and max values.            |
| `step`             | `number`                  |                 `1` | Step size.                     |
| `value`            | `number`                  |                   — | Controlled value.              |
| `defaultValue`     | `number`                  |               `min` | Uncontrolled initial value.    |
| `disabled`         | `boolean`                 |             `false` | Disables dragging.             |
| `trackColor`       | `string`                  | theme / `"#f0f0f0"` | Track color.                   |
| `activeColor`      | `string`                  | theme / `"#1677ff"` | Filled track and border color. |
| `thumbColor`       | `string`                  |    theme / `"#fff"` | Thumb color.                   |
| `onChange`         | `(value: number) => void` |                   — | Fires when the value changes.  |
{% endraw %}
