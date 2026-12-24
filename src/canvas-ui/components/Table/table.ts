import type { ComponentKind, TransformProps, VNode } from '../../types';
import { createComponent } from '../shared';
import type { ScrollbarProps } from '../Scrollbar';

export interface TableColumn<TCellOutput = TableCellValue> {
    key: string;
    title: string;
    width: number;
    headerAlign?: 'left' | 'center' | 'right';
    renderCell?: (value: TableCellValue, row: TableRow, rowIndex: number) => TCellOutput;
}

export interface TableCellNode {
    type: ComponentKind;
    key?: string | null;
    props?: Record<string, unknown>;
    children?: TableCellNode[];
}

export type TableCellValue = string | number | null | undefined | TableCellNode | TableCellNode[];

export interface TableRow {
    key: string;
    [field: string]: TableCellValue;
}

export interface TableProps<TCellOutput = TableCellValue> extends TransformProps, ScrollbarProps {
    width: number;
    height: number;
    columns: TableColumn<TCellOutput>[];
    rows: TableRow[];
    selectable?: boolean;
    selectedRowKeys?: string[];
    defaultSelectedRowKeys?: string[];
    onSelectionChange?: (keys: string[]) => void;
    compact?: boolean;
    emptyText?: string;
    disabled?: boolean;
    /** Border color for all table lines (defaults to the current theme) */
    borderColor?: string;
    /** Border width for all table lines (default: 1) */
    borderWidth?: number;
    /** Show horizontal row borders (default: false) */
    showRowBorder?: boolean;
    /** Show vertical column borders (default: true) */
    showVerticalBorder?: boolean;
}

export const Table = createComponent<TableProps>('table');

const SELECTION_WIDTH = 56;

export function tableCellHeight(compact: unknown): number {
    return compact === true ? 32 : 40;
}

function node(
    type: VNode['type'],
    key: string,
    props: Record<string, unknown>,
    children: VNode[] = [],
): VNode {
    return { type, key, props, children };
}

function positive(value: unknown, name: string): asserts value is number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        throw new RangeError(`Table ${name} must be a positive finite number.`);
    }
}

function isTableCellNode(value: unknown, ancestors = new Set<object>()): value is TableCellNode {
    if (typeof value !== 'object' || value === null || Array.isArray(value) || ancestors.has(value))
        return false;
    const node = value as Record<string, unknown>;
    if (typeof node.type !== 'string') return false;
    if (node.key !== undefined && node.key !== null && typeof node.key !== 'string') return false;
    if (
        node.props !== undefined &&
        (typeof node.props !== 'object' || node.props === null || Array.isArray(node.props))
    )
        return false;
    if (node.children !== undefined && !Array.isArray(node.children)) return false;
    ancestors.add(value);
    const valid = (node.children as unknown[] | undefined)?.every((child) =>
        isTableCellNode(child, ancestors),
    );
    ancestors.delete(value);
    return valid !== false;
}

function isTableCellValue(value: unknown): value is TableCellValue {
    if (value == null || typeof value === 'string') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    return Array.isArray(value)
        ? value.every((cell) => isTableCellNode(cell))
        : isTableCellNode(value);
}

function toVNode(cell: TableCellNode, fallbackKey: string): VNode {
    return {
        type: cell.type,
        key: cell.key ?? fallbackKey,
        props: { ...(cell.props ?? {}) },
        children: (cell.children ?? []).map((child, index) =>
            toVNode(child, `${fallbackKey}:${index}`),
        ),
    };
}

function cellDescription(value: TableCellValue): string {
    if (value == null) return 'empty';
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    const nodes = Array.isArray(value) ? value : [value];
    return nodes
        .map((cell) => {
            const label =
                cell.props?.ariaLabel ?? cell.props?.text ?? cell.props?.title ?? cell.props?.name;
            return typeof label === 'string' || typeof label === 'number'
                ? String(label)
                : 'custom content';
        })
        .join(', ');
}

