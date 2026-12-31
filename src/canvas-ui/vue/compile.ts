import { computed, type ComputedRef, type VNode as VueVNode } from 'vue';
import type { TableCellValue, TableRow } from '../components/Table/table';
import type { ComponentKind, VNode } from '../types';
import type { TableColumn } from './table-types';
import { vueKindSymbol } from './components';

const compiledGrids = new WeakMap<VueVNode, ComputedRef<VNode[]>>();
const compiledTableColumns = new WeakMap<
    TableColumn[],
    Map<string, { snapshot: TableColumn[]; columns: TableColumn[] }>
>();
let nextGridCacheToken = 1;

function sameTableColumns(left: TableColumn[], right: TableColumn[]): boolean {
    return (
        left.length === right.length &&
        left.every((column, index) => {
            const other = right[index];
            if (column === other) return true;
            if (!column || !other || typeof column !== 'object' || typeof other !== 'object')
                return false;
            const keys = Object.keys(column) as Array<keyof TableColumn>;
            return (
                keys.length === Object.keys(other).length &&
                keys.every((key) => Object.hasOwn(other, key) && column[key] === other[key])
            );
        })
    );
}

function isVueVNode(value: unknown): value is VueVNode {
    if (!value || typeof value !== 'object') return false;
    const vnode = value as Record<string, unknown>;
    if (vnode.__v_isVNode === true) return true;
    return (
        Object.hasOwn(vnode, 'type') &&
        (Object.hasOwn(vnode, 'props') ||
            Object.hasOwn(vnode, 'key') ||
            Object.hasOwn(vnode, 'children'))
    );
}

function isCanvasComponentVNode(value: unknown): value is VueVNode {
    if (!isVueVNode(value)) return false;
    if (isFragmentVNode(value)) return true;
    const type = value.type;
    return (
        typeof type === 'object' &&
        type !== null &&
        (type as { [vueKindSymbol]?: ComponentKind })[vueKindSymbol] !== undefined
    );
}

function vnodeTypeName(value: unknown): string {
    return typeof value === 'symbol' ? String(value).toLowerCase() : '';
}

function isCommentVNode(node: VueVNode): boolean {
    if (node.type === null) return true;
    const name = vnodeTypeName(node.type);
    return name.includes('comment') || name.includes('cmt');
}

function isFragmentVNode(node: VueVNode): boolean {
    const name = vnodeTypeName(node.type);
    return name.includes('fragment') || name.includes('fgt');
}

function isTextVNode(node: VueVNode): boolean {
    const name = vnodeTypeName(node.type);
    return name.includes('text') || name.includes('txt');
}

function childrenOf(node: VueVNode): unknown[] {
    if (Array.isArray(node.children)) return node.children;
    if (typeof node.children === 'string' || typeof node.children === 'number') {
        return [node.children];
    }
    if (node.children && typeof node.children === 'object' && 'default' in node.children) {
        const defaultSlot = node.children.default;
        if (typeof defaultSlot === 'function') {
            const result: unknown = defaultSlot();
            return Array.isArray(result) ? result : [result];
        }
    }
    return [];
}

function validateLeafChildren(kind: ComponentKind, children: unknown[]): void {
    for (const child of children) {
        if (child === null || child === undefined || typeof child === 'boolean') continue;
        if (Array.isArray(child)) {
            validateLeafChildren(kind, child);
            continue;
        }
        if (isVueVNode(child) && isCommentVNode(child)) continue;
        if (isVueVNode(child) && isFragmentVNode(child)) {
            validateLeafChildren(kind, childrenOf(child));
            continue;
        }
        const text =
            typeof child === 'string' || typeof child === 'number'
                ? String(child)
                : isVueVNode(child) && isTextVNode(child)
                  ? String(child.children ?? '')
                  : null;
        if (text !== null && (isButtonKind(kind) || text.trim() === '')) continue;
        throw new Error(
            isButtonKind(kind)
                ? `<${kind === 'button' ? 'Button' : 'GlassButton'}> accepts only text children; components and elements are not supported.`
                : `<${kind}> does not accept children.${kind === 'text' ? ' Use the text prop instead.' : ''}`,
        );
    }
}

function textContent(children: unknown[]): string {
    return children
        .map((child) => {
            if (typeof child === 'string' || typeof child === 'number') return String(child);
            if (Array.isArray(child)) return textContent(child);
            if (!isVueVNode(child)) return '';
            if (isTextVNode(child)) return String(child.children ?? '');
            if (isFragmentVNode(child)) return textContent(childrenOf(child));
            return '';
        })
        .join('');
}

