---
layout: default
title: 'Circle'
---

{% raw %}
# `<Circle>`

绘制圆形。支持[通用属性](common.html)。

| 属性          | 类型                                                    |             默认值 | 说明                         |
| ------------- | ------------------------------------------------------- | -----------------: | ---------------------------- |
| `radius`      | `number`                                                |               `10` | 圆形半径。                   |
| `color`       | `string \| CanvasConicGradient \| CanvasRadialGradient` | 主题 / `"#e74c3c"` | 填充颜色或渐变。             |
| `stroke`      | `string`                                                |                  — | 描边颜色；不传时不绘制描边。 |
| `strokeWidth` | `number`                                                |                `1` | 描边宽度。                   |

React Native 使用 WebGPU 居中绘制描边；描边宽度必须为正，颜色支持十六进制、`transparent`、`black` 或 `white`。

`type: 'conic'` 表示从顶部开始顺时针旋转，`type: 'radial'` 表示从圆心向边缘扩散。通过 `stops` 设置 `0` 到 `1` 的色标，渐变几何不可自定义。例如：
`color={{ type: 'radial', stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#1677ff' }] }}`。
{% endraw %}
