---
layout: default
title: 'Rect'
---

{% raw %}
# `<Rect>`

绘制矩形。支持[通用属性](common.html)。

| 属性          | 类型     |                 默认值 | 说明                         |
| ------------- | -------- | ---------------------: | ---------------------------- |
| `width`       | `number` |                  `100` | 宽度。                       |
| `height`      | `number` |                   `40` | 高度。                       |
| `color`       | `string` | 主题 / `"transparent"` | 填充颜色。                   |
| `radius`      | `number` |                    `0` | 圆角半径。                   |
| `stroke`      | `string` |                      — | 描边颜色；不传时不绘制描边。 |
| `strokeWidth` | `number` |                    `1` | 描边宽度。                   |

React Native 使用 WebGPU 居中绘制描边；描边宽度必须为正，颜色支持十六进制、`transparent`、`black` 或 `white`。
{% endraw %}
