import { h } from 'vue';
import { Button, Group } from '../canvas-ui/vue';
import type { TableColumn } from '../canvas-ui/vue';
import { tableColumns } from './framework-demo-data';

export const vueTableColumns: TableColumn[] = [
    ...tableColumns,
    {
        key: 'action',
        title: 'Action',
        width: 90,
        renderCell: (_value, row) =>
            h(Group, { x: 8, y: 4 }, () =>
                h(Button, {
                    width: 64,
                    height: 32,
                    text: 'View',
                    ariaLabel: `View user ${String(row.id)}`,
                    onClick: () => console.log('View user:', row.id),
                }),
            ),
    },
];

export const vueTableWidth = vueTableColumns.reduce((width, column) => width + column.width, 56);
