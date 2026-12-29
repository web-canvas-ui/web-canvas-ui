---
layout: default
title: 'Switch'
---

{% raw %}
# `<Switch>`

Toggle switch. Supports [Common Props](common.html).

Use `onText` and `offText` for optional labels inside the track. They are hidden by default;
long labels are clipped to the available space without resizing the switch.
Use `onIcon` and `offIcon` to show a built-in [Icon](icon.html) instead; an icon takes precedence
over text for the same state.

```tsx
<Switch onText="On" offText="Off" />
```

```tsx
<Switch onIcon="check" offIcon="close" />
```

| Prop             | Type                         |             Default | Description                   |
| ---------------- | ---------------------------- | ------------------: | ----------------------------- |
| `width`          | `number`                     |                `44` | Switch width.                 |
| `height`         | `number`                     |                `24` | Switch height.                |
| `checked`        | `boolean`                    |                   — | Controlled checked state.     |
| `defaultChecked` | `boolean`                    |             `false` | Uncontrolled initial state.   |
| `disabled`       | `boolean`                    |             `false` | Blocks toggling.              |
| `onColor`        | `string`                     | theme / `"#1677ff"` | Track color when on.          |
| `offColor`       | `string`                     | theme / `"#d9d9d9"` | Track color when off.         |
| `thumbColor`     | `string`                     |    theme / `"#fff"` | Thumb color.                  |
| `onText`         | `string`                     |                   — | Text shown when on.           |
| `offText`        | `string`                     |                   — | Text shown when off.          |
| `onIcon`         | `IconName`                   |                   — | Built-in icon shown when on.  |
| `offIcon`        | `IconName`                   |                   — | Built-in icon shown when off. |
| `onChange`       | `(checked: boolean) => void` |                   — | Fires when the state changes. |
{% endraw %}
