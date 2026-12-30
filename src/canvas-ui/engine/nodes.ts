import { sceneNodesByType, type SceneNode } from '../scene';
import type { CanvasUIEventTarget, InputLayout } from '../types';
import { number } from '../components/draw-utils';
import { circleProgressGeometry } from '../components/Progress/logic';
import { alertSize } from '../components/Alert';
import { choiceGroupSize } from '../components/ChoiceGroup';
import { SWITCH_HEIGHT, SWITCH_WIDTH } from '../components/Switch';
import { glassTabsSize } from '../glass-components/GlassTabs';
import { textInputHeight } from '../components/Input';
import { componentHeight, componentWidth } from '../components/size';
import { uploadHeight } from '../components/Upload';
import { counterSize } from '../components/Counter';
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
    for (const node of sceneNodesByType(root, 'dialog')) {
        if (node.props.open !== true) continue;
        let current: SceneNode | null = node;
        let visible = true;
        while (current) {
            if (
                current.props.visible === false ||
                (current !== node && current.type === 'dialog')
            ) {
                visible = false;
                break;
            }
            if (current === root) break;
            current = current.parent;
        }
        if (visible && current === root) active = node;
    }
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
        isButtonKind(type) ||
        type === 'upload' ||
        isSwitchKind(type) ||
        isSliderKind(type) ||
        type === 'dropdown' ||
        type === 'menu' ||
        type === 'tabs' ||
        type === 'collapse' ||
        type === 'grid' ||
        type === 'scrollView' ||
        isRadioKind(type) ||
        type === 'glassTabs' ||
        isCheckboxKind(type) ||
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
    if (node.type === 'counter') return counterSize();
    if (node.type === 'progress' && node.props.type === 'circle') {
        const { width, height } = circleProgressGeometry(node.props);
        return { width, height };
    }
    if (node.type === 'glassCard')
        return { width: number(node.props.width, 300), height: number(node.props.height, 180) };
    if (node.type === 'alert') return alertSize(node.props);
    if (isRadioKind(node.type) || isCheckboxKind(node.type)) return choiceGroupSize(node.props);
    if (node.type === 'glassTabs') return glassTabsSize(node.props);
    if (isInputKind(node.type) || node.type === 'inputNumber' || node.type === 'textarea') {
        return {
            width: number(node.props.width, 200),
            height: textInputHeight(node.props, node.type === 'textarea'),
        };
    }
    if (node.type === 'icon') {
        const size = number(node.props.size, 24);
        return { width: size, height: size };
    }
    if (node.type === 'menu') {
        return {
            width: number(node.props.width, 240),
            height: number(node.props.height, 320),
        };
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
    if (node.type === 'character') {
        return {
            width: number(node.props.width, 0),
            height: number(node.props.height, 0),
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
            : isSwitchKind(node.type)
              ? 44
              : isSliderKind(node.type)
                ? 160
                : isButtonKind(node.type)
                  ? 120
                  : 200;
    const heightFallback =
        node.type === 'upload'
            ? 40
            : isSwitchKind(node.type)
              ? 24
              : isSliderKind(node.type)
                ? 32
                : isButtonKind(node.type)
                  ? 40
                  : 36;
    if (isSwitchKind(node.type)) {
        return {
            width: number(node.props.width, SWITCH_WIDTH),
            height: number(node.props.height, SWITCH_HEIGHT),
        };
    }
    if (isSliderKind(node.type)) {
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
    if (isButtonKind(node.type) || node.type === 'dropdown' || node.type === 'datePicker') {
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
    clipMedia = false,
): boolean {
    if (modal && !isDescendantOf(node, modal)) return false;
    let current: SceneNode | null = node;
    while (current) {
        if (current.props.visible === false) return false;
        if (current.type === 'popoverContent') return true;
        if (current.type === 'dialog') {
            if (current !== modal || current.props.open !== true) return false;
            return true;
        }
        if (!clipMedia && current.type === 'grid' && typeof current.props.height === 'number') {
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
    clipMedia = false,
): InputLayout {
    if (!isTextControlVisible(node, layout, modal, clipMedia)) return { ...layout, visible: false };
    let popupLayer = 0;
    let description: string | undefined;
    let expanded: boolean | undefined;
    let child: SceneNode = node;
    let owner = node.parent;
    while (owner) {
        if (owner.type === 'popoverContent') {
            popupLayer = number(owner.props._popupLayer, 0) * 2 + 1;
            break;
        }
        if (
            owner.type === 'tooltip' &&
            owner.children[0] === child &&
            typeof owner.props.text === 'string'
        )
            description = owner.props.text;
        if (owner.type === 'popover' && owner.children[0] === child)
            expanded = owner.props._popupOpen === true;
        child = owner;
        owner = owner.parent;
    }
    let polygon = [
        { x: 0, y: 0 },
        { x: layout.width, y: 0 },
        { x: layout.width, y: layout.height },
        { x: 0, y: layout.height },
    ];
    let clipped = false;
    let ancestor = node.parent;
    while (ancestor) {
        if (
            ancestor.type === 'scrollView' ||
            ancestor === modal ||
            ancestor.type === 'popoverContent' ||
            (clipMedia &&
                ((ancestor.type === 'grid' && typeof ancestor.props.height === 'number') ||
                    ancestor.type === 'carousel'))
        ) {
            const transform = nodeTransform(ancestor);
            const dialog = ancestor === modal;
            const left = dialog ? number(ancestor.props._dialogPanelX, 0) + 12 : 0;
            const headerHeight = dialog && ancestor.props.title != null ? 56 : 0;
            const footerHeight = dialog && ancestor.props.footer !== null ? 56 : 0;
            const top = dialog ? number(ancestor.props._dialogPanelY, 0) + headerHeight : 0;
            const right =
                left +
                Math.max(
                    0,
                    (clipMedia && ancestor.type === 'grid'
                        ? number(ancestor.props._gridWidth, number(ancestor.props.width, 0))
                        : number(
                              ancestor.props.width,
                              dialog ? 420 : ancestor.type === 'carousel' ? 300 : 0,
                          )) - (dialog ? 24 : 0),
                );
            const bottom =
                top +
                Math.max(
                    0,
                    number(
                        ancestor.props.height,
                        dialog ? 240 : ancestor.type === 'carousel' ? 180 : 0,
                    ) - (dialog ? headerHeight + footerHeight : 0),
                );
            const points = polygon.map((point) => {
                const world = transformPoint(point, layout.transform);
                return invertPoint(world.x, world.y, transform);
            });
            if (points.some((point) => point === null) || right <= left || bottom <= top)
                return { ...layout, visible: false };
            let local = points.filter((point): point is Point => point !== null);
            if (
                !local.every(
                    (point) =>
                        point.x >= left && point.x <= right && point.y >= top && point.y <= bottom,
                )
            ) {
                clipped = true;
                local = clipPolygon(local, 'x', left, true);
                local = clipPolygon(local, 'x', right, false);
                local = clipPolygon(local, 'y', top, true);
                local = clipPolygon(local, 'y', bottom, false);
                if (local.length < 3) return { ...layout, visible: false };
                const area = local.reduce((sum, point, index) => {
                    const next = local[(index + 1) % local.length];
                    return sum + point.x * next.y - next.x * point.y;
                }, 0);
                if (Math.abs(area) < 1e-8) return { ...layout, visible: false };
                const pointsInControl = local.map((point) => {
                    const world = transformPoint(point, transform);
                    return invertPoint(world.x, world.y, layout.transform);
                });
                if (pointsInControl.some((point) => point === null))
                    return { ...layout, visible: false };
                polygon = pointsInControl.filter((point): point is Point => point !== null);
            }
        }
        if (ancestor.type === 'dialog' || ancestor.type === 'popoverContent') break;
        ancestor = ancestor.parent;
    }
    return {
        ...layout,
        popupLayer,
        description,
        expanded,
        clipPath: clipped
            ? `polygon(${polygon.map((point) => `${point.x}px ${point.y}px`).join(', ')})`
            : undefined,
    };
}
import {
    isButtonKind,
    isSliderKind,
    isSwitchKind,
    isRadioKind,
    isCheckboxKind,
    isInputKind,
} from '../components/shared';
