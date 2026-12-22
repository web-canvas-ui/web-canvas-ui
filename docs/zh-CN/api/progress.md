---
layout: default
title: 'Progress'
---

{% raw %}
# `<Progress>`

绘制非交互的线性或环形进度。`value` 会限制在 `min` 至 `max` 范围内。
React Native 使用相同的模式、范围、颜色和百分比显示规则。

Canvas 开启 `staticCache` 时，线性进度的数值更新在满足安全条件下可局部重绘；环形进度及不安全的更新仍会回退到全画布绘制。

| 属性                                 | 类型                 |                                默认值 | 说明                                                                           |
| ------------------------------------ | -------------------- | ------------------------------------: | ------------------------------------------------------------------------------ |
| `value`                              | `number`             |                                  必需 | 当前进度值。                                                                   |
| `min` / `max`                        | `number`             |                           `0` / `100` | 进度范围。                                                                     |
| `type`                               | `'line' \| 'circle'` |                              `'line'` | 线性或环形模式。                                                               |
| `width` / `height`                   | `number`             | 线性 `200` / `12`；环形 `120` / `120` | 轨道尺寸；环形仅设置一项时，另一项相同。两项不相等时圆环居中并按较小尺寸绘制。 |
| `strokeWidth`                        | `number`             |               环形直径的 8%（至少 2） | 环形轨道粗细，最大为直径的一半；仅环形有效。                                   |
| `color` / `trackColor` / `textColor` | `string`             |                                主题色 | 进度、轨道和文字颜色；显式属性优先。                                           |
| `borderRadius`                       | `number`             |        线性高度的一半；环形粗细的一半 | 线性轨道圆角，或环形进度两端的圆角；环形设为 `0` 时为平端，最大为粗细的一半。  |
| `showText`                           | `boolean`            |                               `false` | 是否显示百分比：线性在右侧，环形在中心。                                       |

```tsx
<Progress value={65} showText />
<Progress type="circle" value={65} width={120} strokeWidth={10} borderRadius={4} showText />
```

Vue 和 uni-app 模板支持短横线属性，例如
`<Progress :value="65" :border-radius="0" show-text />`。
{% endraw %}
