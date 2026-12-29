---
layout: default
title: 'Common props'
---

{% raw %}
# Common Props

Every visible component except `<Canvas>` supports the following transform props:

| Prop                    | Type               | Default | Description                                                                                                                                                                                                   |
| ----------------------- | ------------------ | ------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x`                     | `number`           |     `0` | Horizontal position relative to the parent.                                                                                                                                                                   |
| `y`                     | `number`           |     `0` | Vertical position relative to the parent.                                                                                                                                                                     |
| `rotation`              | `number`           |     `0` | Rotation in radians.                                                                                                                                                                                          |
| `scaleX`                | `number`           |     `1` | Horizontal transform scale.                                                                                                                                                                                   |
| `scaleY`                | `number`           |     `1` | Vertical transform scale.                                                                                                                                                                                     |
| `visible`               | `boolean`          |  `true` | Whether the component is drawn; when `false`, its children are also hidden and do not respond to clicks.                                                                                                      |
| `key`                   | `string \| number` |       — | Stable node key for reconciliation and for `onFrame` lookups (`getNode` / `setNodeTransform`). React, Vue, and uni-app x use their native `key` prop; Svelte and Angular accept it as a component prop/input. |
| {: .common-properties } |

React Native canvas-drawn colors currently accept hex (`#RGB`, `#RRGGBB`, `#RRGGBBAA`),
`transparent`, `black`, and `white`; other CSS color formats are not supported.

<a id="glass-surface"></a>

### Glass surface

The last two color digits specify opacity (`00` transparent to `ff` opaque). Unsupported color
formats throw an error. Glass effects sample and redraw the backdrop, so many large or
continuously animated surfaces can be expensive.

```tsx
<Canvas width={400} height={220}>
    <Rect width={400} height={220} color="#b6d2ef" />
    <Circle x={100} y={70} radius={55} color="#a78bfa" />
    <GlassCard
        x={40}
        y={30}
        width={320}
        height={160}
        frosted
        gradient={{ from: '#80caff55', to: '#f4a8d166' }}
    >
        <Text x={20} y={20} text="Frosted glass" />
    </GlassCard>
</Canvas>
```

In Angular, pass these values as inputs, for example
`[frosted]="true"` and `[gradient]="{ from: '#80caff55', to: '#f4a8d166' }"`.

### Keyboard and accessibility

`Input`, `Textarea`, `DatePicker`, `Button`, `Upload`, `Switch`, `Radio`, `Checkbox`, `Slider`, and `Dropdown` support keyboard focus and native accessibility semantics. Set `ariaLabel` on interactive components for a meaningful name, for example `<Switch ariaLabel="Notifications" />`; text inputs fall back to their placeholder. Form errors are associated with their fields for assistive technology.

Keyboard support for Tabs, Collapse, Carousel, Video, and custom-drawn controls is not yet included. Test keyboard and screen-reader behavior in your application.

### Sizing Rules

- `Rect`, `Upload`, `Dropdown`, `DatePicker`, `Slider`, `Switch`, and `Button` use `width` and `height` to set their size.
- `Circle` uses `radius` (default `10`); the diameter is twice the radius.
- When `width`/`height` are omitted, each component falls back to the default listed in its documentation. `Group` is a container and has no intrinsic width or height; `Grid` lays out based on column count and cell props.
- `Grid` arranges children in order; specify `columns`, `cellHeight`, and an optional `gap`. Cell width can be fixed via `cellWidth` or distributed evenly via `width`. Direct children occupy one cell by default; `GridItem` groups multiple controls and sets col/row spans — sizes of children inside a group remain governed by their own props.
{% endraw %}
