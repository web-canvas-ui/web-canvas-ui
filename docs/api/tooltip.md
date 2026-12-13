---
layout: default
title: Tooltip
---

{% raw %}
# `<Tooltip>`

`Tooltip` shows a text hint when its single Canvas child is hovered or receives keyboard focus.

```tsx
<Tooltip x={20} y={80} text="Save the current changes">
    <Button text="Save" />
</Tooltip>
```

| Prop           | Type                                     | Default  | Description                                               |
| -------------- | ---------------------------------------- | -------- | --------------------------------------------------------- |
| `text`         | `string`                                 | required | Hint text, wrapped within the canvas.                     |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'`  | Preferred placement; flips or shifts near canvas edges.   |
| `open`         | `boolean`                                | —        | Controlled visibility.                                    |
| `defaultOpen`  | `boolean`                                | `false`  | Initial uncontrolled visibility.                          |
| `disabled`     | `boolean`                                | `false`  | Disables opening.                                         |
| `onOpenChange` | `(open: boolean) => void`                | —        | Called when visibility is requested to change.            |
| `children`     | one Canvas component                     | required | The trigger; its own position is relative to the Tooltip. |

The hint appears above other Canvas content and can extend outside a ScrollView, but is clipped at the Canvas boundary. It closes after the pointer and focus leave, or when Escape is pressed. A focused trigger exposes the hint as an accessible description. For interactive content, use [Popover](popover.html).

Vue uses `:default-open` and Angular uses `<canvas-tooltip>` with `[onOpenChange]` or `(openChange)`. Svelte exports `Tooltip` from its adapter.

In React Native the hint is a native overlay rather than WebGPU content, so it is not included in Canvas exports. Native controls receive an accessibility hint; support for exposing it on the web depends on the React Native web implementation. Touch alone does not open a tooltip. A tooltip inside a React Native ScrollView is clipped to its viewport.
{% endraw %}
