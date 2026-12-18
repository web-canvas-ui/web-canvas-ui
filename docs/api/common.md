---
layout: default
title: 'Common props'
---

{% raw %}
# Common Props

Every visible component except `<Canvas>` supports the following transform props:

| Prop       | Type               | Default | Description                                                                                                                                                                                                   |
| ---------- | ------------------ | ------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x`        | `number`           |     `0` | Horizontal position relative to the parent.                                                                                                                                                                   |
| `y`        | `number`           |     `0` | Vertical position relative to the parent.                                                                                                                                                                     |
| `rotation` | `number`           |     `0` | Rotation in radians.                                                                                                                                                                                          |
| `scaleX`   | `number`           |     `1` | Horizontal transform scale.                                                                                                                                                                                   |
| `scaleY`   | `number`           |     `1` | Vertical transform scale.                                                                                                                                                                                     |
| `visible`  | `boolean`          |  `true` | Whether the component is drawn; when `false`, its children are also hidden and do not respond to clicks.                                                                                                      |
| `key`      | `string \| number` |       — | Stable node key for reconciliation and for `onFrame` lookups (`getNode` / `setNodeTransform`). React, Vue, and uni-app x use their native `key` prop; Svelte and Angular accept it as a component prop/input. |

React Native ordinary components support these position, visibility, and transform props. Most
transformed components use a separate native canvas layer: its contents are excluded from parent
Canvas exports, layering and popups can differ, and device WebGPU texture limits apply. A
transformed component cannot be a Tooltip or Popover trigger; place the popup inside a transformed
Group instead. Dialog cannot be nested inside a transformed layer. Adding or removing transform
props remounts the affected content; keep those props present to retain state.

React Native glass components apply their own rotation and scale on the same canvas, preserving
backdrop sampling. Their default appearance is unchanged without a transform. A transformed
`GlassCard` cannot contain transformed canvas layers, `ScrollView`, `Dialog`, `Dropdown`,
`DatePicker`, `InputNumber`, `Pagination`, `Tabs`, `Collapse`, or `Carousel`; these combinations
report an error. Placing glass components in a transformed Group can change backdrop sampling
because the Group uses a separate canvas. `onFrame` node operations are not yet supported.

React Native canvas-drawn colors currently accept hex (`#RGB`, `#RRGGBB`, `#RRGGBBAA`),
`transparent`, `black`, and `white`; other CSS color formats are not supported.

`CustomDraw` and `CanvasView` are not implemented yet.

<a id="glass-surface"></a>

### Glass surface

All Glass components accept `frosted?: boolean` and
`gradient?: { from: string; to: string }`. `frosted` defaults to `false` and blurs the
previously drawn Canvas background without refraction or dark edge shadows; it still samples the
same Canvas, not external DOM or native views. Explicit gradient colors must be `#RRGGBB` or `#RRGGBBAA`; use
alpha to retain transparency. Most components have no default gradient. On the shared Canvas
renderer, GlassSlider and GlassSwitch instead default to a theme-colored track gradient.

On the shared Canvas renderer, GlassTabs applies `gradient` to its background, GlassSwitch to its
track when on, and GlassSlider to its active track. Slider gradients run left to right across the
full track width; other glass surface gradients run diagonally. GlassRadio and GlassCheckbox apply
the gradient to their glass indicators. `frosted` affects the slider and switch tracks and the
Tabs background, not their thumbs. React Native currently applies the custom gradient to the lens
or thumb.

Draw the background first. Opaque gradient colors hide the background; the last two hex
digits specify opacity (`00` transparent to `ff` opaque). Invalid color formats throw an
error. Glass effects sample and redraw the backdrop, so many large or animated surfaces
can be expensive.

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
