import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { materializeTableRenderers } from '../components/Table/table';
import { Button, Group, Table, compileChildren } from '../react/components';

describe('React table cell components', () => {
    it('compiles nested JSX cell renderers into Canvas nodes', () => {
        const onClick = vi.fn();
        const row = { key: 'user-1', name: 'Ada' };
        const [table] = compileChildren(
            React.createElement(Table, {
                width: 120,
                height: 100,
                columns: [
                    {
                        key: 'action',
                        title: 'Action',
                        width: 120,
                        renderCell: (_value, cellRow) =>
                            React.createElement(
                                Group,
                                { x: 8, y: 4 },
                                React.createElement(Button, {
                                    width: 64,
                                    height: 32,
                                    text: `View ${cellRow.key}`,
                                    onClick,
                                }),
                            ),
                    },
                ],
                rows: [row],
            }),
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
