---
layout: default
title: 'Table'
---

{% raw %}
# `<Table>`

`Table` displays string and numeric cells, with an optional checkbox for each row. A column can define `renderCell(value, row, rowIndex)` to render custom content. React can return a JSX tree, Vue can return a VNode from `h()`, and other adapters can return framework-neutral Canvas node descriptors. Child coordinates are relative to the cell. Header titles are bold and stay fixed while the body scrolls vertically. Columns extending beyond the table width are clipped; horizontal scrolling is not supported.

Set `scrollTop` to a non-negative finite body offset in logical pixels to jump on mount or when the value changes. It is clamped to the scrollable range; users can scroll freely afterwards, and the same value does not repeat the jump.

Set `scrollDuration` to a positive number of milliseconds to animate the change; the default `0` jumps immediately. Manual scrolling is temporarily blocked during the animation. A new `scrollTop` animates from the current position; changing the duration alone does not restart it.

When Canvas `touchEnabled` is enabled, touching the scrollbar thumb enlarges it until release or cancellation without changing the scroll range.

On React Native, overflowing table bodies and bodies with `scrollTop` use a native scrolling viewport with a separate WebGPU canvas; the header stays fixed. Body content and popups are clipped to the viewport, are not included in the parent Canvas export, and may stack differently from Canvas content.

The header, text, and default borders follow the active theme. Checkboxes use the shared control
colors, and the body is transparent.

On web, hovering a data row highlights it in the active theme color. With Canvas `staticCache`
enabled, hover changes repaint only the affected rows when partial rendering is safe.

```tsx
import { useState } from 'react';
import { Canvas, Pagination, Table } from '@web-canvas-ui/react';
import type { TableColumn } from '@web-canvas-ui/react';

const columns: TableColumn[] = [
    { key: 'name', title: 'Name', width: 180 },
    { key: 'score', title: 'Score', width: 100, headerAlign: 'right' },
];
const rows = [
    { key: 'ada', name: 'Ada', score: 95 },
    { key: 'lin', name: 'Lin', score: 88 },
];

function Example() {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [selected, setSelected] = useState<string[]>([]);
    return (
        <Canvas width={500} height={300}>
            <Table
                width={380}
                height={180}
                columns={columns}
                rows={rows.slice((page - 1) * pageSize, page * pageSize)}
                selectable
                selectedRowKeys={selected}
                onSelectionChange={setSelected}
            />
            <Pagination
                y={200}
                total={rows.length}
                current={page}
                pageSize={pageSize}
                onChange={(nextPage, nextSize) => {
                    setPage(nextPage);
                    setPageSize(nextSize);
                }}
            />
        </Canvas>
    );
}
```

| Prop                                          | Type                                                 | Description                                                                                                                                                                                     |
| --------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `width`, `height`                             | `number`                                             | Required positive, finite dimensions.                                                                                                                                                           |
| `columns`                                     | `TableColumn[]`                                      | Required; unique keys and positive finite widths. Optional `renderCell(value, row, rowIndex)` returns text or custom Canvas components.                                                         |
| `rows`                                        | `{ key: string; [field: string]: TableCellValue }[]` | Required; row keys must be unique and stable. Numeric cells must be finite.                                                                                                                     |
| `selectable`                                  | `boolean`                                            | Show row checkboxes; default `false`. The fixed 56-unit selection column counts toward table width; checkbox graphics are 16 × 16 canvas units. These sizes are not configurable through props. |
| `selectedRowKeys`                             | `string[]`                                           | Controlled selection. Keys not present in the current rows are retained.                                                                                                                        |
| `defaultSelectedRowKeys`                      | `string[]`                                           | Initial uncontrolled selection.                                                                                                                                                                 |
| `onSelectionChange`                           | `(keys: string[]) => void`                           | Receives a new selection array.                                                                                                                                                                 |
| `compact`                                     | `boolean`                                            | Compact mode; default `false`. Header and row heights are 40 normally or 32 in compact mode. The table must be taller than its header.                                                          |
| `emptyText`                                   | `string`                                             | Empty body message; default `No data`.                                                                                                                                                          |
| `disabled`                                    | `boolean`                                            | Disable row selection.                                                                                                                                                                          |
| `borderColor`                                 | `string`                                             | Border color; defaults to the current theme.                                                                                                                                                    |
| `borderWidth`                                 | `number`                                             | Non-negative finite border width; default 1. Zero hides borders.                                                                                                                                |
| `showRowBorder`                               | `boolean`                                            | Show horizontal row and header borders; default `false`.                                                                                                                                        |
| `showVerticalBorder`                          | `boolean`                                            | Show vertical column borders; default `true`.                                                                                                                                                   |
| `showScrollbar`                               | `boolean`                                            | Show and allow dragging the body scrollbar; default `true`.                                                                                                                                     |
| `scrollTop`                                   | `number`                                             | Requested body offset in logical pixels; non-negative and finite.                                                                                                                               |
| `scrollDuration`                              | `number`                                             | Animation duration in milliseconds; non-negative and finite, default `0`.                                                                                                                       |
| `scrollbarWidth`                              | `number`                                             | Scrollbar track width in logical pixels; default `6`.                                                                                                                                           |
| `scrollbarThumbMinHeight`                     | `number`                                             | Minimum scrollbar thumb height; default `18`.                                                                                                                                                   |
| `scrollbarTrackColor` / `scrollbarThumbColor` | `string \| CanvasPaint`                              | Scrollbar track and thumb colors or gradients; default to the theme.                                                                                                                            |
| `scrollbarRadius`                             | `number`                                             | Scrollbar track and thumb corner radius; default `3`.                                                                                                                                           |
| `scrollbarThumbInset`                         | `number`                                             | Horizontal thumb inset; default `1`.                                                                                                                                                            |

