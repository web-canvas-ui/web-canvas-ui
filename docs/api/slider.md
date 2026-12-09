---
layout: default
title: 'Slider'
---

{% raw %}
# `<Slider>`

Draggable slider. Supports [Common Props](common.html).
During a busy drag, intermediate pointer positions may be coalesced; the latest position and
the release position are retained.
Pointer processing does not wait for a rendered frame; drawing still follows the Canvas frame loop.
During dragging, the latest pointer value takes precedence over incoming controlled values.
External value updates resume after release; range changes and disabling still apply immediately.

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
