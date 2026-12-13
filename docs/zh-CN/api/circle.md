---
layout: default
title: 'Circle'
---

{% raw %}
# `<Circle>`

绘制圆形。支持[通用属性](common.html)。

| 属性          | 类型     |             默认值 | 说明                         |
| ------------- | -------- | -----------------: | ---------------------------- |
| `radius`      | `number` |               `10` | 圆形半径。                   |
| `color`       | `string` | 主题 / `"#e74c3c"` | 填充颜色。                   |
| `stroke`      | `string` |                  — | 描边颜色；不传时不绘制描边。 |
| `strokeWidth` | `number` |                `1` | 描边宽度。                   |

React Native 使用 WebGPU 居中绘制描边；描边宽度必须为正，颜色支持十六进制、`transparent`、`black` 或 `white`。
{% endraw %}
