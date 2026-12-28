---
layout: default
title: Popover
---

{% raw %}
# `<Popover>` and `<PopoverContent>`

`Popover` displays interactive Canvas children in a floating panel. Supply exactly one trigger, followed by one `PopoverContent` with positive finite dimensions:

```tsx
<Popover x={20} y={40} trigger="click" onOpenChange={(open) => console.log(open)}>
    <Button text="Edit" />
    <PopoverContent width={240} height={120}>
        <Input x={12} y={12} width={216} placeholder="Name" />
        <Button x={12} y={60} text="Confirm" />
    </PopoverContent>
</Popover>
```

| Popover prop   | Type                                     | Default    | Description                                             |
| -------------- | ---------------------------------------- | ---------- | ------------------------------------------------------- |
| `trigger`      | `'click' \| 'hover'`                     | `'click'`  | Click to toggle, or open on hover and focus.            |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Preferred placement; flips or shifts near canvas edges. |
| `open`         | `boolean`                                | —          | Controlled visibility.                                  |
| `defaultOpen`  | `boolean`                                | `false`    | Initial uncontrolled visibility.                        |
| `disabled`     | `boolean`                                | `false`    | Disables opening.                                       |
| `onOpenChange` | `(open: boolean) => void`                | —          | Called when visibility is requested to change.          |
| `children`     | trigger and PopoverContent               | required   | One trigger followed by one panel.                      |

`PopoverContent` requires `width` and `height`. Its children use coordinates relative to the panel and are clipped to it.

| PopoverContent prop | Type     | Default           | Description             |
| ------------------- | -------- | ----------------- | ----------------------- |
| `backgroundColor`   | `string` | Theme / `#fff`    | Panel background color. |
| `borderColor`       | `string` | Theme / `#d9d9d9` | Panel outline color.    |

The panel may extend outside a ScrollView, but never outside the Canvas; a panel larger than the Canvas is clipped. Moving or scrolling the trigger updates its position. Click outside or press Escape to close; hover panels also close when pointer and focus leave. A controlled `open` value must be updated by the caller in `onOpenChange`.

Vue uses `:default-open`; Angular uses `<canvas-popover>` and `<canvas-popover-content>` with `[onOpenChange]` or `(openChange)`. Svelte exports both components.

React Native renders the panel in a separate WebGPU canvas inside a native overlay, so it is not included in the parent Canvas export. Outside presses within the Canvas dismiss it; on the web, presses outside the Canvas also dismiss it. A popover inside a React Native ScrollView is clipped to its viewport.
{% endraw %}
