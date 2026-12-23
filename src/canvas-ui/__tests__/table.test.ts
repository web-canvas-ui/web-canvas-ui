import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createTableChildren,
    materializeTableRenderers,
    Table,
    validateTableProps,
} from '../components/Table/table';
import type { TableCellNode, TableProps } from '../components/Table';
import { kindSymbol } from '../components/shared';
import { canvasFont, setWorkerThemeColors } from '../components/draw-utils';
import { drawRect } from '../components/Rect/rect';
import { drawText, measureTextBox } from '../components/Text';
import { nativePalette } from '../react-native/theme';
import type { VNode } from '../types';

const props: TableProps = {
    width: 180,
    height: 100,
    columns: [
        { key: 'name', title: 'Name', width: 90 },
        { key: 'count', title: 'Count', width: 100 },
    ],
    rows: [
        { key: 'a', name: 'Alpha', count: 0 },
        { key: 'b', name: null, count: 42 },
        { key: 'c', name: 'Gamma', count: undefined },
    ],
};

afterEach(() => setWorkerThemeColors({}));

describe('Table', () => {
    it('materializes custom cell renderers before worker serialization', () => {
        const action: TableCellNode = {
            type: 'button',
            props: { text: 'Open', onClick: vi.fn() },
        };
        const renderCell = vi.fn(() => action);
        const input: VNode = {
            type: 'table',
            key: 'table',
            props: {
                ...props,
                columns: [{ key: 'action', title: 'Action', width: 100, renderCell }],
                rows: [{ key: 'a', name: 'Ada' }],
            },
            children: [],
        };

        const output = materializeTableRenderers([input])[0];

        expect(renderCell).toHaveBeenCalledWith(undefined, { key: 'a', name: 'Ada' }, 0);
        expect((output.props.columns as TableProps['columns'])[0].renderCell).toBeUndefined();
        expect((output.props.rows as TableProps['rows'])[0].action).toEqual(action);
    });

    it('renders framework-neutral Canvas nodes as custom cell content', () => {
        const onClick = vi.fn();
        const action: TableCellNode = {
            type: 'button',
            key: 'edit',
            props: { x: 8, y: 4, width: 64, height: 32, text: 'Edit', onClick },
        };
        const [header, body] = createTableChildren(
            {
                ...props,
                width: 100,
                columns: [
                    {
                        key: 'action',
                        title: 'Action',
                        width: 100,
                        renderCell: (_value, row, rowIndex) => {
                            expect(row.key).toBe('user-1');
                            expect(rowIndex).toBe(0);
                            return action;
                        },
                    },
                ],
                rows: [{ key: 'user-1' }],
            },
            [],
            vi.fn(),
        );
        const cell = body.children[0].children.find((child) => child.key === 'column:action');
        const button = cell?.children[0];

        expect(header.children[1].props.text).toBe('Action');
        expect(cell).toMatchObject({
            type: 'group',
            props: { x: 0, width: 100, height: 40, _tableCell: true },
        });
        expect(button).toMatchObject({
            type: 'button',
            key: 'edit',
            props: { text: 'Edit', onClick },
        });
        (button?.props.onClick as () => void)();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('uses fixed normal and compact heights', () => {
        const [normalHeader, normalBody] = createTableChildren(props, [], vi.fn());
        const [header, body] = createTableChildren(
            { ...props, compact: true, selectable: true },
            [],
            vi.fn(),
        );
        expect(normalHeader.props.height).toBe(40);
        expect(normalBody.props.contentHeight).toBe(120);
        expect(header.props.height).toBe(32);
        expect(body.props.y).toBe(32);
        expect(body.props.contentHeight).toBe(96);
        expect(body.children[1].props.y).toBe(32);
        expect(
            body.children[0].children.find((child) => child.key === 'selection')?.props,
        ).toMatchObject({ optionHeight: 32 });

        expect(() => validateTableProps({ ...props, compact: true, height: 36 })).not.toThrow();
    });

    it('ignores removed header and row height props at runtime', () => {
        const legacyProps = {
            ...props,
            compact: true,
            headerHeight: 48,
            rowHeight: 52,
        };
        expect(() => validateTableProps(legacyProps)).not.toThrow();

        const [header, body] = createTableChildren(legacyProps, [], vi.fn());
        expect(header.props.height).toBe(32);
        expect(body.props).toMatchObject({ y: 32, contentHeight: 96 });
        expect(body.children.map((row) => row.props.y)).toEqual([0, 32, 64]);
    });

    it('updates header, text and borders with the theme while retaining custom borders', () => {
        const [header, body] = createTableChildren(props, [], vi.fn());
        const background = header.children[0];
        const border = header.children.find((child) => child.key === 'v-border:name');
        const title = header.children.find((child) => child.key === 'column:name');
        const cell = body.children[0].children.find((child) => child.key === 'column:name');
        const hover = body.children[0].children.find((child) => child.key === 'hover-background');
        if (!border || !title || !cell || !hover) throw new Error('Missing table cells');
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 10 })),
        } as unknown as CanvasRenderingContext2D;
        const light = nativePalette({ mode: 'light' });
        const dark = nativePalette({ mode: 'dark' });
        expect(light['--canvas-ui-table-header-background']).not.toBe(
            dark['--canvas-ui-table-header-background'],
        );
        expect(light['--canvas-ui-table-border']).not.toBe(dark['--canvas-ui-table-border']);
        expect(light['--canvas-ui-table-row-hover-background']).not.toBe(
            nativePalette({ mode: 'light', color: 'green' })[
                '--canvas-ui-table-row-hover-background'
            ],
        );
        expect(dark['--canvas-ui-table-row-hover-background']).not.toBe(
            nativePalette({ mode: 'dark', color: 'green' })[
                '--canvas-ui-table-row-hover-background'
            ],
        );
        const headerLevel = (color: string) => Number.parseInt(color.slice(1, 3), 16);
        expect(
            0xfa - headerLevel(light['--canvas-ui-table-header-background']),
        ).toBeGreaterThanOrEqual(20);
        expect(
            headerLevel(dark['--canvas-ui-table-header-background']) - 0x24,
        ).toBeGreaterThanOrEqual(20);

        for (const palette of [light, dark]) {
            setWorkerThemeColors(palette);
            vi.mocked(context.fill).mockClear();
            drawRect(context, hover.props);
            expect(context.fill).not.toHaveBeenCalled();
            drawRect(context, background.props);
            expect(context.fillStyle).toBe(palette['--canvas-ui-table-header-background']);
            drawRect(context, border.props);
            expect(context.fillStyle).toBe(palette['--canvas-ui-table-border']);
            drawRect(context, { ...hover.props, color: undefined });
            expect(context.fillStyle).toBe(palette['--canvas-ui-table-row-hover-background']);
            drawText(context, title.props);
            expect(context.fillStyle).toBe(palette['--canvas-ui-text-color']);
            drawText(context, cell.props);
            expect(context.fillStyle).toBe(palette['--canvas-ui-text-color']);
            drawRect(context, { ...border.props, color: '#123456' });
            expect(context.fillStyle).toBe('#123456');
            drawRect(context, {});
            expect(context.fillStyle).toBe('transparent');
        }
    });

    it('produces a clipped fixed header and a separate vertically scrollable body', () => {
        expect(Table[kindSymbol]).toBe('table');
        const [header, body] = createTableChildren(
            { ...props, showRowBorder: false, showVerticalBorder: false },
            [],
            vi.fn(),
        );
        expect(header).toMatchObject({
            type: 'scrollView',
            key: 'header',
            props: { width: 180, height: 40, contentHeight: 40 },
        });
        expect(body).toMatchObject({
            type: 'scrollView',
            key: 'body',
            props: { y: 40, width: 180, height: 60, contentHeight: 120 },
        });
        expect(header.children.map((child) => child.type)).toEqual(['rect', 'text', 'text']);
        expect(header.children.slice(1).map((child) => child.props.text)).toEqual([
            'Name',
            'Count',
        ]);
        expect(body.children.map((row) => [row.key, row.props.y])).toEqual([
            ['a', 0],
            ['b', 40],
            ['c', 80],
        ]);
        const values = (row: VNode) =>
            row.children.filter((cell) => cell.type === 'text').map((cell) => cell.props.text);
        expect(values(body.children[0])).toEqual(['Alpha', '0']);
        expect(values(body.children[1])).toEqual(['', '42']);
        expect(values(body.children[2])).toEqual(['Gamma', '']);
        const [, reordered] = createTableChildren(
            { ...props, rows: [...props.rows].reverse() },
            [],
            vi.fn(),
        );
        expect(reordered.children.map((row) => row.key)).toEqual(['c', 'b', 'a']);
    });

    it('draws headers in bold while leaving body text normal', () => {
        const [header, body] = createTableChildren(props, [], vi.fn());
        const title = header.children.find((child) => child.type === 'text');
        const cell = body.children[0].children.find((child) => child.type === 'text');
        if (!title || !cell) throw new Error('Missing table text');
        const context = {
            canvas: {},
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 10 })),
        } as unknown as CanvasRenderingContext2D;
        expect(title.props.fontWeight).toBe('bold');
        if (title.props.fontWeight !== 'bold') throw new Error('Header is not bold');
        drawText(context, { ...title.props, fontWeight: title.props.fontWeight });
        expect(context.font).toBe(canvasFont(14, undefined, 'bold'));
        expect(cell.props.fontWeight).toBeUndefined();
        drawText(context, cell.props);
        expect(context.font).toBe(canvasFont(14));
        expect(measureTextBox({ text: 'AA', fontSize: 8, fontWeight: 'bold' }).width).toBeCloseTo(
            measureTextBox({ text: 'AA', fontSize: 8 }).width,
        );
    });

    it.each([false, true])('visually centers body text in compact=%s rows', (compact) => {
        const [header, body] = createTableChildren({ ...props, compact }, [], vi.fn());
        const title = header.children.find((child) => child.key === 'column:name');
        const cell = body.children[0].children.find((child) => child.key === 'column:name');
        if (!title || !cell) throw new Error('Missing table text');
        const context = {
            canvas: {},
            fillText: vi.fn(),
            measureText: vi.fn(() => ({
                width: 30,
                actualBoundingBoxAscent: -3,
                actualBoundingBoxDescent: 11,
            })),
        } as unknown as CanvasRenderingContext2D;

        drawText(context, cell.props);
        const textY = vi.mocked(context.fillText).mock.lastCall?.[2];
        if (typeof textY !== 'number' || typeof cell.props.y !== 'number') {
            throw new Error('Missing cell text position');
        }
        expect(cell.props.y + textY + (3 + 11) / 2).toBeCloseTo(compact ? 16 : 20);
        drawText(context, title.props);
        expect(context.fillText).toHaveBeenLastCalledWith('Name', 0, 0);

        context.measureText = vi.fn(() => ({ width: 30 }) as TextMetrics);
        drawText(context, cell.props);
        expect(context.fillText).toHaveBeenLastCalledWith('Alpha', 0, 0);
    });

    it('aligns each header independently without changing body cells', () => {
        const [header, body] = createTableChildren(
            {
                ...props,
                selectable: true,
                columns: [
                    { key: 'name', title: 'Name', width: 90 },
                    { key: 'count', title: 'Count', width: 100, headerAlign: 'center' },
                    { key: 'other', title: 'Other', width: 80, headerAlign: 'right' },
                    { key: 'last', title: 'Last', width: 60, headerAlign: 'left' },
                ],
            },
            [],
            vi.fn(),
        );
        const context = {
            canvas: {},
            fillText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const expected = [
            ['name', undefined, 0],
            ['count', 'center', 42],
            ['other', 'right', 64],
            ['last', 'left', 0],
        ] as const;
        for (const [key, align, anchor] of expected) {
            const title = header.children.find((child) => child.key === `column:${key}`);
            const cell = body.children[0].children.find((child) => child.key === `column:${key}`);
            if (!title || !cell) throw new Error('Missing table text');
            expect(title.props.textAlign).toBe(align);
            expect(cell.props.textAlign).toBeUndefined();
            drawText(context, title.props);
            expect(context.fillText).toHaveBeenLastCalledWith(title.props.text, anchor, 0);
        }
        expect(header.children.find((child) => child.key === 'column:count')?.props.x).toBe(154);
    });

    it('preserves off-page selection and never mutates the selected array', () => {
        const selected = Object.freeze(['off-page', 'a']);
        const change = vi.fn();
        const [, body] = createTableChildren({ ...props, selectable: true }, selected, change);
        const first = body.children[0].children.find((child) => child.key === 'selection');
        const second = body.children[1].children.find((child) => child.key === 'selection');
        if (!first || !second) throw new Error('Missing selection controls');
        expect(first).toMatchObject({
            type: 'checkbox',
            props: {
                options: [{ label: '', value: 'a' }],
                ariaLabel: 'Select row a, Name: Alpha, Count: 0',
                value: ['a'],
                disabled: false,
                _hidePointerFocusRing: true,
                _controlledValue: true,
            },
        });
        expect(second.props.ariaLabel).toBe('Select row b, Name: empty, Count: 42');
        expect(second.props.value).toEqual([]);
        (first.props.onChange as (value: string[]) => void)([]);
        (second.props.onChange as (value: string[]) => void)(['b']);
        expect(change.mock.calls).toEqual([[['off-page']], [['off-page', 'a', 'b']]]);
        (second.props.onChange as (value: string[]) => void)([]);
        expect(change).toHaveBeenCalledTimes(2);
        expect(selected).toEqual(['off-page', 'a']);
    });

    it('selects and deselects only the supplied rows, preserving other keys', () => {
        const change = vi.fn();
        const selected = Object.freeze(['off-page', 'a']);
        const [header] = createTableChildren({ ...props, selectable: true }, selected, change);
        const selectAll = header.children.find((child) => child.key === 'select-all');
        if (!selectAll) throw new Error('Missing select-all checkbox');
        expect(selectAll.props._hidePointerFocusRing).toBe(true);
        (selectAll.props.onChange as (value: string[]) => void)(['__select_all__']);
        expect(change).toHaveBeenLastCalledWith(['off-page', 'a', 'b', 'c']);
        const [selectedHeader] = createTableChildren(
            { ...props, selectable: true },
            ['off-page', 'a', 'b', 'c'],
            change,
        );
        const deselectAll = selectedHeader.children.find((child) => child.key === 'select-all');
        if (!deselectAll) throw new Error('Missing select-all checkbox');
        (deselectAll.props.onChange as (value: string[]) => void)([]);
        expect(change).toHaveBeenLastCalledWith(['off-page']);
        expect(selected).toEqual(['off-page', 'a']);

        const [emptyHeader] = createTableChildren(
            { ...props, rows: [], selectable: true },
            ['off-page'],
            change,
        );
        const empty = emptyHeader.children.find((child) => child.key === 'select-all');
        if (!empty) throw new Error('Missing select-all checkbox');
        expect(empty.props.disabled).toBe(true);
        (empty.props.onChange as (value: string[]) => void)(['__select_all__']);
        expect(change).toHaveBeenCalledTimes(2);
    });

    it('draws borders as filled rectangles of the requested width and hides zero-width borders', () => {
        const [header, body] = createTableChildren(
            { ...props, borderWidth: 3, borderColor: '#123456', showRowBorder: true },
            [],
            vi.fn(),
        );
        expect(header.children.find((child) => child.key === 'v-border:name')).toMatchObject({
            props: { x: 87, width: 3, height: 40, color: '#123456' },
        });
        expect(header.children.find((child) => child.key === 'header-bottom-border')).toMatchObject(
            {
                props: { y: 37, height: 3, color: '#123456' },
            },
        );
        expect(
            body.children[0].children.find((child) => child.key === 'row-border:a'),
        ).toMatchObject({
            props: { y: 37, height: 3, color: '#123456' },
        });
        const border = header.children.find((child) => child.key === 'v-border:name');
        expect(border?.props.stroke).toBeUndefined();
        const [zeroHeader, zeroBody] = createTableChildren(
            { ...props, borderWidth: 0, selectable: true, showRowBorder: true },
            [],
            vi.fn(),
        );
        expect(zeroHeader.children.some((child) => child.key?.includes('border'))).toBe(false);
        expect(zeroBody.children[0].children.some((child) => child.key?.includes('border'))).toBe(
            false,
        );
    });

    it('disables selection and does not invoke its callback', () => {
        const change = vi.fn();
        const [, body] = createTableChildren(
            { ...props, selectable: true, disabled: true },
            [],
            change,
        );
        const checkbox = body.children[0].children.find((child) => child.key === 'selection');
        if (!checkbox) throw new Error('Missing selection control');
        expect(checkbox.props.disabled).toBe(true);
        (checkbox.props.onChange as (value: string[]) => void)(['a']);
        expect(change).not.toHaveBeenCalled();
    });

    it('renders the empty state inside the clipped body', () => {
        const [, body] = createTableChildren(
            { ...props, rows: [], emptyText: 'Nothing' },
            [],
            vi.fn(),
        );
        expect(body.props.contentHeight).toBe(40);
        expect(body.children).toHaveLength(1);
        expect(body.children[0]).toMatchObject({ type: 'text', props: { text: 'Nothing' } });
        const [, defaultBody] = createTableChildren({ ...props, rows: [] }, [], vi.fn());
        expect(defaultBody.children[0].props.text).toBe('No data');
    });

    it('validates geometry, duplicate keys and primitive data before building', () => {
        const invalid: Array<[Record<string, unknown>, string]> = [
            [{ ...props, width: 0 }, 'width'],
            [{ ...props, height: Infinity }, 'height'],
            [{ ...props, height: 40 }, 'height'],
            [{ ...props, compact: true, height: 32 }, 'height'],
            [{ ...props, columns: [{ key: 'x', title: 'X', width: -1 }] }, 'column width'],
            [
                { ...props, columns: [{ key: 'x', title: 'X', width: 10, headerAlign: 'start' }] },
                'headerAlign',
            ],
            [{ ...props, columns: [props.columns[0], props.columns[0]] }, 'column keys'],
            [{ ...props, rows: [props.rows[0], props.rows[0]] }, 'row keys'],
            [{ ...props, rows: [{ key: 'x', bad: {} }] }, 'row values'],
            [{ ...props, rows: [{ key: 'x', bad: Infinity }] }, 'row values'],
            [{ ...props, rows: [{ key: 1 }] }, 'string key'],
            [{ ...props, selectedRowKeys: [1] }, 'selectedRowKeys'],
            [{ ...props, defaultSelectedRowKeys: null }, 'defaultSelectedRowKeys'],
            [{ ...props, selectable: 'yes' }, 'selectable'],
            [{ ...props, compact: 'yes' }, 'compact'],
            [{ ...props, borderWidth: NaN }, 'borderWidth'],
            [{ ...props, borderWidth: Infinity }, 'borderWidth'],
            [{ ...props, borderWidth: -1 }, 'borderWidth'],
        ];
        for (const [input, message] of invalid) {
            expect(() => validateTableProps(input)).toThrow(message);
        }
        expect(() => validateTableProps({ ...props })).not.toThrow();
    });
});
