import type { ComponentKind, VNode } from '../types';
import { isCheckboxKind, isInputKind, isRadioKind, isSwitchKind } from '../components/shared';

interface NullishProp {
    component: ComponentKind;
    property: string;
    value: null | undefined;
}

function required(
    component: ComponentKind,
    props: Record<string, unknown>,
    keys: readonly string[],
): NullishProp | undefined {
    for (const property of keys) {
        const value = props[property];
        if (value === null || value === undefined) return { component, property, value };
    }
    return undefined;
}

function optional(
    component: ComponentKind,
    props: Record<string, unknown>,
    keys: readonly string[],
): NullishProp | undefined {
    for (const property of keys) {
        if (props[property] === null) return { component, property, value: null };
    }
    return undefined;
}

function nullishArrayEntry(
    component: ComponentKind,
    props: Record<string, unknown>,
    keys: readonly string[],
): NullishProp | undefined {
    for (const key of keys) {
        const value = props[key];
        if (!Array.isArray(value)) continue;
        for (let index = 0; index < value.length; index++) {
            if (value[index] === null || value[index] === undefined)
                return { component, property: `${key}[${index}]`, value: value[index] };
        }
    }
    return undefined;
}

function nestedItems(
    component: 'menu' | 'table',
    entries: unknown,
    path: string,
    fields: readonly string[],
): NullishProp | undefined {
    if (!Array.isArray(entries)) return;
    for (let index = 0; index < entries.length; index++) {
        const entry: unknown = entries[index];
        const itemPath = `${path}[${index}]`;
        if (entry === null || entry === undefined)
            return { component, property: itemPath, value: entry };
        if (typeof entry !== 'object' || Array.isArray(entry)) continue;
        const item = entry as Record<string, unknown>;
        const missing = required(component, item, fields);
        if (missing) return { ...missing, property: `${itemPath}.${missing.property}` };
        if (component === 'menu') {
            const invalid = optional(component, item, ['disabled', 'children']);
            if (invalid) return { ...invalid, property: `${itemPath}.${invalid.property}` };
            const nested = nestedItems(component, item.children, `${itemPath}.children`, fields);
            if (nested) return nested;
        }
    }
    return undefined;
}

