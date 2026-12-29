---
layout: default
title: Flex 弹性布局
---

{% raw %}
# `<Flex>`

按横向或纵向排列子组件，并按需分配剩余空间或收缩。尺寸直接作用于组件，不会缩放字体。

```tsx
<Flex x={20} y={20} width={400} gap={10} wrap>
    <Input width={160} flexGrow={1} flexShrink={1} placeholder="搜索" />
    <Button width={80} text="搜索" onClick={search} />
</Flex>
```

| 属性              | 类型                             | 默认值         | 说明                                                                  |
| ----------------- | -------------------------------- | -------------- | --------------------------------------------------------------------- |
| `direction`       | `'horizontal'` / `'vertical'`    | `'horizontal'` | 排列方向。横向必须提供 `width`，纵向必须提供 `height`，且为有限正数。 |
| `width`、`height` | `number`                         | —              | 主轴为固定可用空间；交叉轴为最小尺寸。其他尺寸须为非负有限数。        |
| `gap`             | `number`                         | `0`            | 子项及换行之间的间距，非负有限数。                                    |
| `align`           | `'start'` / `'center'` / `'end'` | `'start'`      | 每行或每列内的交叉轴对齐方式。                                        |
| `wrap`            | `boolean`                        | `false`        | 空间不足时换行；纵向排列时换列。                                      |

直接子组件可设置 `flexGrow` 和 `flexShrink`，均为非负有限数，默认 `0`。剩余空间按 `flexGrow` 比例分配；不足时按 `flexShrink` 与原始尺寸的乘积分配收缩量。一般最小缩至零；DatePicker 和 Dropdown 的最小宽高分别为 40 和 20（若原尺寸更小则保持原尺寸）。未开启收缩的子项保持原尺寸；仍放不下时会溢出，Flex 不裁剪。换行在伸缩前按子项原始尺寸分组，每行独立分配空间。子组件的 `x`、`y` 是排列后的偏移，不改变槽位。

目前可伸缩的尺寸：横向支持 Rect、Button、GlassButton、Image、Input、GlassInput、InputNumber、Textarea、Slider、GlassSlider、DatePicker、Dropdown、Video、CustomDraw 和 CanvasView 的宽度；纵向支持 Rect、Button、GlassButton、Image、Slider、GlassSlider、DatePicker、Dropdown、Video、CustomDraw 和 CanvasView 的高度。其他组件仍可作为固定尺寸子项。Rect 的描边计入占用空间，且描边本身不会收缩。对不支持的尺寸以及带旋转或缩放的伸缩子项设置伸缩仍会报错。Image 使用 `objectFit` 控制图片在伸缩后区域内的适配方式。

React Native 按文本渲染框（默认 100 × 40）布局，尚不会测量文本固有尺寸。

布局会在内容或状态变化后重新计算；大量子项、深层嵌套或每帧变动会增加开销。它不是虚拟列表。Vue、Svelte 从各自入口导入 `Flex`；Angular 使用 `<canvas-flex [width]="400">`，子项使用 `[flexGrow]="1"`。
{% endraw %}