function compileChild(child: unknown, path: string): VNode[] {
    if (
        child === null ||
        child === undefined ||
        typeof child === 'boolean' ||
        typeof child === 'string' ||
        typeof child === 'number'
    )
        return [];
    if (Array.isArray(child)) {
        return child.flatMap((item, index) => compileChild(item, `${path}.${index}`));
    }
    if (!isVueVNode(child)) {
        throw new Error(
            `Unsupported child inside <Canvas> at ${path}. Use Vue Canvas UI components.`,
        );
    }
    if (isCommentVNode(child) || isTextVNode(child)) return [];
    if (isFragmentVNode(child)) {
        return childrenOf(child).flatMap((item, index) => compileChild(item, `${path}.${index}`));
    }

    const kind = (child.type as { [vueKindSymbol]?: ComponentKind })[vueKindSymbol];
    if (!kind) {
        throw new Error(
            `Unsupported component inside <Canvas> at ${path}. Use Vue Canvas UI components.`,
        );
    }

    if (kind === 'grid' && child.props?.virtual === true) {
        let cached = compiledGrids.get(child);
        if (!cached) {
            cached = computed(() => compileNode(child, kind, path));
            compiledGrids.set(child, cached);
        }
        return cached.value;
    }

    return compileNode(child, kind, path);
}

