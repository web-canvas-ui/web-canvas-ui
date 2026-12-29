---
layout: default
title: 'Button'
---

{% raw %}
# `<Button>`

Canvas-drawn button. Supports [Common Props](common.html).

The pressed color is derived from the background, whether themed or set with `backgroundColor`.

| Prop               | Type               |             Default | Description                                                |
| ------------------ | ------------------ | ------------------: | ---------------------------------------------------------- |
| `width` / `height` | `number`           |        `120` / `40` | Button size.                                               |
| Children           | `string \| number` |                   — | Button label; can be replaced by `text`.                   |
| `text`             | `string`           |                   — | Button label; wins over `children` when both are provided. |
| `fontSize`         | `number`           |                `15` | Font size.                                                 |
| `fontColor`        | `string`           |    theme / `"#fff"` | Text color.                                                |
| `backgroundColor`  | `string`           | theme / `"#1677ff"` | Background color.                                          |
| `borderColor`      | `string`           |                   — | Stroke color.                                              |
| `borderRadius`     | `number`           |                 `6` | Corner radius.                                             |
| `disabled`         | `boolean`          |             `false` | Disables the button.                                       |
| `onClick`          | `() => void`       |                   — | Click callback.                                            |
{% endraw %}
