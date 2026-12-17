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

To calculate the pixel width of a child that fills a `GridItem` span, use the Grid total width, column count, gap, and `columnSpan`:

```tsx
const getGridItemWidth = ({
    width,
    columns,
    gap,
    columnSpan,
}: {
    width: number;
    columns: number;
    gap: number;
    columnSpan: number;
}) => {
    const cellWidth = (width - gap * (columns - 1)) / columns;
    return cellWidth * columnSpan + gap * (columnSpan - 1);
};

const gridWidth = 395;
const gridColumns = 3;
const gridGap = 8;
const span2Width = getGridItemWidth({
    width: gridWidth,
    columns: gridColumns,
    gap: gridGap,
    columnSpan: 2,
});

<Grid
    width={gridWidth}
    columns={gridColumns}
    gap={gridGap}
    cellHeight={50}
>
    <GridItem columnSpan={2}>
        <Rect width={span2Width} height={40} color="#f5f8fc" />
        <Text width={span2Width} y={8} textAlign="center" text="Spans 2 columns" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

This is useful for children such as `Rect` or `Text` that need an explicit width. The formula subtracts the gaps before dividing the remaining width into equal columns, then adds the internal gaps covered by the span.

Angular uses `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>` and imports `GridItem` from the corresponding module.
{% endraw %}
