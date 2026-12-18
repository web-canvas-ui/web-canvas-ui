---
layout: default
title: 'Table'
---

{% raw %}
# `<Table>`

`Table` displays string and numeric cells, with an optional checkbox for each row. Header titles are bold and stay fixed while the body scrolls vertically. Columns extending beyond the table width are clipped; horizontal scrolling is not supported.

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

| Prop                     | Type                                                                        | Description                                                                                                                            |
| ------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `width`, `height`        | `number`                                                                    | Required positive, finite dimensions.                                                                                                  |
| `columns`                | `{ key: string; title: string; width: number }[]`                           | Required; unique keys and positive finite widths.                                                                                      |
| `rows`                   | `{ key: string; [field: string]: string \| number \| null \| undefined }[]` | Required; row keys must be unique and stable. Numeric cells must be finite.                                                            |
| `selectable`             | `boolean`                                                                   | Show row checkboxes; default `false`.                                                                                                  |
| `selectedRowKeys`        | `string[]`                                                                  | Controlled selection. Keys not present in the current rows are retained.                                                               |
| `defaultSelectedRowKeys` | `string[]`                                                                  | Initial uncontrolled selection.                                                                                                        |
| `onSelectionChange`      | `(keys: string[]) => void`                                                  | Receives a new selection array.                                                                                                        |
| `compact`                | `boolean`                                                                   | Compact mode; default `false`. Header and row heights are 40 normally or 32 in compact mode. The table must be taller than its header. |
| `emptyText`              | `string`                                                                    | Empty body message; default `No data`.                                                                                                 |
| `disabled`               | `boolean`                                                                   | Disable row selection.                                                                                                                 |
| `borderColor`            | `string`                                                                    | Border color; defaults to the current theme.                                                                                           |
| `borderWidth`            | `number`                                                                    | Non-negative finite border width; default 1. Zero hides borders.                                                                       |
| `showRowBorder`          | `boolean`                                                                   | Show horizontal row and header borders; default `false`.                                                                               |
| `showVerticalBorder`     | `boolean`                                                                   | Show vertical column borders; default `true`.                                                                                          |

Each column can set `headerAlign: 'left' | 'center' | 'right'` to align its header text. The default is `left`; body cells are unaffected.

`headerHeight` and `rowHeight` have been removed; use `compact` to select the table density.

The header checkbox selects or deselects all rows supplied to the table, including rows outside the scroll viewport. It preserves keys from other pages or filtered-out rows and is disabled when there are no rows.

Common positioning and transform props are also supported. Use the wheel or the body scrollbar to scroll. The table retains all supplied data but mounts only rows near the viewport; offscreen row nodes are removed as you scroll. Selection, including select-all, still applies to all supplied rows. [`Pagination`](pagination.html) does not slice data automatically.

The table is Canvas-drawn, not a semantic HTML table. Selectable rows expose checkboxes with row descriptions to assistive technology; non-selectable cell text is not currently exposed as table semantics.

Vue uses `<Table :columns="columns" :rows="rows" :width="380" :height="180" :selected-row-keys="selected" @selection-change="handler" />`. Angular imports `Table` and uses `<canvas-table [columns]="columns" [rows]="rows" [width]="380" [height]="180" (selectionChange)="handler($event)" />`. Svelte exports `Table` from its framework entry.
{% endraw %}