Each column can set `headerAlign: 'left' | 'center' | 'right'` to align its header text. The default is `left`; body cells are unaffected.

`TableColumn.renderCell` receives the cell value, row, and row index. In React, it can return nested Canvas components directly:

```tsx
renderCell: (_value, row) => (
    <Group x={8} y={4}>
        <Button text={`View ${row.key}`} width={64} height={32} onClick={() => console.log(row)} />
    </Group>
);
```

Vue column callbacks can return nested component VNodes with Vue's `h()` function, without a JSX transform. Pass a slot function as the third argument to `h(Group, ...)` to nest child components:

```ts
import { h } from 'vue';
import { Button, Group } from '@web-canvas-ui/vue';
import type { TableColumn } from '@web-canvas-ui/vue';

const columns: TableColumn[] = [
    {
        key: 'action',
        title: 'Action',
        width: 120,
        renderCell: (_value, row) =>
            h(Group, { x: 8, y: 4 }, () =>
                h(Button, {
                    width: 64,
                    height: 32,
                    text: `View ${row.key}`,
                    onClick: () => console.log(row),
                }),
            ),
    },
];
```

JSX is optional. To use it in a `.tsx` file, install `@vitejs/plugin-vue-jsx` and add `vueJsx()` to your Vite plugins.

In adapters that use Canvas node descriptors, each node can have `type`, `key`, `props`, and `children` fields. Nest child nodes in the `children` array, which is a sibling of `props` (not part of it):

```ts
renderCell: (_value, row) => ({
    type: 'group',
    key: 'actions',
    props: { x: 8, y: 4 },
    children: [
        {
            type: 'button',
            key: 'edit',
            props: {
                width: 64,
                height: 32,
                text: `Edit ${row.key}`,
                onClick: () => console.log(row),
            },
        },
    ],
});
```

`children` can contain multiple nested nodes. Child coordinates are relative to the parent; the top-level node's coordinates are relative to the cell. Columns without a renderer continue to display the row field as text.

`headerHeight` and `rowHeight` have been removed from the API. If passed dynamically, they are ignored; use `compact` to select the table density.

The header checkbox selects or deselects all rows supplied to the table, including rows outside the scroll viewport. It preserves keys from other pages or filtered-out rows and is disabled when there are no rows.

Common positioning and transform props are also supported. Use the wheel or the body scrollbar to scroll. The table retains all supplied data but mounts only rows near the viewport; offscreen row nodes are removed as you scroll. Selection, including select-all, still applies to all supplied rows. [`Pagination`](pagination.html) does not slice data automatically.

The table is Canvas-drawn, not a semantic HTML table. Selectable rows expose checkboxes with row descriptions to assistive technology; non-selectable cell text is not currently exposed as table semantics.

Vue uses `<Table :columns="columns" :rows="rows" :width="380" :height="180" :selected-row-keys="selected" @selection-change="handler" />`. Angular imports `Table` and uses `<canvas-table [columns]="columns" [rows]="rows" [width]="380" [height]="180" (selectionChange)="handler($event)" />`. Svelte exports `Table` from its framework entry.
{% endraw %}
