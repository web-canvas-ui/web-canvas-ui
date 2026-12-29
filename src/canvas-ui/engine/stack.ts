import { number } from '../components/draw-utils';
import type { SceneNode } from '../scene';
import { IDENTITY_TRANSFORM, type Transform } from '../types';
import { sceneNodeBox } from './scroll-view';
import { multiplyTransform } from './transform';

interface Bounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export function validateStackProps(props: Record<string, unknown>, kind: 'stack' | 'flex'): void {
    const name = kind === 'stack' ? 'Stack' : 'Flex';
    if (
        props.direction !== undefined &&
        props.direction !== 'horizontal' &&
        props.direction !== 'vertical'
    )
        throw new TypeError(`${name} direction must be horizontal or vertical.`);
    if (
        props.align !== undefined &&
        props.align !== 'start' &&
        props.align !== 'center' &&
        props.align !== 'end'
    )
        throw new TypeError(`${name} align must be start, center, or end.`);
    for (const key of ['gap', 'width', 'height'] as const) {
        const value = props[key];
        if (
            value !== undefined &&
            (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        )
            throw new RangeError(`${name} ${key} must be a non-negative finite number.`);
    }
    if (kind === 'flex') {
        if (props.wrap !== undefined && typeof props.wrap !== 'boolean')
            throw new TypeError('Flex wrap must be a boolean.');
        const dimension = props.direction === 'vertical' ? 'height' : 'width';
        const mainSize = props[dimension];
        if (typeof mainSize !== 'number' || mainSize <= 0)
            throw new RangeError(`Flex ${dimension} must be a positive finite number.`);
    }
}

function boundsOf(node: SceneNode): Bounds {
    let bounds: Bounds | undefined;
    const visit = (item: SceneNode, parent: Transform, root: boolean): void => {
        if (
            item.props.visible === false ||
            item.type === 'dialog' ||
            item.type === 'popoverContent'
        )
            return;
        const transform = multiplyTransform(
            parent,
            root ? { ...item.props, x: 0, y: 0 } : item.props,
        );
        const box =
            item.type === 'text' && item.props._formErrorText === true && !item.props.text
                ? null
                : sceneNodeBox(item);
        if (box) {
            const [a, b, c, d, e, f] = transform;
            for (const x of [box.x, box.x + box.width]) {
                for (const y of [box.y, box.y + box.height]) {
                    const px = a * x + c * y + e;
                    const py = b * x + d * y + f;
                    if (!bounds) bounds = { left: px, right: px, top: py, bottom: py };
                    else {
                        bounds.left = Math.min(bounds.left, px);
                        bounds.right = Math.max(bounds.right, px);
                        bounds.top = Math.min(bounds.top, py);
                        bounds.bottom = Math.max(bounds.bottom, py);
                    }
                }
            }
        }
        if (
            item.type === 'scrollView' ||
            item.type === 'tabs' ||
            item.type === 'carousel' ||
            (item.type === 'grid' && typeof item.props.height === 'number')
        )
            return;
        item.children.forEach((child) => visit(child, transform, false));
    };
    visit(node, IDENTITY_TRANSFORM, true);
    return bounds ?? { left: 0, top: 0, right: 0, bottom: 0 };
}

interface FlexEntry {
    child: SceneNode;
    bounds: Bounds;
    base: number;
    size: number;
    min: number;
    stroke: number;
    grow: number;
    shrink: number;
}

function layoutFlex(node: SceneNode): boolean {
    const horizontal = node.props.direction !== 'vertical';
    const dimension = horizontal ? 'width' : 'height';
    const limit = number(node.props[dimension], 0);
    const gap = number(node.props.gap, 0);
    const children = node.children.filter(
        (child) => child.props.visible !== false && child.type !== 'dialog',
    );
    const entries: FlexEntry[] = children.map((child) => {
        for (const key of ['flexGrow', 'flexShrink'] as const) {
            const value = child.props[key];
            if (
                value !== undefined &&
                (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
            )
                throw new RangeError(`Flex child ${key} must be a non-negative finite number.`);
        }
        const grow = number(child.props.flexGrow, 0);
        const shrink = number(child.props.flexShrink, 0);
        const resizable = horizontal
            ? [
                  'rect',
                  'button',
                  'glassButton',
                  'image',
                  'input',
                  'glassInput',
                  'inputNumber',
                  'textarea',
                  'slider',
                  'glassSlider',
                  'datePicker',
                  'dropdown',
                  'video',
                  'customDraw',
                  'canvasView',
              ]
            : [
                  'rect',
                  'button',
                  'glassButton',
                  'image',
                  'slider',
                  'glassSlider',
                  'datePicker',
                  'dropdown',
                  'video',
                  'customDraw',
                  'canvasView',
              ];
        if (grow || shrink) {
            if (!resizable.includes(child.type))
                throw new Error(`Flex cannot resize ${child.type} ${dimension}.`);
            if (
                number(child.props.rotation, 0) !== 0 ||
                number(child.props.scaleX, 1) !== 1 ||
                number(child.props.scaleY, 1) !== 1
            )
                throw new Error('Flex cannot resize transformed children.');
        }
        const bounds = boundsOf(child);
        const measured = horizontal ? bounds.right - bounds.left : bounds.bottom - bounds.top;
        const base = number(child.props._flexBaseMain, measured);
        if (horizontal) bounds.right = bounds.left + base;
        else bounds.bottom = bounds.top + base;
        const minimum =
            child.type === 'datePicker' || child.type === 'dropdown' ? (horizontal ? 40 : 20) : 0;
        const stroke =
            child.type === 'rect' && child.props.stroke
                ? Math.max(0, number(child.props.strokeWidth, 1))
                : 0;
        return {
            child,
            bounds,
            base,
            size: base,
            min: Math.min(base, Math.max(minimum, stroke)),
            stroke,
            grow,
            shrink,
        };
    });
    const rows: FlexEntry[][] = [];
    let rowUsed = 0;
    for (const entry of entries) {
        let row = rows[rows.length - 1];
        if (
            !row ||
            (node.props.wrap === true && row.length > 0 && rowUsed + gap + entry.base > limit)
        ) {
            row = [];
            rows.push(row);
            rowUsed = 0;
        }
        if (row.length) rowUsed += gap;
        row.push(entry);
        rowUsed += entry.base;
    }
    let crossCursor = 0;
    let changed = false;
    for (const row of rows) {
        const total = row.reduce((sum, entry) => sum + entry.base, 0) + gap * (row.length - 1);
        const free = limit - total;
        const grow = row.reduce((sum, entry) => sum + entry.grow, 0);
        if (!Number.isFinite(total) || !Number.isFinite(grow))
            throw new RangeError('Flex child sizes or grow factors are too large.');
        if (free > 0 && grow > 0) {
            for (const entry of row) entry.size += free * (entry.grow / grow);
        } else if (free < 0) {
            let remaining = -free;
            let active = row.filter((entry) => entry.shrink > 0 && entry.size > entry.min);
            while (remaining > 1e-8 && active.length) {
                const weight = active.reduce((sum, entry) => sum + entry.shrink * entry.base, 0);
                if (!Number.isFinite(weight) || weight === 0)
                    throw new RangeError(
                        'Flex shrink weights are outside the supported numeric range.',
                    );
                let removed = 0;
                for (const entry of active) {
                    const amount = Math.min(
                        entry.size - entry.min,
                        remaining * ((entry.shrink * entry.base) / weight),
                    );
                    entry.size -= amount;
                    removed += amount;
                }
                remaining -= removed;
                active = active.filter((entry) => entry.size - entry.min > 1e-8);
                if (removed === 0)
                    throw new RangeError('Flex shrink calculation exceeded numeric precision.');
            }
        }
        let rowCross = row.reduce(
            (max, entry) =>
                Math.max(
                    max,
                    horizontal
                        ? entry.bounds.bottom - entry.bounds.top
                        : entry.bounds.right - entry.bounds.left,
                ),
            0,
        );
        if (rows.length === 1)
            rowCross = Math.max(rowCross, number(node.props[horizontal ? 'height' : 'width'], 0));
        let cursor = 0;
        for (const entry of row) {
            const childCross = horizontal
                ? entry.bounds.bottom - entry.bounds.top
                : entry.bounds.right - entry.bounds.left;
            const align =
                node.props.align === 'end'
                    ? rowCross - childCross
                    : node.props.align === 'center'
                      ? (rowCross - childCross) / 2
                      : 0;
            const x = horizontal
                ? cursor - entry.bounds.left
                : crossCursor + align - entry.bounds.left;
            const y = horizontal
                ? crossCursor + align - entry.bounds.top
                : cursor - entry.bounds.top;
            const patch: Record<string, unknown> = {
                x: x + number(entry.child.props._stackUserX, 0),
                y: y + number(entry.child.props._stackUserY, 0),
                _stackLayoutX: x,
                _stackLayoutY: y,
            };
            if (entry.grow || entry.shrink) {
                patch._flexBaseMain = entry.base;
                patch._flexDimension = dimension;
                patch[dimension] = Math.max(0, entry.size - entry.stroke);
            }
            if (Object.entries(patch).some(([key, value]) => entry.child.props[key] !== value)) {
                entry.child.setProps(patch);
                changed = true;
            }
            cursor += entry.size + gap;
        }
        crossCursor += rowCross + gap;
    }
    const naturalCross = Math.max(0, crossCursor - (rows.length ? gap : 0));
    const width = horizontal ? limit : Math.max(naturalCross, number(node.props.width, 0));
    const height = horizontal ? Math.max(naturalCross, number(node.props.height, 0)) : limit;
    if (node.props._flexWidth !== width || node.props._flexHeight !== height) {
        node.setProps({ _flexWidth: width, _flexHeight: height });
        changed = true;
    }
    return changed;
}

export function layoutStacks(root: SceneNode): boolean {
    let changed = false;
    const visit = (node: SceneNode): void => {
        if (!node.dirty) return;
        node.children.forEach(visit);
        if (node.type === 'flex') {
            if (layoutFlex(node)) changed = true;
            return;
        }
        if (node.type !== 'stack') return;
        const horizontal = node.props.direction === 'horizontal';
        const children = node.children.filter(
            (child) => child.props.visible !== false && child.type !== 'dialog',
        );
        const entries = children.map((child) => ({ child, bounds: boundsOf(child) }));
        const gap = number(node.props.gap, 0);
        const main = entries.reduce(
            (sum, entry) =>
                sum +
                (horizontal
                    ? entry.bounds.right - entry.bounds.left
                    : entry.bounds.bottom - entry.bounds.top),
            Math.max(0, entries.length - 1) * gap,
        );
        const naturalCross = entries.reduce(
            (max, entry) =>
                Math.max(
                    max,
                    horizontal
                        ? entry.bounds.bottom - entry.bounds.top
                        : entry.bounds.right - entry.bounds.left,
                ),
            0,
        );
        const cross = Math.max(
            naturalCross,
            number(horizontal ? node.props.height : node.props.width, 0),
        );
        let cursor = 0;
        for (const { child, bounds } of entries) {
            const childCross = horizontal ? bounds.bottom - bounds.top : bounds.right - bounds.left;
            const crossOffset =
                node.props.align === 'end'
                    ? cross - childCross
                    : node.props.align === 'center'
                      ? (cross - childCross) / 2
                      : 0;
            const slotX = horizontal ? cursor - bounds.left : crossOffset - bounds.left;
            const slotY = horizontal ? crossOffset - bounds.top : cursor - bounds.top;
            const x = slotX + number(child.props._stackUserX, 0);
            const y = slotY + number(child.props._stackUserY, 0);
            if (
                child.props.x !== x ||
                child.props.y !== y ||
                child.props._stackLayoutX !== slotX ||
                child.props._stackLayoutY !== slotY
            ) {
                child.setProps({ x, y, _stackLayoutX: slotX, _stackLayoutY: slotY });
                changed = true;
            }
            cursor += (horizontal ? bounds.right - bounds.left : bounds.bottom - bounds.top) + gap;
        }
        const width = Math.max(number(node.props.width, 0), horizontal ? main : cross);
        const height = Math.max(number(node.props.height, 0), horizontal ? cross : main);
        if (node.props._stackWidth !== width || node.props._stackHeight !== height) {
            node.setProps({ _stackWidth: width, _stackHeight: height });
            changed = true;
        }
    };
    visit(root);
    return changed;
}
