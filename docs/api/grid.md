---
layout: default
title: 'Grid'
---

{% raw %}
# `<Grid>`

Places children in order into fixed-size cells, wrapping to the next row once a row fills the specified column count. `Grid` does not draw a background; it is a layout container and can use transform props like `Group`.

React Native supports scrolling, virtualization, spans and Grid transforms using separate native canvas layers. Fixed-height content and popups are clipped to the scroll viewport. These layers are not included in the parent Canvas export, and their stacking may differ from Canvas content; transformed grids without a fixed height are subject to the device WebGPU texture size limit.

| Prop         | Type                          | Required | Default | Description                                                                                                                                                                                                             |
| ------------ | ----------------------------- | -------: | ------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`    | `number`                      |      Yes |       — | Columns per row; must be a positive integer.                                                                                                                                                                            |
| `width`      | `number`                      |       No |       — | Total Grid width. Required when `cellWidth` is not passed; distributed evenly across columns after subtracting inter-column gaps. Can be omitted when `cellWidth` is set — width is then derived from the column count. |
| `height`     | `number`                      |       No |       — | Fixed visible height. Overflow is clipped and a scrollbar appears; wheel scrolling works inside the Grid.                                                                                                               |
| `cellWidth`  | `number`                      |       No |       — | Fixed logical cell width; takes precedence over `width` auto-distribution. Must be positive.                                                                                                                            |
| `cellHeight` | `number`                      |      Yes |       — | Logical cell height; must be positive.                                                                                                                                                                                  |
| `gap`        | `number`                      |       No |     `0` | Equal row and column spacing; must not be negative.                                                                                                                                                                     |
| `virtual`    | `boolean`                     |       No | `false` | Mount only items near the viewport; requires `height`.                                                                                                                                                                  |
| `onScroll`   | `(scrollTop: number) => void` |       No |       — | Scroll position change callback, in logical pixels.                                                                                                                                                                     |

Direct children keep their own `x` and `y`, plus the offset of the cell they fall into. When `cellWidth` is not passed, columns are equal-width: `(width - gap * (columns - 1)) / columns`. A child's own size is not automatically stretched.

A `<GridItem>` passes its span-expanded area down to the controls it groups. Explicitly declaring either of these props takes precedence, so a node can be narrower than its cell.

To split the total width evenly across columns, omit `cellWidth`:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

Angular uses `<canvas-grid [columns]="3" [width]="316" [cellHeight]="50" [gap]="8">` and imports `Grid` from the corresponding module.

Once a Grid has a `height`, content beyond the visible area is scrollable via the mouse wheel and children are clipped inside the fixed height:

```tsx
<Grid columns={1} width={280} height={180} cellHeight={44} gap={4}>
    {items.map((item) => (
        <GridItem key={item.id}>
            <Text text={item.label} />
        </GridItem>
    ))}
</Grid>
```

During a scrollbar drag, the Worker may coalesce intermediate pointer moves when rendering falls behind. Pointer events and `onScroll` report positions actually processed, including the final position, rather than every mouse movement.

For large data sets, use `<Grid ... height={180} virtual>` (Angular: `[virtual]="true"`). Only items within the viewport and approximately one row above and below it are mounted; the window updates as you scroll, and row and column spans still affect layout. Offscreen items are unmounted, so store uncontrolled input and other state externally using controlled values and stable keys. Visibility is based on the cell area, not overflow caused by drawing, rotation, or scaling. Initial layout and framework child creation still process all supplied items.

When a virtual Grid contains only GridItem, Group, Rect, Circle and Text nodes, scrolling updates its visible children without reconciling the entire scene. Other content uses the normal reconciliation path. With Canvas `staticCache` enabled, eligible Grid scrolling can also repaint only the affected region; unsafe or simultaneous changes may still require a full repaint.

Where possible, unchanged static virtual grids reuse their drawing when other components repaint. Scrolling, content changes, and theme changes invalidate it. Grids containing videos, images, `CustomDraw`, or `CanvasView` are drawn normally to keep dynamic content current. In React, memoize the whole Grid element with `useMemo` to avoid recreating and compiling its children when unrelated state changes; include the data and all values affecting the list in the dependency array:

The Worker can also reuse an unchanged memoized React virtual Grid instead of retransmitting its children. Grids containing forms, `CustomDraw`, `CanvasView`, or transferable bitmaps are retransmitted to preserve their behavior.

```tsx
const grid = useMemo(
    () => (
        <Grid columns={1} width={280} height={180} cellHeight={44} virtual>
            {items.map((item) => (
                <GridItem key={item.id}>
                    <Text text={item.label} />
                </GridItem>
            ))}
        </Grid>
    ),
    [items],
);
```
{% endraw %}