export function validateTableProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & TableProps {
    const cellHeight = tableCellHeight(props.compact);
    positive(props.width, 'width');
    positive(props.height, 'height');
    if (cellHeight >= props.height) {
        throw new RangeError('Table height must be greater than its header height.');
    }
    for (const name of ['selectable', 'disabled', 'compact'] as const) {
        if (props[name] !== undefined && typeof props[name] !== 'boolean') {
            throw new TypeError(`Table ${name} must be a boolean.`);
        }
    }
    if (props.emptyText !== undefined && typeof props.emptyText !== 'string') {
        throw new TypeError('Table emptyText must be a string.');
    }
    if (props.onSelectionChange !== undefined && typeof props.onSelectionChange !== 'function') {
        throw new TypeError('Table onSelectionChange must be a function.');
    }
    for (const name of ['selectedRowKeys', 'defaultSelectedRowKeys'] as const) {
        const keys = props[name];
        if (
            keys !== undefined &&
            (!Array.isArray(keys) || keys.some((key) => typeof key !== 'string'))
        ) {
            throw new TypeError(`Table ${name} must be an array of strings.`);
        }
    }
    if (!Array.isArray(props.columns) || !Array.isArray(props.rows)) {
        throw new TypeError('Table columns and rows must be arrays.');
    }
    const columnKeys = new Set<string>();
    let totalWidth = props.selectable === true ? SELECTION_WIDTH : 0;
    for (const column of props.columns) {
        if (!column || typeof column.key !== 'string' || typeof column.title !== 'string') {
            throw new TypeError('Table columns must have string key and title.');
        }
        if (columnKeys.has(column.key)) throw new TypeError('Table column keys must be unique.');
        columnKeys.add(column.key);
        positive(column.width, 'column width');
        if (
            column.headerAlign !== undefined &&
            column.headerAlign !== 'left' &&
            column.headerAlign !== 'center' &&
            column.headerAlign !== 'right'
        ) {
            throw new TypeError('Table column headerAlign must be left, center, or right.');
        }
        if (column.renderCell !== undefined && typeof column.renderCell !== 'function') {
            throw new TypeError('Table column renderCell must be a function.');
        }
        totalWidth += column.width;
    }
    if (!Number.isFinite(totalWidth) || !Number.isFinite(props.rows.length * cellHeight)) {
        throw new RangeError('Table content dimensions must be finite.');
    }
    const rowKeys = new Set<string>();
    for (const row of props.rows) {
        if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row.key !== 'string') {
            throw new TypeError('Table rows must have a string key.');
        }
        if (rowKeys.has(row.key)) throw new TypeError('Table row keys must be unique.');
        rowKeys.add(row.key);
        for (const value of Object.values(row)) {
            if (!isTableCellValue(value))
                throw new TypeError(
                    'Table row values must be strings, finite numbers, empty, or Canvas cell nodes.',
                );
        }
    }
    for (const name of ['borderWidth'] as const) {
        const value = props[name];
        if (
            value !== undefined &&
            (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        ) {
            throw new TypeError(`Table ${name} must be a non-negative finite number.`);
        }
    }
    for (const name of ['borderColor'] as const) {
        if (props[name] !== undefined && typeof props[name] !== 'string') {
            throw new TypeError(`Table ${name} must be a string.`);
        }
    }
    for (const name of ['showRowBorder', 'showVerticalBorder'] as const) {
        if (props[name] !== undefined && typeof props[name] !== 'boolean') {
            throw new TypeError(`Table ${name} must be a boolean.`);
        }
    }
}

function cellText(
    key: string,
    text: string,
    x: number,
    width: number,
    height: number,
    fontWeight?: string,
    textAlign?: CanvasTextAlign,
    bodyCell = false,
): VNode {
    const padding = Math.min(8, width / 4);
    const fontSize = Math.min(14, height / 1.2);
    return node('text', key, {
        x: x + padding,
        y: Math.max(0, (height - fontSize * 1.2) / 2),
        width: width - padding * 2,
        fontSize,
        fontWeight,
        textAlign,
        maxLines: 1,
        text,
        ...(bodyCell ? { _tableBodyCell: true } : {}),
    });
}

function borderRect(
    key: string,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string | undefined,
): VNode {
    return node('rect', key, {
        x,
        y,
        width,
        height,
        color,
        _tablePart: 'border',
    });
}

