import { h } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { materializeTableRenderers } from '../components/Table/table';
import { Button, Group, Table } from '../vue/components';
import { compileVueChildren } from '../vue/compile';
import type { TableColumn } from '../vue/table-types';
import { vueTableColumns } from '../../demos/vue-table-columns';

describe('Vue table cell components', () => {
    it('preserves ordinary column references across recompiles and accepts new columns', () => {
        const columns: TableColumn[] = [{ key: 'name', title: 'Name', width: 120 }];
        const updatedColumns: TableColumn[] = [{ key: 'name', title: 'Name', width: 160 }];
        const compile = (value: TableColumn[]) =>
            compileVueChildren(h(Table, { width: 200, height: 100, columns: value, rows: [] }))[0];

        expect(compile(columns).props.columns).toBe(columns);
        expect(compile(columns).props.columns).toBe(columns);
        expect(compile(updatedColumns).props.columns).toBe(updatedColumns);
    });

    it('compiles the Vue demo h() cell renderers into Canvas nodes', () => {
        const row = {
            key: 'user-1',
            id: 1,
            name: 'Ada',
            email: 'ada@example.com',
            role: 'Admin',
            status: 'Active',
        };
        const [table] = compileVueChildren(
            h(Table, { width: 900, height: 100, columns: vueTableColumns, rows: [row] }),
        );

        const [materializedTable] = materializeTableRenderers([table]);
        const rows = materializedTable.props.rows as Record<string, unknown>[];
        const [group] = rows[0].status as {
            type: string;
            props: Record<string, unknown>;
            children: { type: string; props: Record<string, unknown> }[];
        }[];

        expect(group).toMatchObject({
            type: 'group',
            props: { x: 8, y: 4 },
            children: [
                {
                    type: 'button',
                    props: { width: 64, height: 32, text: 'Active' },
                },
            ],
        });
    });

    it('compiles nested Vue component renderers into Canvas nodes', () => {
        const onClick = vi.fn();
        const row = { key: 'user-1', name: 'Ada' };
        const columns: TableColumn[] = [
            {
                key: 'action',
                title: 'Action',
                width: 120,
                renderCell: (_value, cellRow) =>
                    h(Group, { x: 8, y: 4 }, () =>
                        h(Button, {
                            width: 64,
                            height: 32,
                            text: `View ${cellRow.key}`,
                            onClick,
                        }),
                    ),
            },
        ];
        const [table] = compileVueChildren(
            h(Table, { width: 120, height: 100, columns, rows: [row] }),
        );

        const [materializedTable] = materializeTableRenderers([table]);
        const rows = materializedTable.props.rows as Record<string, unknown>[];
        const [group] = rows[0].action as {
            type: string;
            props: Record<string, unknown>;
            children: { type: string; props: Record<string, unknown> }[];
        }[];

        expect(materializedTable.props.columns).toMatchObject([
            { key: 'action', title: 'Action', width: 120 },
        ]);
        expect(group).toMatchObject({
            type: 'group',
            props: { x: 8, y: 4 },
            children: [
                {
                    type: 'button',
                    props: { width: 64, height: 32, text: 'View user-1', onClick },
                },
            ],
        });
    });
});
