---
layout: default
title: 'Table'
---

{% raw %}
# `<Table>`

`Table` 显示字符串和数字单元格，可选择显示行复选框。表头文字固定加粗，表头固定，表体支持纵向滚动；超出宽度的列会被裁剪，不支持横向滚动。

`scrollTop` 可设置表体的非负有限逻辑像素偏移，首次挂载或属性值变化时跳转，并自动限制在可滚动范围内。跳转后仍可手动滚动，重复传入相同的值不会再次跳转。

设置正数 `scrollDuration` 可按指定毫秒数平滑滚动，默认 `0` 为瞬移。动画期间暂不响应手动滚动；若 `scrollTop` 再次变化，将从当前位置滚向新目标，单独修改时长不会重新触发。

Canvas 开启 `touchEnabled` 后，触摸按住滚动条滑块时滑块会放大，松开或取消后恢复；滚动范围不变。

React Native 中，表体内容溢出或设置了 `scrollTop` 时使用原生滚动视口和独立 WebGPU 画布，表头保持固定。表体内容和弹层会被视口裁剪，不包含在父 Canvas 导出中，层级也可能与 Canvas 内容不同。

列配置可通过 `renderCell(value, row, rowIndex)` 渲染自定义内容。React 中可以直接返回 JSX 组件树；Vue 中可通过内置的 `h()` 返回 VNode；其他适配器可返回跨框架共用的 Canvas 节点描述。节点坐标相对于该单元格；请为按钮等内容设置合适的 `x`、`y`、`width` 和 `height`。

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

| 属性                                          | 类型                                                 | 说明                                                                                                                      |
| --------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `width`、`height`                             | `number`                                             | 必填，正的有限尺寸。                                                                                                      |
| `columns`                                     | `TableColumn[]`                                      | 必填；列 key 唯一，宽度为正的有限数；可选 `renderCell(value, row, rowIndex)` 返回文本或自定义 Canvas 组件。               |
| `rows`                                        | `{ key: string; [field: string]: TableCellValue }[]` | 必填；行 key 唯一且稳定，数字必须有限；普通单元格值可为空。                                                               |
| `selectable`                                  | `boolean`                                            | 显示多选框，默认为 `false`。选择列固定宽 56 画布单位，计入表格宽度；复选框图形为 16 × 16 画布单位，尺寸不可通过属性调整。 |
| `selectedRowKeys`                             | `string[]`                                           | 受控选中值；保留当前数据中不存在的 key。                                                                                  |
| `defaultSelectedRowKeys`                      | `string[]`                                           | 非受控选中值的初始值。                                                                                                    |
| `onSelectionChange`                           | `(keys: string[]) => void`                           | 返回新的选中 key 数组。                                                                                                   |
| `compact`                                     | `boolean`                                            | 紧凑模式，默认 `false`；表头和行高默认为 40，开启后均为 32。表格高度必须大于表头高度。                                    |
| `emptyText`                                   | `string`                                             | 空数据提示，默认 `No data`。                                                                                              |
| `disabled`                                    | `boolean`                                            | 禁用行选择。                                                                                                              |
| `borderColor`                                 | `string`                                             | 边框颜色，默认跟随当前主题。                                                                                              |
| `borderWidth`                                 | `number`                                             | 非负有限边框宽度，默认 1；为 0 时不显示边框。                                                                             |
| `showRowBorder`                               | `boolean`                                            | 显示表头及行的横向边框，默认 `false`。                                                                                    |
| `showVerticalBorder`                          | `boolean`                                            | 显示列的纵向边框，默认 `true`。                                                                                           |
| `showScrollbar`                               | `boolean`                                            | 是否显示并允许拖动表体滚动条，默认 `true`。                                                                               |
| `scrollTop`                                   | `number`                                             | 表体目标逻辑像素偏移，必须是非负有限数。                                                                                  |
| `scrollDuration`                              | `number`                                             | 动画时长，单位毫秒，非负有限数，默认 `0`。                                                                                |
| `scrollbarWidth`                              | `number`                                             | 滚动条轨道宽度，单位逻辑像素，默认 `6`。                                                                                  |
| `scrollbarThumbMinHeight`                     | `number`                                             | 滚动条滑块最小高度，默认 `18`。                                                                                           |
| `scrollbarTrackColor` / `scrollbarThumbColor` | `string \| CanvasPaint`                              | 滚动条轨道和滑块颜色或渐变，默认跟随主题。                                                                                |
| `scrollbarRadius`                             | `number`                                             | 滚动条轨道和滑块圆角，默认 `3`。                                                                                          |
| `scrollbarThumbInset`                         | `number`                                             | 滑块水平内缩，默认 `1`。                                                                                                  |

