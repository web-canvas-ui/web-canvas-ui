---
layout: default
title: 'GlassSwitch'
---

{% raw %}
# `<GlassSwitch>`

A glass switch with a refractive thumb, spring hover and smooth switching. The thumb grows
while moving and returns to its normal size at either end. It uses the same
state and form behavior as [Switch](switch.html).

| Prop                         | Type                         | Default  | Description                              |
| ---------------------------- | ---------------------------- | -------- | ---------------------------------------- |
| `checked` / `defaultChecked` | `boolean`                    | `false`  | Controlled / initial uncontrolled state. |
| `disabled`                   | `boolean`                    | `false`  | Disables interaction.                    |
| `ariaLabel`                  | `string`                     | `Switch` | Accessible name.                         |
| `width`                      | `number`                     | `44`     | Switch width.                            |
| `height`                     | `number`                     | `24`     | Switch height.                           |
| `onChange`                   | `(checked: boolean) => void` | —        | Called when the state changes.           |

```tsx
<GlassSwitch checked={enabled} onChange={setEnabled} ariaLabel="Notifications" />
```

Supports mouse, touch and keyboard through its native accessible switch. Reduced motion makes
the thumb's movement and hover response immediate. The thumb refracts previously drawn Canvas
content, not external DOM; its containing virtual grid does not use bitmap caching.
The on track uses a translucent `--canvas-ui-switch-on` theme color; the off track remains neutral.
The standard Switch color props are not supported.
React, Vue, Svelte, Angular, and uni-app x are supported. Angular uses `canvas-glass-switch` and emits
`(checkedChange)`.
{% endraw %}
