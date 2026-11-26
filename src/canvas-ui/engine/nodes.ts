import type { SceneNode } from '../scene';
import type { CanvasUIEventTarget, InputLayout } from '../types';
import { number } from '../components/draw-utils';
import { choiceGroupSize } from '../components/ChoiceGroup';
import { textInputHeight } from '../components/Input';
import { componentHeight, componentWidth } from '../components/size';
import { uploadHeight } from '../components/Upload';
import { invertPoint, nodeTransform } from './transform';

/**
 * Pure predicates and derived getters over a {@link SceneNode} subtree.
 * None of these read engine-level mutable state — they only inspect nodes.
 */

export function hasVisibleAncestors(node: SceneNode): boolean {
    let current: SceneNode | null = node;
    while (current) {
        if (current.props.visible === false) return false;
        current = current.parent;
    }
    return true;
}

export function activeDialog(root: SceneNode): SceneNode | null {
    let active: SceneNode | null = null;
    const visit = (node: SceneNode): void => {
        if (node.props.visible === false) return;
        if (node.type === 'dialog') {
            if (node.props.open === true) active = node;
            return;
        }
        node.children.forEach(visit);
    };
    visit(root);
    return active;
}

export function eventTarget(node: SceneNode): CanvasUIEventTarget {
    if (node.type === 'root') throw new Error('The Canvas root is not an event target.');
    const storedKey = node.props._key;
    const separator = typeof storedKey === 'string' ? storedKey.indexOf(':') : -1;
    return {
        type: node.type,
        key: typeof storedKey !== 'string' || separator < 0 ? null : storedKey.slice(separator + 1),
    };
}

export function isCanvasElement(value: unknown): value is HTMLCanvasElement {
    return (
        typeof value === 'object' &&
        value !== null &&
        'nodeName' in value &&
        value.nodeName === 'CANVAS' &&
        'width' in value &&
        typeof value.width === 'number' &&
        'height' in value &&
        typeof value.height === 'number'
    );
}

export function isInteractive(type: string): boolean {
    return (
        type === 'button' ||
        type === 'upload' ||
        type === 'switch' ||
        type === 'slider' ||
        type === 'dropdown' ||
        type === 'tabs' ||
        type === 'collapse' ||
        type === 'grid' ||
        type === 'radio' ||
        type === 'checkbox' ||
        type === 'carousel' ||
        type === 'customDraw' ||
        type === 'canvasView'
    );
}

export function isDescendantOf(node: SceneNode, ancestor: SceneNode): boolean {
    let current = node.parent;
    while (current) {
        if (current === ancestor) return true;
        current = current.parent;
    }
    return false;
}

export function setTreeVisibility(node: SceneNode, visible: boolean): void {
    const effectiveVisibility = visible && node.props._userVisible !== false;
    node.setProps({ visible: effectiveVisibility });
    node.children.forEach((child) => setTreeVisibility(child, effectiveVisibility));
}

export function controlSize(node: SceneNode): { width: number; height: number } {
    if (node.type === 'radio' || node.type === 'checkbox') return choiceGroupSize(node.props);
    if (node.type === 'input' || node.type === 'textarea') {
        return {
            width: number(node.props.width, 200),
            height: textInputHeight(node.props, node.type === 'textarea'),
        };
    }
    if (node.type === 'icon') {
        const size = number(node.props.size, 24);
        return { width: size, height: size };
    }
    if (node.type === 'customDraw') {
        return {
            width: number(node.props.width, 0),
            height: number(node.props.height, 0),
        };
    }
    if (node.type === 'text') {
        // A Text node has no intrinsic control size: `prepare` measures the box its wrapped lines
        // need, and an explicitly declared width/height still takes precedence.
        return {
            width: componentWidth(node.props, number(node.props._textWidth, 0)),
            height: componentHeight(node.props, number(node.props._textHeight, 0)),
        };
    }
    if (node.type === 'video') {
        // Without explicit width/height the draw path uses the element's intrinsic size, so
        // hit testing and pointer events fall back to the same numbers via the `_videoElement`
        // draw prop injected by `syncVideos`; before metadata arrives it is still 0 and the
        // 300x150 default of a bare `<video>` element applies.
        const element = node.props._videoElement as HTMLVideoElement | undefined;
        return {
            width: number(node.props.width, element?.videoWidth ?? 300),
            height: number(node.props.height, element?.videoHeight ?? 150),
        };
    }
    const widthFallback =
        node.type === 'upload'
            ? 120
            : node.type === 'switch'
              ? 44
              : node.type === 'slider'
                ? 160
                : node.type === 'button'
                  ? 120
                  : 200;
    const heightFallback =
        node.type === 'upload'
            ? 40
            : node.type === 'switch'
              ? 24
              : node.type === 'slider'
                ? 32
                : node.type === 'button'
                  ? 40
                  : 36;
    if (node.type === 'switch' || node.type === 'slider') {
        return {
            width: number(node.props.width, widthFallback),
            height: number(node.props.height, heightFallback),
        };
    }
    if (node.type === 'upload')
        return {
            width: number(node.props.width, widthFallback),
            height: uploadHeight(node.props),
        };
    if (node.type === 'button' || node.type === 'dropdown' || node.type === 'datePicker') {
        return {
            width: number(node.props.width, widthFallback),
            height: number(node.props.height, heightFallback),
        };
    }
    return {
        width: componentWidth(node.props, widthFallback),
        height: componentHeight(node.props, heightFallback),
    };
}

