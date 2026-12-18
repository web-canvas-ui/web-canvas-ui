---
layout: default
title: 'Table'
---

{% raw %}
# `<Table>`

`Table` 显示字符串和数字单元格，可选择显示行复选框。表头文字固定加粗，表头固定，表体支持纵向滚动；超出宽度的列会被裁剪，不支持横向滚动。

表头、文字和默认边框跟随当前主题；复选框使用公共控件配色，表体保持透明。

Web 端鼠标悬停数据行时会显示主题高亮。Canvas 开启 `staticCache` 后，在满足局部绘制条件时只重绘受影响的行。

```tsx
import { useState } from 'react';
import { Canvas, Pagination, Table } from '@web-canvas-ui/react';
import type { TableColumn } from '@web-canvas-ui/react';

const columns: TableColumn[] = [
    { key: 'name', title: '姓名', width: 180 },
    { key: 'score', title: '分数', width: 100, headerAlign: 'right' },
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

| 属性                     | 类型                                                                        | 说明                                                                                   |
| ------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `width`、`height`        | `number`                                                                    | 必填，正的有限尺寸。                                                                   |
| `columns`                | `{ key: string; title: string; width: number }[]`                           | 必填；列 key 唯一，宽度为正的有限数。                                                  |
| `rows`                   | `{ key: string; [field: string]: string \| number \| null \| undefined }[]` | 必填；行 key 唯一且稳定，数字必须有限。                                                |
| `selectable`             | `boolean`                                                                   | 显示多选框，默认为 `false`。                                                           |
| `selectedRowKeys`        | `string[]`                                                                  | 受控选中值；保留当前数据中不存在的 key。                                               |
| `defaultSelectedRowKeys` | `string[]`                                                                  | 非受控选中值的初始值。                                                                 |
| `onSelectionChange`      | `(keys: string[]) => void`                                                  | 返回新的选中 key 数组。                                                                |
| `compact`                | `boolean`                                                                   | 紧凑模式，默认 `false`；表头和行高默认为 40，开启后均为 32。表格高度必须大于表头高度。 |
| `emptyText`              | `string`                                                                    | 空数据提示，默认 `No data`。                                                           |
| `disabled`               | `boolean`                                                                   | 禁用行选择。                                                                           |
| `borderColor`            | `string`                                                                    | 边框颜色，默认跟随当前主题。                                                           |
| `borderWidth`            | `number`                                                                    | 非负有限边框宽度，默认 1；为 0 时不显示边框。                                          |
| `showRowBorder`          | `boolean`                                                                   | 显示表头及行的横向边框，默认 `false`。                                                 |
| `showVerticalBorder`     | `boolean`                                                                   | 显示列的纵向边框，默认 `true`。                                                        |

每个列配置可设置 `headerAlign: 'left' | 'center' | 'right'`，仅控制表头文字对齐；默认为 `left`，不影响表体单元格。

`headerHeight` 和 `rowHeight` 已移除；请改用 `compact` 选择表格密度。

表头复选框选择或取消选择传入表格的全部行，包括滚动视口外的行；其他页或被筛选掉的 key 会保留。没有数据时，该复选框禁用。

同时支持通用定位和变换属性。使用滚轮或表体滚动条滚动。表格保留全部传入数据，但只挂载视口附近的行；滚出视口的行节点会被移除。选择和全选仍作用于所有传入的行。[`Pagination`](pagination.html) 不会自动切分数据。

表格由 Canvas 绘制，并非语义化 HTML 表格。可选择的行通过复选框向辅助技术提供行描述；不可选择的单元格文本目前没有表格语义。

Vue 使用 `<Table :columns="columns" :rows="rows" :width="380" :height="180" :selected-row-keys="selected" @selection-change="handler" />`。Angular 导入 `Table`，使用 `<canvas-table [columns]="columns" [rows]="rows" [width]="380" [height]="180" (selectionChange)="handler($event)" />`。Svelte 从对应框架入口导出 `Table`。
{% endraw %}
