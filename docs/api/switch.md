---
layout: default
title: 'Switch'
---

{% raw %}
# `<Switch>`

Toggle switch. Supports [Common Props](#common-props).

| Prop               | Type                         |             Default | Description                   |
| ------------------ | ---------------------------- | ------------------: | ----------------------------- |
| `width` / `height` | `number`                     |         `44` / `24` | Switch size.                  |
| `checked`          | `boolean`                    |                   — | Controlled checked state.     |
| `defaultChecked`   | `boolean`                    |             `false` | Uncontrolled initial state.   |
| `disabled`         | `boolean`                    |             `false` | Blocks toggling.              |
| `onColor`          | `string`                     | theme / `"#1677ff"` | Track color when on.          |
| `offColor`         | `string`                     | theme / `"#d9d9d9"` | Track color when off.         |
| `thumbColor`       | `string`                     |    theme / `"#fff"` | Thumb color.                  |
| `onChange`         | `(checked: boolean) => void` |                   — | Fires when the state changes. |
{% endraw %}
