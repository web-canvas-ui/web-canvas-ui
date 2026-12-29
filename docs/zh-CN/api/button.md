---
layout: default
title: 'Button'
---

{% raw %}
# `<Button>`

Canvas 绘制按钮。支持[通用属性](common.html)。

按压颜色由实际背景色生成，无论背景色来自主题还是 `backgroundColor`。

| 属性               | 类型               |             默认值 | 说明                                    |
| ------------------ | ------------------ | -----------------: | --------------------------------------- |
| `width` / `height` | `number`           |       `120` / `40` | 按钮宽高。                              |
| 子内容             | `string \| number` |                  — | 按钮文字，可用 `text` 替代。            |
| `text`             | `string`           |                  — | 按钮文字；同时提供时优先于 `children`。 |
| `fontSize`         | `number`           |               `15` | 字号。                                  |
| `fontColor`        | `string`           |    主题 / `"#fff"` | 文字颜色。                              |
| `backgroundColor`  | `string`           | 主题 / `"#1677ff"` | 背景颜色。                              |
| `borderColor`      | `string`           |                  — | 描边颜色。                              |
| `borderRadius`     | `number`           |                `6` | 圆角半径。                              |
| `disabled`         | `boolean`          |            `false` | 禁用按钮。                              |
| `onClick`          | `() => void`       |                  — | 按钮点击回调。                          |
{% endraw %}
