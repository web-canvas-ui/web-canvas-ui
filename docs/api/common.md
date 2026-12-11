---
layout: default
title: 'Common props'
---

{% raw %}
# Common Props

Every visible component except `<Canvas>` supports the following transform props:

| Prop       | Type      | Default | Description                                                                                              |
| ---------- | --------- | ------: | -------------------------------------------------------------------------------------------------------- |
| `x`        | `number`  |     `0` | Horizontal position relative to the parent.                                                              |
| `y`        | `number`  |     `0` | Vertical position relative to the parent.                                                                |
| `rotation` | `number`  |     `0` | Rotation in radians.                                                                                     |
| `scaleX`   | `number`  |     `1` | Horizontal transform scale.                                                                              |
| `scaleY`   | `number`  |     `1` | Vertical transform scale.                                                                                |
| `visible`  | `boolean`          |  `true` | Whether the component is drawn; when `false`, its children are also hidden and do not respond to clicks. |
| `key`      | `string \| number` |       — | Stable node key for reconciliation and for `onFrame` lookups (`getNode` / `setNodeTransform`). React, Vue, and uni-app x use their native `key` prop; Svelte and Angular accept it as a component prop/input. |

### Keyboard and accessibility

`Input`, `Textarea`, `DatePicker`, `Button`, `Upload`, `Switch`, `Radio`, `Checkbox`, `Slider`, and `Dropdown` support keyboard focus and native accessibility semantics. Set `ariaLabel` on interactive components for a meaningful name, for example `<Switch ariaLabel="Notifications" />`; text inputs fall back to their placeholder. Form errors are associated with their fields for assistive technology.

Keyboard support for Tabs, Collapse, Carousel, Video, and custom-drawn controls is not yet included. Test keyboard and screen-reader behavior in your application.

In Worker mode, clicking the Canvas outside an empty text input may temporarily put a space in its native overlay until it is focused again, to clear the system caret indicator. The component value and change callbacks remain unchanged, but direct DOM and assistive-technology readers can observe the space.

### Null and undefined props

The engine detects known invalid `null` or `undefined` props, logs the component and property in English, and skips the affected component instead of blocking other components. This does not cover every possible runtime error or invalid value inside application callbacks. Valid optional and nullable values continue to work normally. Correcting the prop restores the component on the next update.

### Sizing Rules

- `Rect`, `Upload`, `Dropdown`, `DatePicker`, `Slider`, `Switch`, and `Button` use `width` and `height` to set their size.
- `Circle` uses `radius` (default `10`); the diameter is twice the radius.
- When `width`/`height` are omitted, each component falls back to the default listed in its documentation. `Group` is a container and has no intrinsic width or height; `Grid` lays out based on column count and cell props.
- `Grid` arranges children in order; specify `columns`, `cellHeight`, and an optional `gap`. Cell width can be fixed via `cellWidth` or distributed evenly via `width`. Direct children occupy one cell by default; `GridItem` groups multiple controls and sets col/row spans — sizes of children inside a group remain governed by their own props.
{% endraw %}
