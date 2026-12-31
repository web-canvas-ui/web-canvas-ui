import React from 'react';
import {
    createComponent,
    isButtonKind,
    kindSymbol,
    type MarkedComponent,
} from '../components/shared';
import type { VNode } from '../types';
import type { TableCellValue, TableRow } from '../components/Table/table';
import type { TableColumn, TableProps } from './table-types';

export type * from '../components/types';

export { Alert } from '../components/Alert';
export { Group } from '../components/Group';
export { Form, FormItem } from '../components/Form';
export { Grid } from '../components/Grid';
export { ScrollView } from '../components/ScrollView';
export { Stack } from '../components/Stack';
export { Flex } from '../components/Flex';
export { GridItem } from '../components/GridItem';
export { Rect } from '../components/Rect';
export { Circle } from '../components/Circle';
export { Character, Weapon } from '../components/Character';
export { Text } from '../components/Text';
export { Input } from '../components/Input';
export { InputNumber } from '../components/InputNumber';
export { Textarea } from '../components/Textarea';
export { Dropdown } from '../components/Dropdown';
export { Slider } from '../components/Slider';
export { Switch } from '../components/Switch';
export { DatePicker } from '../components/DatePicker';
export { Radio } from '../components/Radio';
export { Checkbox } from '../components/Checkbox';
export { Upload } from '../components/Upload';
export { Carousel, CarouselItem } from '../components/Carousel';
export type { ChoiceOption } from '../components/ChoiceGroup';
export { Button } from '../components/Button';
export { GlassButton } from '../glass-components/GlassButton';
export { GlassTabs } from '../glass-components/GlassTabs';
export { GlassCard } from '../glass-components/GlassCard';
export { GlassSlider } from '../glass-components/GlassSlider';
export { GlassSwitch } from '../glass-components/GlassSwitch';
export { GlassRadio, GlassCheckbox } from '../glass-components/GlassChoice';
export { GlassInput } from '../glass-components/GlassInput';
export { Image } from '../components/Image';
export { Icon } from '../components/Icon';
export { Menu } from '../components/Menu';
export { Dialog } from '../components/Dialog';
export { Progress } from '../components/Progress';
export const Table = createComponent<TableProps>('table');
export { Pagination } from '../components/Pagination';
export { Counter } from '../components/Counter';
export { Tooltip, Popover, PopoverContent } from '../components/Popup';
export { Tabs, TabItem } from '../components/Tabs';
export { Collapse, CollapseItem } from '../components/Collapse';
export { CustomDraw } from '../components/CustomDraw';
export { CanvasView } from '../components/CanvasView';
export { Video } from '../components/Video';

const compiledElements = new WeakMap<React.ReactElement, VNode[]>();
const gridCacheTokenIds = new WeakMap<React.ReactElement, number>();
let nextGridCacheTokenId = 1;

function gridCacheTokenId(element: React.ReactElement): number {
    let id = gridCacheTokenIds.get(element);
    if (id === undefined) {
        id = nextGridCacheTokenId++;
        gridCacheTokenIds.set(element, id);
    }
    return id;
}

function compileChild(child: unknown, path: string): VNode[] {
    if (child === null || child === undefined || typeof child === 'boolean') return [];
    if (Array.isArray(child)) {
        return child.flatMap((item, index) => compileChild(item, `${path}.${index}`));
    }
    if (typeof child === 'string' || typeof child === 'number') return [];
    if (!React.isValidElement(child)) {
        throw new Error(`Unsupported child inside <Canvas> at ${path}. Use Canvas UI components.`);
    }
    if (child.type === React.Fragment) {
        return compileChild((child.props as { children?: React.ReactNode }).children, path);
    }

    const kind = (child.type as MarkedComponent)[kindSymbol];
    if (!kind) {
        throw new Error(
            `Unsupported component inside <Canvas> at ${path}. Use Canvas UI components.`,
        );
    }
    if (kind === 'grid') {
        const cached = compiledElements.get(child);
        if (cached) return cached;
    }

    const props = { ...(child.props as Record<string, unknown>) };
    const children = props.children as React.ReactNode;
    delete props.children;
    const key = child.key ?? (typeof props.key === 'string' ? props.key : null);
    delete props.key;
    if (kind === 'grid' && props.virtual === true) props._gridCacheToken = gridCacheTokenId(child);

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

    if (
        !hasChildren &&
        children !== undefined &&
        children !== null &&
        typeof children !== 'boolean'
    ) {
        if (!isButtonKind(kind) || (typeof children !== 'string' && typeof children !== 'number')) {
            throw new Error(
                isButtonKind(kind)
                    ? `<${kind === 'button' ? 'Button' : 'GlassButton'}> accepts only text children; components and elements are not supported.`
                    : `<${kind}> does not accept children.${kind === 'text' ? ' Use the text prop instead.' : ''}`,
            );
        }
    }
    if (isButtonKind(kind) && props.text === undefined) {
        props.text =
            typeof children === 'string' || typeof children === 'number' ? String(children) : '';
    }
    if (kind === 'table' && Array.isArray(props.columns)) {
        props.columns = (props.columns as TableColumn[]).map((column) => {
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
                            React.isValidElement(item)
                                ? compileChild(
                                      item,
                                      `${path}.table.${column.key}[${rowIndex}].${index}`,
                                  )
                                : [item],
                        );
                    }
                    return React.isValidElement(cell)
                        ? compileChild(cell, `${path}.table.${column.key}[${rowIndex}]`)
                        : cell;
                },
            };
        });
    }

    const nodes: VNode[] = [
        {
            type: kind,
            key,
            props,
            children: hasChildren ? compileChild(children, path) : [],
        },
    ];
    if (kind === 'grid' && props.virtual === true) compiledElements.set(child, nodes);
    return nodes;
}

export function compileChildren(children: unknown): VNode[] {
    return compileChild(children, 'canvas');
}
