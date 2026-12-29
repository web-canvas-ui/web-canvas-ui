---
layout: default
title: 'Grid'
---

{% raw %}
# `<Grid>`

Places children in order into fixed-size cells, wrapping to the next row once a row fills the specified column count. `Grid` does not draw a background; it is a layout container and can use transform props like `Group`.

Set `scrollTop` to a non-negative finite offset in logical pixels to jump on mount or when the value changes. It is clamped to the scrollable range; users can scroll freely afterwards, and the same value does not repeat the jump.

Set `scrollDuration` to a positive number of milliseconds to animate the change; the default `0` jumps immediately. Manual scrolling is temporarily blocked during the animation. A new `scrollTop` animates from the current position; changing the duration alone does not restart it.

When Canvas `touchEnabled` is enabled, touching the scrollbar thumb enlarges it until release or cancellation without changing the scroll range.

React Native supports scrolling, virtualization, spans and Grid transforms using separate native canvas layers. Fixed-height content and popups are clipped to the scroll viewport. These layers are not included in the parent Canvas export, and their stacking may differ from Canvas content; transformed grids without a fixed height are subject to the device WebGPU texture size limit.

| Prop                                          | Type                          | Required | Default | Description                                                                                                                                                                                                             |
| --------------------------------------------- | ----------------------------- | -------: | ------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`                                     | `number`                      |      Yes |       — | Columns per row; must be a positive integer.                                                                                                                                                                            |
| `width`                                       | `number`                      |       No |       — | Total Grid width. Required when `cellWidth` is not passed; distributed evenly across columns after subtracting inter-column gaps. Can be omitted when `cellWidth` is set — width is then derived from the column count. |
| `height`                                      | `number`                      |       No |       — | Fixed visible height. Overflow is clipped and a scrollbar appears; wheel scrolling works inside the Grid.                                                                                                               |
| `cellWidth`                                   | `number`                      |       No |       — | Fixed logical cell width; takes precedence over `width` auto-distribution. Must be positive.                                                                                                                            |
| `cellHeight`                                  | `number`                      |       No |    `50` | Logical cell height; must be positive.                                                                                                                                                                                  |
| `gap`                                         | `number`                      |       No |     `0` | Equal row and column spacing; must not be negative.                                                                                                                                                                     |
| `virtual`                                     | `boolean`                     |       No | `false` | Mount only items near the viewport; requires `height`.                                                                                                                                                                  |
| `onScroll`                                    | `(scrollTop: number) => void` |       No |       — | Scroll position change callback, in logical pixels.                                                                                                                                                                     |
| `scrollTop`                                   | `number`                      |       No |       — | Requested offset in logical pixels; non-negative and finite.                                                                                                                                                            |
| `scrollDuration`                              | `number`                      |       No |     `0` | Animation duration in milliseconds; non-negative and finite.                                                                                                                                                            |
| `showScrollbar`                               | `boolean`                     |       No |  `true` | Whether to show and drag the vertical scrollbar.                                                                                                                                                                        |
| `scrollbarWidth`                              | `number`                      |       No |     `6` | Scrollbar track width in logical pixels.                                                                                                                                                                                |
| `scrollbarThumbMinHeight`                     | `number`                      |       No |    `18` | Minimum scrollbar thumb height.                                                                                                                                                                                         |
| `scrollbarTrackColor` / `scrollbarThumbColor` | `string \| CanvasPaint`       |       No |   theme | Scrollbar track and thumb colors or gradients.                                                                                                                                                                          |
| `scrollbarRadius`                             | `number`                      |       No |     `3` | Scrollbar track and thumb corner radius.                                                                                                                                                                                |
| `scrollbarThumbInset`                         | `number`                      |       No |     `1` | Horizontal thumb inset.                                                                                                                                                                                                 |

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

Vue and uni-app templates also accept `:cell-height="50"`.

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

Where possible, unchanged static virtual grids reuse their drawing when other components repaint. Scrolling, content changes, and theme changes invalidate it. Grids containing videos, images, `CustomDraw`, or `CanvasView` are drawn normally to keep dynamic content current.

### Optimizing large lists

In every framework, use stable item keys, retain the list reference when data is unchanged, and create a new array when it changes. Keep frequently changing state outside the Canvas containing the list where practical; consider pagination or incremental loading for very large datasets. Virtualization does not prevent the framework from creating all supplied children.

Adapters try to reuse unchanged virtual grids. To preserve correct updates, grids with object-valued props or changed callback references may not be reused; content, dimensions, and item order changes trigger recalculation.

**React / React Native**: `useMemo` is not required. For large lists, memoizing the whole Grid can still avoid recreating its children on unrelated parent updates. Include the data, callbacks, and all other values affecting the list in the dependencies:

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

// Render {grid} inside <Canvas>.
```

The React Worker also reuses an unchanged virtual Grid where it can, avoiding retransmission of its children. Grids containing forms, `CustomDraw`, `CanvasView`, or transferable bitmaps are still retransmitted.

**Vue / uni-app**: Put the Canvas and list in a separate component to avoid unrelated updates, keep `items` stable when unchanged, and use stable keys:

```vue
<Canvas :width="320" :height="200">
    <Grid v-bind="{ columns: 1, width: 280, height: 180, cellHeight: 44, virtual: true }">
        <GridItem v-for="item in items" :key="item.id">
            <Text :text="item.label" />
        </GridItem>
    </Grid>
</Canvas>
```

Import components from the appropriate Vue or uni-app entry; do not mix adapters.

`v-memo` is optional. In Vue, it can reduce child creation on unrelated updates by caching the Grid:

```vue
<Canvas :width="320" :height="200">
    <Grid v-memo="[items]" v-bind="{ columns: 1, width: 280, height: 180, cellHeight: 44, virtual: true }">
        <GridItem v-for="item in items" :key="item.id">
            <Text :text="item.label" />
        </GridItem>
    </Grid>
</Canvas>
```

Include every value affecting Grid content, props, and callbacks in the dependency array. Replace the `items` array when data changes: mutating it in place preserves its reference and can leave stale output. For uni-app x, check support on the target platform and rendering mode; for example, [Web Vapor mode does not support `v-memo`](https://doc.dcloud.net.cn/uni-app-x/web/).

**Svelte**: Use a keyed `each` and `key` to preserve item identity, and avoid rebuilding list data for unrelated state:

```svelte
<Canvas width={320} height={200}>
    <Grid columns={1} width={280} height={180} cellHeight={44} virtual={true}>
        {#each items as item (item.id)}
            <GridItem key={item.id}><Text text={item.label} /></GridItem>
        {/each}
    </Grid>
</Canvas>
```

**Angular**: Use `track` and `key` to preserve item identity, and avoid generating the list repeatedly in template expressions:

```html
<canvas-ui [width]="320" [height]="200">
    <canvas-grid [columns]="1" [width]="280" [height]="180" [cellHeight]="44" [virtual]="true">
        @for (item of items; track item.id) {
        <canvas-grid-item [key]="item.id">
            <canvas-text [text]="item.label"></canvas-text>
        </canvas-grid-item>
        }
    </canvas-grid>
</canvas-ui>
```
{% endraw %}
