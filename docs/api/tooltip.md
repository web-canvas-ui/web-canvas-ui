---
layout: default
title: Tooltip
---

{% raw %}
# `<Tooltip>`

`Tooltip` shows a text hint when its single Canvas child is hovered or receives keyboard focus by default. Set `trigger` to `'click'` to toggle it by clicking instead.

```tsx
<Tooltip x={20} y={80} text="Save the current changes" trigger="click">
    <Button text="Save" />
</Tooltip>
```

| Prop           | Type                                     | Default   | Description                                                 |
| -------------- | ---------------------------------------- | --------- | ----------------------------------------------------------- |
| `text`         | `string`                                 | required  | Hint text, wrapped within the canvas.                       |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'`   | Preferred placement; flips or shifts near canvas edges.     |
| `trigger`      | `'click' \| 'hover'`                     | `'hover'` | `'hover'` opens on hover/focus; `'click'` toggles on click. |
| `open`         | `boolean`                                | —         | Controlled visibility.                                      |
| `defaultOpen`  | `boolean`                                | `false`   | Initial uncontrolled visibility.                            |
| `disabled`     | `boolean`                                | `false`   | Disables opening.                                           |
| `onOpenChange` | `(open: boolean) => void`                | —         | Called when visibility is requested to change.              |
| `children`     | one Canvas component                     | required  | The trigger; its own position is relative to the Tooltip.   |

The hint appears above other Canvas content and can extend outside a ScrollView, but is clipped at the Canvas boundary. Hover-triggered hints close after the pointer and focus leave; click-triggered hints close when clicked again or when clicking outside. Either mode can be dismissed with Escape. A focused trigger exposes the hint as an accessible description. For interactive content, use [Popover](popover.html).

Vue uses `:default-open` and Angular uses `<canvas-tooltip>` with `[onOpenChange]` or `(openChange)`. Svelte exports `Tooltip` from its adapter.

In React Native the hint is a native overlay rather than WebGPU content, so it is not included in Canvas exports. A tooltip inside a React Native ScrollView is clipped to its viewport.
{% endraw %}
