---
layout: default
title: '通用属性'
---

{% raw %}
# 通用属性

除 `Canvas` 外，所有可视组件都支持以下变换属性：

| 属性                    | 类型               | 默认值 | 说明                                                                                                                                                                                                                    |
| ----------------------- | ------------------ | -----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x`                     | `number`           |    `0` | 相对父级的水平位置。                                                                                                                                                                                                    |
| `y`                     | `number`           |    `0` | 相对父级的垂直位置。                                                                                                                                                                                                    |
| `rotation`              | `number`           |    `0` | 旋转弧度。                                                                                                                                                                                                              |
| `scaleX`                | `number`           |    `1` | 水平变换缩放。                                                                                                                                                                                                          |
| `scaleY`                | `number`           |    `1` | 垂直变换缩放。                                                                                                                                                                                                          |
| `visible`               | `boolean`          | `true` | 是否绘制；设为 `false` 时，其子组件也隐藏且不会响应点击。                                                                                                                                                               |
| `key`                   | `string \| number` |      — | 稳定的节点标识，用于在动态更新时保留节点状态，并支持在 `onFrame` 中通过 `getNode(key)` / `setNodeTransform(key, ...)` 查找与控制；React、Vue 和 uni-app x 使用框架原生 `key`，Svelte 和 Angular 作为组件属性/输入传入。 |
| {: .common-properties } |

React Native 画布绘制的颜色目前支持十六进制（`#RGB`、`#RRGGBB`、`#RRGGBBAA`）以及 `transparent`、`black`、`white`，暂不支持其他 CSS 颜色格式。

<a id="glass-surface"></a>

### 玻璃表面

颜色最后两位表示透明度
（`00` 全透明，`ff` 不透明）。不支持的颜色格式会报错。玻璃效果需要采样并重绘背景，
大量、大尺寸或持续动画的玻璃组件可能增加渲染开销。

```tsx
<Canvas width={400} height={220}>
    <Rect width={400} height={220} color="#b6d2ef" />
    <Circle x={100} y={70} radius={55} color="#a78bfa" />
    <GlassCard
        x={40}
        y={30}
        width={320}
        height={160}
        frosted
        gradient={{ from: '#80caff55', to: '#f4a8d166' }}
    >
        <Text x={20} y={20} text="毛玻璃" />
    </GlassCard>
</Canvas>
```

Angular 使用输入绑定，例如 `[frosted]="true"` 和
`[gradient]="{ from: '#80caff55', to: '#f4a8d166' }"`。

### 键盘与无障碍

`Input`、`Textarea`、`DatePicker`、`Button`、`Upload`、`Switch`、`Radio`、`Checkbox`、`Slider` 和 `Dropdown` 支持键盘焦点和原生无障碍语义。通过交互组件的 `ariaLabel` 设置易理解的名称，例如 `<Switch ariaLabel="接收通知" />`；输入框未指定时使用 placeholder。表单错误会关联到字段的无障碍描述。

此阶段尚未覆盖 Tabs、Collapse、Carousel、Video 和自定义绘制控件的键盘操作。请针对实际应用继续进行键盘与读屏器测试。

### 尺寸规则

- `Rect`、`Upload`、`Dropdown`、`DatePicker`、`Slider`、`Switch`、`Button` 用 `width` 和 `height` 设置尺寸。
- `Circle` 使用 `radius`（默认 `10`）设置半径，直径为半径的两倍。
- `width`/`height` 未设置时使用各组件文档所列默认值。`Group` 是容器，没有独立宽高；`Grid` 根据列数和单元格属性布局。
- `Grid` 按子组件顺序自动排列，指定 `columns`、`cellHeight` 和可选 `gap`；单元格宽度可用 `cellWidth` 固定，也可通过 `width` 平均分配。直接子组件默认占一个单元格；用 `GridItem` 可以把多个控件作为一组并设置跨列/跨行，组内子组件尺寸仍由各自属性决定。
{% endraw %}
