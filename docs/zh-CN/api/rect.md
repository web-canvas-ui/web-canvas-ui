---
layout: default
title: 'Rect'
---

{% raw %}
# `<Rect>`

绘制矩形。支持[通用属性](common.html)。

| 属性          | 类型                             |                 默认值 | 说明                         |
| ------------- | -------------------------------- | ---------------------: | ---------------------------- |
| `width`       | `number`                         |                  `100` | 宽度。                       |
| `height`      | `number`                         |                   `40` | 高度。                       |
| `color`       | `string \| CanvasLinearGradient` | 主题 / `"transparent"` | 填充颜色或线性渐变。         |
| `radius`      | `number`                         |                    `0` | 圆角半径。                   |
| `stroke`      | `string`                         |                      — | 描边颜色；不传时不绘制描边。 |
| `strokeWidth` | `number`                         |                    `1` | 描边宽度。                   |

线性渐变可通过 `from` 和 `to` 指定渐变线的起点与终点，坐标范围为 `0` 到 `1`，相对于矩形自身。
例如：`{ type: 'linear', from: { x: 0.2, y: 0.1 }, to: { x: 0.8, y: 0.9 }, stops: [{ offset: 0, color: '#1677ff' }, { offset: 1, color: '#52c41a' }] }`。
不传坐标时，可通过 `direction` 选择 `vertical`（默认）、`horizontal` 或 `diagonal`。

React Native 使用 WebGPU 居中绘制描边；描边宽度必须为正，颜色支持十六进制、`transparent`、`black` 或 `white`。
{% endraw %}