export function createTableChildren(
    props: TableProps,
    selectedKeys: readonly string[],
    onSelectionChange: (keys: string[]) => void,
    scrollTop?: number,
    getSelectedKeys: () => readonly string[] = () => selectedKeys,
): VNode[] {
    validateTableProps(props as unknown as Record<string, unknown>);
    const rowHeight = tableCellHeight(props.compact);
    const headerHeight = rowHeight;
    if (!Array.isArray(selectedKeys) || selectedKeys.some((key) => typeof key !== 'string')) {
        throw new TypeError('Table selectedKeys must be an array of strings.');
    }
    if (typeof onSelectionChange !== 'function') {
        throw new TypeError('Table onSelectionChange must be a function.');
    }

    const selected = new Set(selectedKeys);
    const allRowsSelected =
        props.rows.length > 0 && props.rows.every((row) => selected.has(row.key));
    const offset = props.selectable ? SELECTION_WIDTH : 0;
    let x = offset;

    // Border configuration with defaults
    const borderColor = props.borderColor;
    const borderWidth = props.borderWidth ?? 1;
    const showRowBorder = props.showRowBorder ?? false;
    const showVerticalBorder = props.showVerticalBorder ?? true;

    const headerChildren: VNode[] = [
        node('rect', 'background', {
            width: props.width,
            height: headerHeight,
            _tablePart: 'header',
        }),
    ];

    // Selection column header (select all checkbox)
    if (props.selectable) {
        headerChildren.push(
            node('checkbox', 'select-all', {
                x: 8,
                _choiceWidth: SELECTION_WIDTH - 8,
                _choiceHeight: headerHeight,
                optionHeight: headerHeight,
                options: [{ label: '', value: '__select_all__' }],
                ariaLabel: allRowsSelected ? 'Deselect all rows' : 'Select all rows',
                disabled: props.disabled === true || props.rows.length === 0,
                _hidePointerFocusRing: true,
                value: allRowsSelected ? ['__select_all__'] : [],
                _controlledValue: true,
                onChange: (value: string[]) => {
                    if (props.disabled || props.rows.length === 0) return;
                    const checked = value.includes('__select_all__');
                    const currentKeys = getSelectedKeys();
                    const current = new Set(currentKeys);
                    const rowKeys = new Set(props.rows.map((row) => row.key));
                    if (checked) {
                        onSelectionChange([
                            ...currentKeys,
                            ...props.rows
                                .filter((row) => !current.has(row.key))
                                .map((row) => row.key),
                        ]);
                    } else {
                        onSelectionChange(currentKeys.filter((key) => !rowKeys.has(key)));
                    }
                },
            }),
        );
        // Selection column vertical border
        if (showVerticalBorder && borderWidth > 0) {
            headerChildren.push(
                borderRect(
                    'selection-v-border',
                    SELECTION_WIDTH - borderWidth,
                    0,
                    borderWidth,
                    headerHeight,
                    borderColor,
                ),
            );
        }
    }

    for (const column of props.columns) {
        headerChildren.push(
            cellText(
                `column:${column.key}`,
                column.title,
                x,
                column.width,
                headerHeight,
                'bold',
                column.headerAlign,
            ),
        );
        // Vertical grid line after each column
        if (showVerticalBorder && borderWidth > 0) {
            headerChildren.push(
                borderRect(
                    `v-border:${column.key}`,
                    x + column.width - borderWidth,
                    0,
                    borderWidth,
                    headerHeight,
                    borderColor,
                ),
            );
        }
        x += column.width;
    }

    // Header bottom border (uses showRowBorder)
    if (showRowBorder && borderWidth > 0) {
        headerChildren.push(
            borderRect(
                'header-bottom-border',
                0,
                headerHeight - borderWidth,
                props.width,
                borderWidth,
                borderColor,
            ),
        );
    }

    const bodyHeight = props.height - headerHeight;
    const overscan = Math.max(32, showRowBorder ? borderWidth : 0);
    const firstRow =
        scrollTop === undefined ? 0 : Math.max(0, Math.floor((scrollTop - 32) / rowHeight));
    const lastRow =
        scrollTop === undefined
            ? props.rows.length
            : Math.min(
                  props.rows.length,
                  Math.ceil((scrollTop + bodyHeight + overscan) / rowHeight),
              );
    const rows = props.rows.slice(firstRow, lastRow).map((row, offsetIndex) => {
        const index = firstRow + offsetIndex;
        const children: VNode[] = [
            node('rect', 'hover-background', {
                width: props.width,
                height: rowHeight,
                color: 'transparent',
                _tablePart: 'hover',
            }),
        ];
        const y = index * rowHeight;

        if (props.selectable) {
            const description = props.columns
                .map(
                    (column) =>
                        `${column.title}: ${column.renderCell ? 'custom content' : cellDescription(row[column.key])}`,
                )
                .join(', ');
            children.push(
                node('checkbox', 'selection', {
                    x: 8,
                    _choiceWidth: SELECTION_WIDTH - 8,
                    _choiceHeight: rowHeight,
                    optionHeight: rowHeight,
                    options: [{ label: '', value: row.key }],
                    ariaLabel: `Select row ${row.key}${description ? `, ${description}` : ''}`,
                    disabled: props.disabled === true,
                    _hidePointerFocusRing: true,
                    value: selected.has(row.key) ? [row.key] : [],
                    _controlledValue: true,
                    onChange: (value: string[]) => {
                        if (props.disabled) return;
                        const checked = value.includes(row.key);
                        const currentKeys = getSelectedKeys();
                        const current = new Set(currentKeys);
                        if (checked === current.has(row.key)) return;
                        onSelectionChange(
                            checked
                                ? [...currentKeys, row.key]
                                : currentKeys.filter((key) => key !== row.key),
                        );
                    },
                }),
            );
            // Selection column vertical border
            if (showVerticalBorder && borderWidth > 0) {
                children.push(
                    borderRect(
                        `selection-v-border:${row.key}`,
                        SELECTION_WIDTH - borderWidth,
                        0,
                        borderWidth,
                        rowHeight,
                        borderColor,
                    ),
                );
            }
        }

        let cellX = offset;
        for (const column of props.columns) {
            const value = column.renderCell
                ? column.renderCell(row[column.key], row, index)
                : row[column.key];
            if (!isTableCellValue(value)) {
                throw new TypeError(
                    `Table column ${column.key} renderCell must return a cell value or Canvas node.`,
                );
            }
            if (value && typeof value === 'object') {
                const cells = Array.isArray(value) ? value : [value];
                children.push(
                    node(
                        'group',
                        `column:${column.key}`,
                        {
                            x: cellX,
                            width: column.width,
                            height: rowHeight,
                            _tableCell: true,
                        },
                        cells.map((cell, cellIndex) =>
                            toVNode(cell, `${row.key}:${column.key}:${cellIndex}`),
                        ),
                    ),
                );
            } else {
                children.push(
                    cellText(
                        `column:${column.key}`,
                        value == null ? '' : String(value),
                        cellX,
                        column.width,
                        rowHeight,
                        undefined,
                        undefined,
                        true,
                    ),
                );
            }
            // Vertical grid line after each column
            if (showVerticalBorder && borderWidth > 0) {
                children.push(
                    borderRect(
                        `v-border:${column.key}:${row.key}`,
                        cellX + column.width - borderWidth,
                        0,
                        borderWidth,
                        rowHeight,
                        borderColor,
                    ),
                );
            }
            cellX += column.width;
        }

        // Row bottom border
        if (showRowBorder && borderWidth > 0) {
            children.push(
                borderRect(
                    `row-border:${row.key}`,
                    0,
                    rowHeight - borderWidth,
                    props.width,
                    borderWidth,
                    borderColor,
                ),
            );
        }

        return node('group', row.key, { y }, children);
    });

    const bodyChildren =
        props.rows.length > 0
            ? rows
            : [
                  cellText(
                      'empty',
                      props.emptyText ?? 'No data',
                      0,
                      props.width,
                      rowHeight,
                      undefined,
                      'center',
                  ),
              ];

    return [
        node(
            'scrollView',
            'header',
            {
                width: props.width,
                height: headerHeight,
                contentHeight: headerHeight,
            },
            headerChildren,
        ),
        node(
            'scrollView',
            'body',
            {
                y: headerHeight,
                width: props.width,
                height: bodyHeight,
                contentHeight: props.rows.length > 0 ? props.rows.length * rowHeight : rowHeight,
                ...(scrollTop === undefined ? {} : { _tableVirtual: true }),
                showScrollbar: props.showScrollbar,
                scrollbarWidth: props.scrollbarWidth,
                scrollbarThumbMinHeight: props.scrollbarThumbMinHeight,
                scrollbarTrackColor: props.scrollbarTrackColor,
                scrollbarThumbColor: props.scrollbarThumbColor,
                scrollbarRadius: props.scrollbarRadius,
                scrollbarThumbInset: props.scrollbarThumbInset,
            },
            bodyChildren,
        ),
    ];
}