export function isTextControlVisible(
    node: SceneNode,
    layout: InputLayout,
    modal: SceneNode | null = null,
): boolean {
    if (modal && !isDescendantOf(node, modal)) return false;
    let current: SceneNode | null = node;
    while (current) {
        if (current.props.visible === false) return false;
        if (current.type === 'dialog') {
            if (current !== modal || current.props.open !== true) return false;
            return true;
        }
        if (current.type === 'grid' && typeof current.props.height === 'number') {
            const [a, b, c, d, e, f] = layout.transform;
            const centerX = (a * layout.width) / 2 + (c * layout.height) / 2 + e;
            const centerY = (b * layout.width) / 2 + (d * layout.height) / 2 + f;
            const point = invertPoint(centerX, centerY, nodeTransform(current));
            const width = number(current.props._gridWidth, number(current.props.width, 0));
            const height = number(current.props.height, 0);
            if (!point || point.x < 0 || point.x > width || point.y < 0 || point.y > height) {
                return false;
            }
        }
        current = current.parent;
    }
    return true;
}

type Point = { x: number; y: number };

function transformPoint(point: Point, transform: InputLayout['transform']): Point {
    const [a, b, c, d, e, f] = transform;
    return { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
}

function clipPolygon(
    polygon: Point[],
    axis: 'x' | 'y',
    boundary: number,
    keepGreater: boolean,
): Point[] {
    if (!polygon.length) return [];
    const result: Point[] = [];
    const inside = (point: Point) =>
        keepGreater ? point[axis] >= boundary : point[axis] <= boundary;
    let previous = polygon[polygon.length - 1];
    for (const point of polygon) {
        if (inside(point) !== inside(previous)) {
            const ratio = (boundary - previous[axis]) / (point[axis] - previous[axis]);
            result.push({
                x: previous.x + (point.x - previous.x) * ratio,
                y: previous.y + (point.y - previous.y) * ratio,
            });
        }
        if (inside(point)) result.push(point);
        previous = point;
    }
    return result;
}

export function textControlLayout(
    node: SceneNode,
    layout: InputLayout,
    modal: SceneNode | null,
): InputLayout {
    if (!isTextControlVisible(node, layout, modal)) return { ...layout, visible: false };
    if (!modal) return { ...layout, visible: layout.visible, clipPath: undefined };
    const dialogTransform = nodeTransform(modal);
    const panelX = number(modal.props._dialogPanelX, 0);
    const panelY = number(modal.props._dialogPanelY, 0);
    const width = number(modal.props.width, 420);
    const height = number(modal.props.height, 240);
    const left = panelX + 12;
    const top = panelY + 56;
    const right = left + Math.max(0, width - 24);
    const bottom = top + Math.max(0, height - 112);
    const corners = [
        { x: 0, y: 0 },
        { x: layout.width, y: 0 },
        { x: layout.width, y: layout.height },
        { x: 0, y: layout.height },
    ];
    const points = corners.map((point) => {
        const world = transformPoint(point, layout.transform);
        return invertPoint(world.x, world.y, dialogTransform);
    });
    if (points.some((point) => point === null) || right <= left || bottom <= top)
        return { ...layout, visible: false };
    let polygon = points.filter((point): point is Point => point !== null);
    if (
        polygon.every(
            (point) => point.x >= left && point.x <= right && point.y >= top && point.y <= bottom,
        )
    )
        return { ...layout, clipPath: undefined };
    polygon = clipPolygon(polygon, 'x', left, true);
    polygon = clipPolygon(polygon, 'x', right, false);
    polygon = clipPolygon(polygon, 'y', top, true);
    polygon = clipPolygon(polygon, 'y', bottom, false);
    if (polygon.length < 3) return { ...layout, visible: false };
    const local = polygon.map((point) => {
        const world = transformPoint(point, dialogTransform);
        return invertPoint(world.x, world.y, layout.transform);
    });
    if (local.some((point) => point === null)) return { ...layout, visible: false };
    const clipPath = `polygon(${local
        .filter((point): point is Point => point !== null)
        .map((point) => `${point.x}px ${point.y}px`)
        .join(', ')})`;
    return { ...layout, clipPath };
}