function compileNode(child: VueVNode, kind: ComponentKind, path: string): VNode[] {
    const props = { ...(child.props ?? {}) } as Record<string, unknown>;
    if (kind === 'grid' && props.virtual === true) props._gridCacheToken = nextGridCacheToken++;
    for (const [kebab, camel] of [
        ['default-value', 'defaultValue'],
        ['flex-grow', 'flexGrow'],
        ['flex-shrink', 'flexShrink'],
        ['cell-height', 'cellHeight'],
        ['object-fit', 'objectFit'],
        ['object-position', 'objectPosition'],
        ['stroke-width', 'strokeWidth'],
        ['font-weight', 'fontWeight'],
        ['track-color', 'trackColor'],
        ['text-color', 'textColor'],
        ['border-radius', 'borderRadius'],
        ['show-text', 'showText'],
        ['active-keys', 'activeKeys'],
        ['default-active-keys', 'defaultActiveKeys'],
        ['background-color', 'backgroundColor'],
        ['active-key', 'activeKey'],
        ['default-active-key', 'defaultActiveKey'],
        ['active-color', 'activeColor'],
        ['indicator-color', 'indicatorColor'],
        ['indicator-width', 'indicatorWidth'],
        ['active-index', 'activeIndex'],
        ['default-active-index', 'defaultActiveIndex'],
        ['transition-duration', 'transitionDuration'],
        ['show-arrows', 'showArrows'],
        ['show-dots', 'showDots'],
        ['arrow-color', 'arrowColor'],
        ['dot-color', 'dotColor'],
        ['active-dot-color', 'activeDotColor'],
        ['row-height', 'rowHeight'],
        ['header-height', 'headerHeight'],
        ['border-color', 'borderColor'],
        ['border-width', 'borderWidth'],
        ['show-row-border', 'showRowBorder'],
        ['show-vertical-border', 'showVerticalBorder'],
        ['empty-text', 'emptyText'],
        ['selected-row-keys', 'selectedRowKeys'],
        ['default-selected-row-keys', 'defaultSelectedRowKeys'],
        ['default-current', 'defaultCurrent'],
        ['page-size', 'pageSize'],
        ['default-page-size', 'defaultPageSize'],
        ['page-size-options', 'pageSizeOptions'],
    ] as const) {
        if (Object.hasOwn(props, kebab)) {
            if (Object.hasOwn(props, camel) && props[camel] !== props[kebab])
                throw new Error(`Conflicting ${camel} and ${kebab} values.`);
            props[camel] = props[kebab];
            delete props[kebab];
        }
    }
    if (kind === 'progress' && (props.showText === '' || props.showText === 'show-text'))
        props.showText = true;
    if (kind === 'collapse' && (props.accordion === '' || props.accordion === 'accordion'))
        props.accordion = true;
    if (
        (kind === 'collapseItem' || kind === 'tabItem') &&
        (props.disabled === '' || props.disabled === 'disabled')
    )
        props.disabled = true;
    if (kind === 'carousel') {
        for (const [key, attribute] of [
            ['autoplay', 'autoplay'],
            ['vertical', 'vertical'],
            ['loop', 'loop'],
            ['showArrows', 'show-arrows'],
            ['showDots', 'show-dots'],
        ] as const) {
            if (props[key] === '' || props[key] === attribute) props[key] = true;
        }
    }
    if (Object.hasOwn(props, 'form-item-control')) {
        if (
            Object.hasOwn(props, 'formItemControl') &&
            props.formItemControl !== props['form-item-control']
        )
            throw new Error('Conflicting formItemControl and form-item-control values.');
        props.formItemControl = props['form-item-control'];
        delete props['form-item-control'];
    }
    if (Object.hasOwn(props, 'content-height')) {
        if (
            Object.hasOwn(props, 'contentHeight') &&
            props.contentHeight !== props['content-height']
        )
            throw new Error('Conflicting contentHeight and content-height values.');
        props.contentHeight = props['content-height'];
        delete props['content-height'];
    }
    if (Object.hasOwn(props, 'default-open')) {
        if (Object.hasOwn(props, 'defaultOpen') && props.defaultOpen !== props['default-open'])
            throw new Error('Conflicting defaultOpen and default-open values.');
        props.defaultOpen = props['default-open'];
        delete props['default-open'];
    }
    if (Object.hasOwn(props, 'close-label')) {
        if (Object.hasOwn(props, 'closeLabel') && props.closeLabel !== props['close-label'])
            throw new Error('Conflicting closeLabel and close-label values.');
        props.closeLabel = props['close-label'];
        delete props['close-label'];
    }
    const key = child.key === null ? null : String(child.key);
    delete props.key;
    const children = childrenOf(child);

    const hasChildren =
        kind === 'group' ||
        kind === 'glassCard' ||
        kind === 'form' ||
        kind === 'formItem' ||
        kind === 'grid' ||
        kind === 'scrollView' ||
        kind === 'stack' ||
        kind === 'flex' ||
        kind === 'gridItem' ||
        kind === 'character' ||
        kind === 'dialog' ||
        kind === 'tooltip' ||
        kind === 'popover' ||
        kind === 'popoverContent' ||
        kind === 'tabs' ||
        kind === 'tabItem' ||
        kind === 'collapse' ||
        kind === 'collapseItem' ||
        kind === 'carousel' ||
        kind === 'carouselItem';
    if (!hasChildren) {
        validateLeafChildren(kind, children);
        if (props.children !== undefined) {
            validateLeafChildren(kind, [props.children]);
            if (isButtonKind(kind) && children.length === 0) children.push(props.children);
        }
        if (
            child.children &&
            typeof child.children === 'object' &&
            !Array.isArray(child.children)
        ) {
            for (const [name, slot] of Object.entries(child.children)) {
                if (name !== 'default' && typeof slot === 'function') {
                    validateLeafChildren(kind, [slot]);
                }
            }
        }
        delete props.children;
    }
    if (isButtonKind(kind) && props.text === undefined) {
        props.text = textContent(children);
    }
    if (
        kind === 'table' &&
        Array.isArray(props.columns) &&
        (props.columns as TableColumn[]).some(
            (column) =>
                column &&
                typeof column === 'object' &&
                !Array.isArray(column) &&
                typeof column.renderCell === 'function',
        )
    ) {
        const source = props.columns as TableColumn[];
        const snapshot = source.map((column) =>
            column && typeof column === 'object' && !Array.isArray(column) ? { ...column } : column,
        );
        let paths = compiledTableColumns.get(source);
        const cached = paths?.get(path);
        if (cached && sameTableColumns(cached.snapshot, snapshot)) {
            props.columns = cached.columns;
        } else {
            const columns = snapshot.map((column) => {
                if (
                    !column ||
                    typeof column !== 'object' ||
                    Array.isArray(column) ||
                    typeof column.renderCell !== 'function'
                ) {
                    return column;
                }
                const renderCell = column.renderCell;
                return {
                    ...column,
                    renderCell: (value: TableCellValue, row: TableRow, rowIndex: number) => {
                        const cell = renderCell(value, row, rowIndex);
                        if (cell == null || typeof cell === 'string' || typeof cell === 'number') {
                            return cell;
                        }
                        if (Array.isArray(cell)) {
                            return cell.flatMap((item, index) =>
                                isCanvasComponentVNode(item)
                                    ? compileChild(
                                          item,
                                          `${path}.table.${column.key}[${rowIndex}].${index}`,
                                      )
                                    : [item],
                            );
                        }
                        return isCanvasComponentVNode(cell)
                            ? compileChild(cell, `${path}.table.${column.key}[${rowIndex}]`)
                            : cell;
                    },
                };
            });
            if (!paths) {
                paths = new Map();
                compiledTableColumns.set(source, paths);
            }
            paths.set(path, { snapshot, columns });
            props.columns = columns;
        }
    }

    return [
        {
            type: kind,
            key,
            props,
            children: hasChildren
                ? children.flatMap((item, index) => compileChild(item, `${path}.${index}`))
                : [],
        },
    ];
}

export function compileVueChildren(children: unknown): VNode[] {
    return compileChild(children, 'canvas');
}
import { isButtonKind } from '../components/shared';
