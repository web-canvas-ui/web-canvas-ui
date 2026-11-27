---
layout: default
title: 'GridItem'
---

{% raw %}
# `<GridItem>`

`GridItem` 是 Grid 内的分组/布局节点，不会独立绘制。它可以包含多个控件，并让这些控件作为一个栅格项一起定位；组内子组件仍使用自己的尺寸和局部坐标。直接放在 `Grid` 下的普通控件仍然有效，默认占一个单元格。

| 属性                                         | 类型     | 默认值 | 说明                                           |
| -------------------------------------------- | -------- | -----: | ---------------------------------------------- |
| `columnSpan`                                 | `number` |    `1` | 占用列数，正整数且不能超过 Grid 的 `columns`。 |
| `rowSpan`                                    | `number` |    `1` | 占用行数，正整数。                             |
| `backgroundColor`                            | `string` |      — | 绘制栅格项背景，覆盖其跨列/跨行单元格区域。    |
| `x` / `y`                                    | `number` |    `0` | 相对栅格单元格起点的偏移。                     |
| `rotation` / `scaleX` / `scaleY` / `visible` | —        |      — | 与 `Group` 相同的变换和可见性属性。            |

Grid 会按行优先放置项目，并跳过已被跨行/跨列项目占用的单元格：

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <GridItem columnSpan={2}>
        <Rect width={180} height={40} color="#f5f8fc" />
        <Text x={8} y={8} text="跨两列的内容组" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

Angular 使用 `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>`，并在对应组件中导入 `GridItem`。
{% endraw %}
