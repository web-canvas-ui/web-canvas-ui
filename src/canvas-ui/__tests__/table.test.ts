import { describe, expect, it, vi } from 'vitest';
import { createTableChildren, Table, validateTableProps } from '../components/Table';
import type { TableProps } from '../components/Table';
import { kindSymbol } from '../components/shared';
import { drawText, measureTextBox } from '../components/Text';

const props: TableProps = {
    width: 180,
    height: 100,
    headerHeight: 30,
    rowHeight: 25,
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

describe('Table', () => {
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
            props: { width: 180, height: 30, contentHeight: 30 },
        });
        expect(body).toMatchObject({
            type: 'scrollView',
            key: 'body',
            props: { y: 30, width: 180, height: 70, contentHeight: 75 },
        });
        expect(header.children.map((child) => child.type)).toEqual(['rect', 'text', 'text']);
        expect(header.children.slice(1).map((child) => child.props.text)).toEqual([
            'Name',
            'Count',
        ]);
        expect(body.children.map((row) => [row.key, row.props.y])).toEqual([
            ['a', 0],
            ['b', 25],
            ['c', 50],
        ]);
        expect(body.children[0].children.map((cell) => cell.props.text)).toEqual(['Alpha', '0']);
        expect(body.children[1].children.map((cell) => cell.props.text)).toEqual(['', '42']);
        expect(body.children[2].children.map((cell) => cell.props.text)).toEqual(['Gamma', '']);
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
        } as unknown as CanvasRenderingContext2D;
        expect(title.props.fontWeight).toBe('bold');
        if (title.props.fontWeight !== 'bold') throw new Error('Header is not bold');
        drawText(context, { ...title.props, fontWeight: title.props.fontWeight });
        expect(context.font).toBe('bold 14px sans-serif');
        expect(cell.props.fontWeight).toBeUndefined();
        drawText(context, cell.props);
        expect(context.font).toBe('14px sans-serif');
        expect(measureTextBox({ text: 'AA', fontSize: 8, fontWeight: 'bold' }).width).toBeCloseTo(
            measureTextBox({ text: 'AA', fontSize: 8 }).width,
        );
    });

    it('preserves off-page selection and never mutates the selected array', () => {
        const selected = Object.freeze(['off-page', 'a']);
        const change = vi.fn();
        const [, body] = createTableChildren({ ...props, selectable: true }, selected, change);
        const first = body.children[0].children[0];
        const second = body.children[1].children[0];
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
            props: { x: 87, width: 3, height: 30, color: '#123456' },
        });
        expect(header.children.find((child) => child.key === 'header-bottom-border')).toMatchObject(
            {
                props: { y: 27, height: 3, color: '#123456' },
            },
        );
        expect(
            body.children[0].children.find((child) => child.key === 'row-border:a'),
        ).toMatchObject({
            props: { y: 22, height: 3, color: '#123456' },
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
        const checkbox = body.children[0].children[0];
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
        expect(body.props.contentHeight).toBe(25);
        expect(body.children).toHaveLength(1);
        expect(body.children[0]).toMatchObject({ type: 'text', props: { text: 'Nothing' } });
        const [, defaultBody] = createTableChildren({ ...props, rows: [] }, [], vi.fn());
        expect(defaultBody.children[0].props.text).toBe('No data');
    });

    it('validates geometry, duplicate keys and primitive data before building', () => {
        const invalid: Array<[Record<string, unknown>, string]> = [
            [{ ...props, width: 0 }, 'width'],
            [{ ...props, height: Infinity }, 'height'],
            [{ ...props, headerHeight: 100 }, 'headerHeight'],
            [{ ...props, rowHeight: NaN }, 'rowHeight'],
            [{ ...props, selectable: true, rowHeight: 15 }, 'rowHeight'],
            [{ ...props, columns: [{ key: 'x', title: 'X', width: -1 }] }, 'column width'],
            [{ ...props, columns: [props.columns[0], props.columns[0]] }, 'column keys'],
            [{ ...props, rows: [props.rows[0], props.rows[0]] }, 'row keys'],
            [{ ...props, rows: [{ key: 'x', bad: {} }] }, 'row values'],
            [{ ...props, rows: [{ key: 'x', bad: Infinity }] }, 'row values'],
            [{ ...props, rows: [{ key: 1 }] }, 'string key'],
            [{ ...props, selectedRowKeys: [1] }, 'selectedRowKeys'],
            [{ ...props, defaultSelectedRowKeys: null }, 'defaultSelectedRowKeys'],
            [{ ...props, selectable: 'yes' }, 'selectable'],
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
