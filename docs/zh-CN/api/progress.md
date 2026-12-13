---
layout: default
title: 'Progress'
---

{% raw %}
# `<Progress>`

绘制非交互进度条。`value` 会限制在 `min` 至 `max` 范围内。
React Native 使用相同的范围、颜色、圆角和百分比显示规则。

| 属性                                 | 类型      |       默认值 | 说明                                 |
| ------------------------------------ | --------- | -----------: | ------------------------------------ |
| `value`                              | `number`  |         必需 | 当前进度值。                         |
| `min` / `max`                        | `number`  |  `0` / `100` | 进度范围。                           |
| `width` / `height`                   | `number`  | `200` / `12` | 轨道尺寸。                           |
| `color` / `trackColor` / `textColor` | `string`  |       主题色 | 进度、轨道和文字颜色；显式属性优先。 |
| `borderRadius`                       | `number`  |   高度的一半 | 圆角半径。                           |
| `showText`                           | `boolean` |      `false` | 是否在轨道右侧绘制百分比。           |
{% endraw %}
