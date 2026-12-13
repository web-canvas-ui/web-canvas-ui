---
layout: default
title: Stack 自动排列容器
---

{% raw %}
# `<Stack>`

按横向或纵向自动排列直接子组件，无需逐个计算坐标。

```tsx
<Stack x={20} y={20} direction="vertical" gap={12} width={240} align="center">
    <Input width={200} placeholder="姓名" />
    <Button text="保存" onClick={save} />
</Stack>
```

| 属性              | 类型                             | 默认值       | 说明                                           |
| ----------------- | -------------------------------- | ------------ | ---------------------------------------------- |
| `direction`       | `'vertical'` / `'horizontal'`    | `'vertical'` | 排列方向。                                     |
| `gap`             | `number`                         | `0`          | 相邻可见子组件的间距，非负有限数。             |
| `align`           | `'start'` / `'center'` / `'end'` | `'start'`    | 交叉轴对齐方式。                               |
| `width`、`height` | `number`                         | 自动         | 非负有限数，作为最小尺寸；内容较大时自动扩展。 |
| `children`        | 子组件                           | —            | 自动排列的直接子组件。                         |

根据可见子组件的实际边界自动测量，包括嵌套内容及旋转、缩放。直接子组件的 `x`、`y` 是排列位置上的额外偏移，不会改变该子组件的槽位或后续子组件的位置，因此可能发生重叠。`Stack` 不裁剪内容，也不支持伸缩或换行；需要滚动时可与 [ScrollView](scroll-view.html) 组合。

React Native 按文本渲染框（默认 100 × 40）布局，尚不会测量文本固有尺寸。需要精确间距时请显式设置文本尺寸；变换后的子组件使用独立原生层，详见[通用属性](common.html)。

内容或状态变化后会重新测量受影响的布局；不是虚拟列表，大量子节点或频繁变化的复杂子树会增加计算开销。大量等高列表可考虑 [Grid 虚拟化](grid.html)。

Vue 和 Svelte 从各自入口导入 `Stack`；Angular 导入 `Stack` 并使用 `<canvas-stack direction="horizontal" [gap]="12">`。不要在同一个 Canvas 树中混用不同框架的组件。
{% endraw %}
