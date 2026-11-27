---
layout: default
title: 'GridItem'
---

{% raw %}
# `<GridItem>`

`GridItem` is a grouping/layout node inside a Grid and does not draw anything itself. It can contain multiple controls, positioning them together as one grid entry; children inside the group still use their own sizes and local coordinates. Placing ordinary controls directly under `Grid` also works — they each occupy one cell by default.

| Prop                                         | Type     | Default | Description                                                                   |
| -------------------------------------------- | -------- | ------: | ----------------------------------------------------------------------------- |
| `columnSpan`                                 | `number` |     `1` | Number of columns to span; a positive integer not exceeding Grid's `columns`. |
| `rowSpan`                                    | `number` |     `1` | Number of rows to span; positive integer.                                     |
| `backgroundColor`                            | `string` |       — | Draws a grid-item background covering its spanned cells.                      |
| `x` / `y`                                    | `number` |     `0` | Offset from the cell's origin.                                                |
| `rotation` / `scaleX` / `scaleY` / `visible` | —        |       — | Same transform and visibility props as `Group`.                               |

Grid places items row by row, skipping cells already occupied by spanning items:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <GridItem columnSpan={2}>
        <Rect width={180} height={40} color="#f5f8fc" />
        <Text x={8} y={8} text="Group spanning two columns" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

Angular uses `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>` and imports `GridItem` from the corresponding module.
{% endraw %}
