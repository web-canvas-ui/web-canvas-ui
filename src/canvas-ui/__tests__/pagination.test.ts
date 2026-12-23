import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createPaginationChildren,
    pageCount,
    Pagination,
    validatePaginationProps,
    type PaginationProps,
} from '../components/Pagination';
import { kindSymbol } from '../components/shared';
import { drawButton } from '../components/Button';
import { drawDropdown, drawDropdownOptions } from '../components/Dropdown';
import { setWorkerThemeColors } from '../components/draw-utils';
import type { VNode } from '../types';

afterEach(() => setWorkerThemeColors({}));

function create(props: PaginationProps, current = 1, size = 10) {
    const onPage = vi.fn();
    const onSize = vi.fn();
    return {
        nodes: createPaginationChildren(props, current, size, onPage, onSize),
        onPage,
        onSize,
    };
}

function node(nodes: VNode[], key: string): VNode {
    const result = nodes.find((item) => item.key === key);
    if (!result) throw new Error(`Missing ${key}`);
    return result;
}

function activate(item: VNode, value?: string): void {
    const callback = value === undefined ? item.props.onClick : item.props.onChange;
    if (typeof callback !== 'function') throw new Error('Missing callback');
    callback(value);
}

describe('Pagination', () => {
    it('distinguishes the current page from neutral navigation using theme colors', () => {
        const { nodes } = create({ total: 100 }, 3);
        const selected = node(nodes, 'page-3');
        const next = node(nodes, 'page-4');
        expect(selected.props).toMatchObject({
            disabled: true,
            _paginationButton: true,
            _paginationSelected: true,
            _paginationCurrent: true,
        });
        expect(next.props).toMatchObject({
            disabled: false,
            _paginationButton: true,
            _paginationSelected: false,
        });
        expect(node(nodes, 'previous').props.fontSize).toBeGreaterThan(Number(next.props.fontSize));
        expect(node(nodes, 'next').props.fontSize).toBeGreaterThan(Number(next.props.fontSize));
        const colors: Array<string | CanvasGradient | CanvasPattern> = [];
        const context = {
            canvas: {},
            fillStyle: '',
            strokeStyle: '',
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => colors.push(context.fillStyle)),
            stroke: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 8 })),
        } as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({
            '--canvas-ui-button-background': '#389e0d',
            '--canvas-ui-button-color': '#ffffff',
            '--canvas-ui-dropdown-background': '#252525',
            '--canvas-ui-dropdown-border': '#555555',
            '--canvas-ui-text-color': '#eeeeee',
        });
        drawButton(context, { _paginationButton: true, _paginationSelected: true, text: '3' });
        expect(context.fillStyle).toBe('#ffffff');
        drawButton(context, { _paginationButton: true, _paginationSelected: false, text: '4' });
        expect(context.fillStyle).toBe('#eeeeee');
        expect(context.strokeStyle).toBe('#555555');
        expect(colors).toEqual(['#389e0d', '#252525']);
        expect(node(create({ total: 100, disabled: true }, 3).nodes, 'page-3').props).toMatchObject(
            { _paginationCurrent: false },
        );
    });

    it('exposes its component marker and computes page counts', () => {
        expect(Pagination[kindSymbol]).toBe('pagination');
        expect(pageCount(0, 10)).toBe(1);
        expect(pageCount(21, 10)).toBe(3);
    });

    it('centers page number and navigation glyphs like ordinary buttons', () => {
        const { nodes } = create({ total: 100 }, 3);
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({
                width: 8,
                actualBoundingBoxAscent: 6,
                actualBoundingBoxDescent: 2,
            })),
        } as unknown as CanvasRenderingContext2D;

        drawButton(context, node(nodes, 'page-3').props);
        expect(context.fillText).toHaveBeenLastCalledWith('3', 21, 20);
        drawButton(context, node(nodes, 'page-4').props);
        expect(context.fillText).toHaveBeenLastCalledWith('4', 21, 20);
        drawButton(context, node(nodes, 'next').props);
        expect(context.fillText).toHaveBeenLastCalledWith('›', 18, 20);
        drawButton(context, node(nodes, 'previous').props);
        expect(context.fillText).toHaveBeenLastCalledWith('‹', 18, 20);
        drawButton(context, { text: '4', width: 36, height: 36 });
        expect(context.fillText).toHaveBeenLastCalledWith('4', 18, 20);

        context.measureText = vi.fn(() => ({ width: 8 }) as TextMetrics);
        drawButton(context, node(nodes, 'page-3').props);
        expect(context.fillText).toHaveBeenLastCalledWith('3', 21, 18);
    });

    it('centers page size and ordinary dropdown labels and options', () => {
        const { nodes } = create({ total: 100 }, 3);
        const props = node(nodes, 'page-size').props;
        if (!Array.isArray(props.options)) throw new Error('Missing page size options');
        const dropdownProps = { ...props, options: props.options };
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            strokeRect: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({
                width: 40,
                actualBoundingBoxAscent: 6,
                actualBoundingBoxDescent: 2,
            })),
        } as unknown as CanvasRenderingContext2D;

        drawDropdown(context, dropdownProps);
        expect(context.fillText).toHaveBeenLastCalledWith('10 / page', 8, 20);
        drawDropdownOptions(context, dropdownProps);
        expect(context.fillText).toHaveBeenCalledWith('10 / page', 8, 56);
        drawDropdown(context, { options: ['First'], value: 'First', clearable: true });
        expect(context.fillText).toHaveBeenCalledWith('First', 8, 20);
        expect(context.fillText).toHaveBeenLastCalledWith('×', 162, 20);
        drawDropdownOptions(context, { options: [], searchable: true });
        expect(context.fillText).toHaveBeenLastCalledWith('No results', 8, 92);
    });

    it('clamps pages to the last page and disables navigation at bounds and when empty', () => {
        const last = create({ total: 25 }, 9);
        expect(node(last.nodes, 'page-3').props.ariaLabel).toBe('Current page, page 3');
        expect(node(last.nodes, 'next').props.disabled).toBe(true);
        activate(node(last.nodes, 'previous'));
        activate(node(last.nodes, 'next'));
        expect(last.onPage.mock.calls).toEqual([[2]]);

        const empty = create({ total: 0 }, 1);
        for (const key of ['previous', 'page-1', 'next']) {
            expect(node(empty.nodes, key).props.disabled).toBe(true);
            activate(node(empty.nodes, key));
        }
        expect(empty.onPage).not.toHaveBeenCalled();
        expect(node(empty.nodes, 'page-size').props.disabled).toBe(false);
    });

    it('shows a bounded window with ellipses and fills single-page gaps', () => {
        const middle = create({ total: Number.MAX_SAFE_INTEGER }, 500);
        expect(middle.nodes.filter((item) => item.type === 'text')).toHaveLength(2);
        expect(middle.nodes.filter((item) => item.key?.startsWith('page-'))).toHaveLength(6);
        expect(node(middle.nodes, 'page-500').props.text).toBe('500');
        const nearStart = create({ total: 100 }, 4);
        expect(node(nearStart.nodes, 'page-2')).toBeDefined();
        expect(nearStart.nodes.filter((item) => item.type === 'text')).toHaveLength(1);
        expect(new Set(middle.nodes.map((item) => item.key)).size).toBe(middle.nodes.length);
    });

    it('routes page and size changes to parent callbacks only', () => {
        const onChange = vi.fn();
        const onPageSizeChange = vi.fn();
        const { nodes, onPage, onSize } = create(
            { total: 100, pageSizeOptions: [50, 10, 10], onChange, onPageSizeChange },
            3,
            20,
        );
        const dropdown = node(nodes, 'page-size');
        expect(dropdown.props).toMatchObject({
            ariaLabel: 'Items per page',
            value: '20',
            options: [
                { label: '10 / page', value: '10' },
                { label: '20 / page', value: '20' },
                { label: '50 / page', value: '50' },
            ],
        });
        activate(node(nodes, 'previous'));
        activate(node(nodes, 'page-4'));
        activate(node(nodes, 'next'));
        activate(node(nodes, 'page-3'));
        activate(dropdown, '50');
        activate(dropdown, '20');
        activate(dropdown, '050');
        activate(dropdown, '100');
        expect(onPage.mock.calls).toEqual([[2], [4], [4]]);
        expect(onSize.mock.calls).toEqual([[50]]);
        expect(onChange).not.toHaveBeenCalled();
        expect(onPageSizeChange).not.toHaveBeenCalled();
    });

    it('disables every interactive child and guards its callbacks', () => {
        const { nodes, onPage, onSize } = create({ total: 100, disabled: true }, 3);
        for (const item of nodes.filter((entry) => entry.type !== 'text')) {
            expect(item.props.disabled).toBe(true);
            activate(item, item.type === 'dropdown' ? '50' : undefined);
        }
        expect(onPage).not.toHaveBeenCalled();
        expect(onSize).not.toHaveBeenCalled();
    });

    it('rejects invalid numbers and size options', () => {
        for (const total of [-1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
            expect(() => create({ total })).toThrow(RangeError);
        }
        for (const size of [0, -1, 1.5, Infinity, NaN]) {
            expect(() => create({ total: 1 }, 1, size)).toThrow(RangeError);
            expect(() => create({ total: 1, pageSizeOptions: [size] })).toThrow(RangeError);
        }
        for (const current of [0, -1, 1.5, NaN]) {
            expect(() => create({ total: 1 }, current)).toThrow(RangeError);
        }
        expect(() => create({ total: 1, defaultCurrent: 0 })).toThrow(RangeError);
        expect(() => create({ total: 1, defaultPageSize: 0 })).toThrow(RangeError);
        expect(() => create({ total: 1, pageSizeOptions: [] })).not.toThrow();
    });

    it('validates untyped props before engine state is resolved', () => {
        expect(() =>
            validatePaginationProps({
                total: 0,
                current: 1,
                pageSize: 10,
                pageSizeOptions: [],
                disabled: false,
                onChange: () => {},
                onPageSizeChange: () => {},
            }),
        ).not.toThrow();
        for (const props of [
            {},
            { total: '10' },
            { total: 1, current: '1' },
            { total: 1, pageSizeOptions: '10' },
            { total: 1, pageSizeOptions: ['10'] },
            { total: 1, disabled: 1 },
            { total: 1, onChange: true },
            { total: 1, onPageSizeChange: null },
        ]) {
            expect(() => validatePaginationProps(props)).toThrow();
        }
    });
});