export function nullishPropProblem(
    node: VNode,
    parentType?: ComponentKind,
): NullishProp | undefined {
    const { type, props, children } = node;
    if (parentType === 'flex') {
        const problem = optional(type, props, ['flexGrow', 'flexShrink']);
        if (problem) return problem;
    }
    if (isSwitchKind(type) || isRadioKind(type) || isCheckboxKind(type))
        return optional(type, props, ['width', 'height', 'size']);
    if (isInputKind(type) || type === 'inputNumber' || type === 'textarea') {
        const keys = ['fontSize', 'padding'];
        if (type === 'inputNumber') keys.push('min', 'max', 'step', 'width');
        if (type === 'textarea') keys.push('rows');
        return optional(type, props, keys);
    }
    switch (type) {
        case 'alert':
            return (
                required(type, props, ['title']) ??
                optional(type, props, [
                    'description',
                    'type',
                    'closable',
                    'closeLabel',
                    'onClose',
                    'width',
                    'height',
                ])
            );
        case 'datePicker':
            return optional(type, props, ['minDate', 'maxDate']);
        case 'dropdown':
            return optional(type, props, ['maxVisibleOptions']);
        case 'upload':
            return optional(type, props, ['maxSize']);
        case 'icon':
            return required(type, props, ['name']) ?? optional(type, props, ['variant']);
        case 'canvasView':
            return required(type, props, ['source', 'width', 'height']);
        case 'character':
            return required(type, props, ['parts', 'width', 'height']);
        case 'weapon':
            return required(type, props, ['hand', 'src', 'width', 'height']);
        case 'customDraw':
            return required(
                type,
                props,
                props._workerDrawBitmap ? ['width', 'height'] : ['draw', 'width', 'height'],
            );
        case 'stack':
        case 'flex':
            return (
                optional(type, props, [
                    'direction',
                    'align',
                    'gap',
                    'width',
                    'height',
                    ...(type === 'flex' ? ['wrap'] : []),
                ]) ??
                (type === 'flex'
                    ? required(type, props, [props.direction === 'vertical' ? 'height' : 'width'])
                    : undefined)
            );
        case 'scrollView':
            return (
                required(type, props, ['width', 'height']) ??
                optional(type, props, ['contentHeight'])
            );
        case 'grid':
            return (
                required(type, props, ['columns']) ??
                (props.virtual === true ? required(type, props, ['height']) : undefined) ??
                optional(type, props, ['width', 'height', 'cellWidth', 'cellHeight']) ??
                (props.cellWidth === undefined && props.width === undefined
                    ? { component: type, property: 'cellWidth or width', value: undefined }
                    : undefined)
            );
        case 'pagination':
            return (
                required(type, props, ['total']) ??
                optional(type, props, [
                    'current',
                    'defaultCurrent',
                    'pageSize',
                    'defaultPageSize',
                    'pageSizeOptions',
                    'disabled',
                    'onChange',
                    'onPageSizeChange',
                ]) ??
                nullishArrayEntry(type, props, ['pageSizeOptions'])
            );
        case 'table':
            return (
                required(type, props, ['width', 'height', 'columns', 'rows']) ??
                optional(type, props, [
                    'compact',
                    'selectable',
                    'disabled',
                    'selectedRowKeys',
                    'defaultSelectedRowKeys',
                    'emptyText',
                    'onSelectionChange',
                    'borderWidth',
                    'borderColor',
                    'showRowBorder',
                    'showVerticalBorder',
                ]) ??
                nullishArrayEntry(type, props, ['selectedRowKeys', 'defaultSelectedRowKeys']) ??
                nestedItems(type, props.columns, 'columns', ['key', 'title', 'width']) ??
                nestedItems(type, props.rows, 'rows', ['key'])
            );
        case 'menu':
            return (
                required(type, props, ['items']) ??
                nestedItems(type, props.items, 'items', ['key', 'label']) ??
                optional(type, props, [
                    'width',
                    'height',
                    'itemHeight',
                    'fontSize',
                    'indent',
                    'expandedKeys',
                    'defaultExpandedKeys',
                    'selectedKey',
                    'defaultSelectedKey',
                    'disabled',
                    'onSelect',
                    'onExpandedChange',
                ]) ??
                nullishArrayEntry(type, props, ['expandedKeys', 'defaultExpandedKeys'])
            );
        case 'tooltip':
        case 'popover': {
            const validChildren =
                type === 'tooltip'
                    ? children.length === 1 && children[0].type !== 'popoverContent'
                    : children.length === 2 &&
                      children[0].type !== 'popoverContent' &&
                      children[1].type === 'popoverContent';
            if (!validChildren) return;
            return (
                (type === 'tooltip' ? required(type, props, ['text']) : undefined) ??
                optional(type, props, ['open', 'defaultOpen', 'placement', 'trigger']) ??
                (type === 'popover'
                    ? required('popoverContent', children[1].props, ['width', 'height'])
                    : undefined)
            );
        }
        case 'carousel':
            return optional(type, props, ['controller']);
        case 'form':
            return optional(type, props, ['controller']);
        case 'formItem': {
            const own =
                required(type, props, ['name']) ??
                optional(type, props, ['rules']) ??
                nullishArrayEntry(type, props, ['rules']);
            if (own) return own;
            for (const child of children) {
                const problem = optional(child.type, child.props, ['formItemControl']);
                if (problem) return problem;
            }
            return;
        }
    }
    return undefined;
}

export function skipNullishNode(node: VNode, parentType?: ComponentKind): VNode {
    const problem = nullishPropProblem(node, parentType);
    if (!problem) return node;
    return skipNodeForNullishProp(node, problem.component, problem.property, problem.value);
}

export function skipNodeForNullishProp(
    node: VNode,
    component: ComponentKind,
    property: string,
    value: null | undefined,
): VNode {
    console.error(nullishPropMessage(component, property, value));
    return { type: 'group', key: node.key, props: { visible: false }, children: [] };
}

export function nullishPropMessage(
    component: ComponentKind,
    property: string,
    value: null | undefined,
): string {
    const name = component[0].toUpperCase() + component.slice(1);
    return `[canvas-ui] Skipped <${name}>: property "${property}" is ${String(value)}.`;
}
