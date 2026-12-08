---
layout: default
title: 'Switch'
---

{% raw %}
# `<Switch>`

Toggle switch. Supports [Common Props](common.html).

The base size is 44 by 24. Use `scaleX` and `scaleY` to scale the control.
The removed `width`, `height`, and `size` props cause an error if supplied.

| Prop               | Type                         |             Default | Description                   |
| ------------------ | ---------------------------- | ------------------: | ----------------------------- |
| `checked`          | `boolean`                    |                   — | Controlled checked state.     |
| `defaultChecked`   | `boolean`                    |             `false` | Uncontrolled initial state.   |
| `disabled`         | `boolean`                    |             `false` | Blocks toggling.              |
| `onColor`          | `string`                     | theme / `"#1677ff"` | Track color when on.          |
| `offColor`         | `string`                     | theme / `"#d9d9d9"` | Track color when off.         |
| `thumbColor`       | `string`                     |    theme / `"#fff"` | Thumb color.                  |
| `onChange`         | `(checked: boolean) => void` |                   — | Fires when the state changes. |
{% endraw %}