export function materializeTableRenderers(nodes: VNode[]): VNode[] {
    let changed = false;
    const materialized = nodes.map((vnode) => {
        const children = materializeTableRenderers(vnode.children);
        if (vnode.type !== 'table') {
            if (children === vnode.children) return vnode;
            changed = true;
            return { ...vnode, children };
        }
        const props = vnode.props;
        validateTableProps(props);
        const columns = props.columns;
        if (!columns.some((column) => column.renderCell)) {
            if (children === vnode.children) return vnode;
            changed = true;
            return { ...vnode, children };
        }
        const rows = props.rows.map((row, rowIndex) => {
            let renderedRow: TableRow | undefined;
            for (const column of columns) {
                if (!column.renderCell) continue;
                const value = column.renderCell(row[column.key], row, rowIndex);
                if (!isTableCellValue(value)) {
                    throw new TypeError(
                        `Table column ${column.key} renderCell must return a cell value or Canvas node.`,
                    );
                }
                (renderedRow ??= { ...row })[column.key] = value;
            }
            return renderedRow ?? row;
        });
        const serializableColumns = columns.map(({ renderCell: _renderCell, ...column }) => column);
        changed = true;
        return {
            ...vnode,
            props: { ...props, columns: serializableColumns, rows },
            children,
        };
    });
    return changed ? materialized : nodes;
}
