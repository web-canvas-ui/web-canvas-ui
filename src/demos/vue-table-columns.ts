import { h } from 'vue';
import { Button, Group } from '../canvas-ui/vue';
import type { TableColumn } from '../canvas-ui/vue';
import { tableColumns } from './framework-demo-data';

export const vueTableColumns: TableColumn[] = tableColumns.map((column) =>
    column.key === 'status'
        ? {
              ...column,
              renderCell: (value, row) =>
                  h(Group, { x: 8, y: 4 }, () =>
                      h(Button, {
                          width: 64,
                          height: 32,
                          text: value == null ? 'View' : String(value),
                          ariaLabel: `View user ${String(row.id)}`,
                          onClick: () => console.log('View user:', value, row),
                      }),
                  ),
          }
        : column,
);

export const vueTableWidth = vueTableColumns.reduce((width, column) => width + column.width, 56);
