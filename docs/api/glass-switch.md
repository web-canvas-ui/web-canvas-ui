---
layout: default
title: 'GlassSwitch'
---

{% raw %}
# `<GlassSwitch>`

| Glass surface prop | Type                           | Default                  | Description                                              |
| ------------------ | ------------------------------ | ------------------------ | -------------------------------------------------------- |
| `frosted`          | `boolean`                      | `false`                  | Blur the glass track backdrop, not the thumb.            |
| `gradient`         | `{ from: string; to: string }` | Theme color when checked | Tint the glass track diagonally, not the circular thumb. |

See [glass surface options](common.html#glass-surface) for details.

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
When checked, the default track gradient uses `--canvas-ui-switch-on`, from transparent to opaque.
A custom gradient overrides it. The off track has no gradient; the full track is a glass surface
and the circular thumb has no gradient. Standard Switch color props are not supported. These
track effects apply to the shared Canvas renderer; React Native currently uses a theme-colored on
track and applies the custom gradient to the thumb.
React, Vue, Svelte, Angular, and uni-app x are supported. Angular uses `canvas-glass-switch` and emits
`(checkedChange)`.
{% endraw %}