`TableColumn.renderCell` 接收单元格值、行数据和行索引。React 中可以直接返回嵌套组件：

```tsx
renderCell: (_value, row) => (
    <Group x={8} y={4}>
        <Button text={`查看 ${row.key}`} width={64} height={32} onClick={() => console.log(row)} />
    </Group>
);
```

Vue 的列回调可以通过 `h()` 返回嵌套组件 VNode，无需 JSX 转换。将插槽函数作为 `h(Group, ...)` 的第三个参数，即可嵌套子组件：

```ts
import { h } from 'vue';
import { Button, Group } from '@web-canvas-ui/vue';
import type { TableColumn } from '@web-canvas-ui/vue';

const columns: TableColumn[] = [
    {
        key: 'action',
        title: '操作',
        width: 120,
        renderCell: (_value, row) =>
            h(Group, { x: 8, y: 4 }, () =>
                h(Button, {
                    width: 64,
                    height: 32,
                    text: `查看 ${row.key}`,
                    onClick: () => console.log(row),
                }),
            ),
    },
];
```

JSX 是可选的；若要在 `.tsx` 文件中使用，需安装 `@vitejs/plugin-vue-jsx` 并在 Vite 插件中配置 `vueJsx()`。

使用 Canvas 节点描述的适配器中，每个节点可包含 `type`、`key`、`props` 和 `children` 字段。嵌套子节点放在 `children` 数组中；它与 `props` 是同级字段，而不是写在 `props` 里面：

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
                text: `编辑 ${row.key}`,
                onClick: () => console.log(row),
            },
        },
    ],
});
```

`children` 可以包含多个嵌套节点。子节点坐标相对于父节点，最外层节点坐标相对于单元格；未定义回调的列仍显示对应行字段的文本。

每个列配置可设置 `headerAlign: 'left' | 'center' | 'right'`，仅控制表头文字对齐；默认为 `left`，不影响表体单元格。

`headerHeight` 和 `rowHeight` 已从 API 移除；如果运行时动态传入会被忽略，请改用 `compact` 选择表格密度。

表头复选框选择或取消选择传入表格的全部行，包括滚动视口外的行；其他页或被筛选掉的 key 会保留。没有数据时，该复选框禁用。

同时支持通用定位和变换属性。使用滚轮或表体滚动条滚动。表格保留全部传入数据，但只挂载视口附近的行；滚出视口的行节点会被移除。选择和全选仍作用于所有传入的行。[`Pagination`](pagination.html) 不会自动切分数据。

表格由 Canvas 绘制，并非语义化 HTML 表格。可选择的行通过复选框向辅助技术提供行描述；不可选择的单元格文本目前没有表格语义。

Vue 使用 `<Table :columns="columns" :rows="rows" :width="380" :height="180" :selected-row-keys="selected" @selection-change="handler" />`。Angular 导入 `Table`，使用 `<canvas-table [columns]="columns" [rows]="rows" [width]="380" [height]="180" (selectionChange)="handler($event)" />`。Svelte 从对应框架入口导出 `Table`。
{% endraw %}
