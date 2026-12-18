import { number } from '../components/draw-utils';
import { circleProgressGeometry } from '../components/Progress/logic';
import { IDENTITY_TRANSFORM, type Transform } from '../types';
import type { SceneNode } from '../scene';
import { controlSize } from './nodes';
import type { EngineState } from './state';
import { multiplyTransform } from './transform';

export function sceneNodeBox(
    node: SceneNode,
): { x: number; y: number; width: number; height: number } | null {
    const props = node.props;
    if (node.type === 'circle') {
        const radius =
            number(props.radius, 10) + (props.stroke ? number(props.strokeWidth, 1) / 2 : 0);
        return { x: -radius, y: -radius, width: radius * 2, height: radius * 2 };
    }
    if (
        node.type === 'root' ||
        node.type === 'group' ||
        node.type === 'form' ||
        node.type === 'formItem' ||
        node.type === 'tooltip' ||
        node.type === 'popover' ||
        node.type === 'collapse' ||
        node.type === 'carouselItem' ||
        node.type === 'tabItem' ||
        (node.type === 'grid' && typeof props.height !== 'number')
    )
        return null;
    if (node.type === 'gridItem')
        return props.backgroundColor
            ? {
                  x: 0,
                  y: 0,
                  width: number(props._gridItemWidth, 0),
                  height: number(props._gridItemHeight, 0),
              }
            : null;
    if (node.type === 'collapseItem')
        return {
            x: 0,
            y: 0,
            width: number(props._collapseWidth, 300),
            height:
                number(props._collapseHeaderHeight, 40) +
                (props._expanded ? number(props._collapseBodyHeight, 100) : 0),
        };
    if (node.type === 'rect') {
        const stroke = props.stroke ? number(props.strokeWidth, 1) / 2 : 0;
        return {
            x: -stroke,
            y: -stroke,
            width: number(props.width, 100) + stroke * 2,
            height: number(props.height, 40) + stroke * 2,
        };
    }
    if (node.type === 'progress' && props.type === 'circle') {
        const { width, height } = circleProgressGeometry(props);
        return { x: 0, y: 0, width, height };
    }
    if (node.type === 'progress')
        return { x: 0, y: 0, width: number(props.width, 200), height: number(props.height, 12) };
    if (node.type === 'stack')
        return {
            x: 0,
            y: 0,
            width: number(props._stackWidth, 0),
            height: number(props._stackHeight, 0),
        };
    if (node.type === 'flex')
        return {
            x: 0,
            y: 0,
            width: number(props._flexWidth, 0),
            height: number(props._flexHeight, 0),
        };
    if (node.type === 'grid')
        return {
            x: 0,
            y: 0,
            width: number(props._gridWidth, 0),
            height: number(props.height, 0),
        };
    if (node.type === 'scrollView' || node.type === 'tabs' || node.type === 'carousel')
        return {
            x: 0,
            y: 0,
            width: number(props.width, 300),
            height: number(props.height, node.type === 'carousel' ? 180 : 200),
        };
    const size = controlSize(node);
    return { x: 0, y: 0, ...size };
}

function contentBottom(node: SceneNode, parent: Transform, baseY?: number): number {
    if (node.props.visible === false || node.type === 'dialog' || node.type === 'popoverContent')
        return 0;
    const transform = multiplyTransform(
        parent,
        baseY === undefined ? node.props : { ...node.props, y: baseY },
    );
    const bounds = sceneNodeBox(node);
    let bottom = 0;
    if (bounds) {
        const [, b, , d, , f] = transform;
        const x1 = bounds.x;
        const x2 = bounds.x + bounds.width;
        const y1 = bounds.y;
        const y2 = bounds.y + bounds.height;
        bottom = Math.max(
            b * x1 + d * y1 + f,
            b * x2 + d * y1 + f,
            b * x1 + d * y2 + f,
            b * x2 + d * y2 + f,
        );
    }
    if (
        node.type !== 'scrollView' &&
        node.type !== 'carousel' &&
        node.type !== 'tabs' &&
        !(node.type === 'grid' && typeof node.props.height === 'number')
    ) {
        for (const child of node.children)
            bottom = Math.max(bottom, contentBottom(child, transform));
    }
    return bottom;
}

export function updateScrollViews(root: SceneNode, state: EngineState): boolean {
    let changed = false;
    const visit = (node: SceneNode) => {
        node.children.forEach(visit);
        if (node.type !== 'scrollView') return;
        const key = String(node.props._gridStateKey);
        const height = number(node.props.height, 0);
        let contentHeight = number(node.props.contentHeight, 0);
        if (node.props.contentHeight === undefined) {
            for (const child of node.children)
                contentHeight = Math.max(
                    contentHeight,
                    contentBottom(
                        child,
                        IDENTITY_TRANSFORM,
                        number(child.props._gridBaseY, number(child.props.y, 0)),
                    ),
                );
        }
        const scrollTop = Math.max(
            0,
            Math.min(contentHeight - height, state.scrollViewPositions.get(key) ?? 0),
        );
        if (
            node.props._gridContentHeight !== contentHeight ||
            node.props._scrollTop !== scrollTop
        ) {
            node.setProps({ _gridContentHeight: contentHeight, _scrollTop: scrollTop });
            changed = true;
        }
        state.scrollViewPositions.set(key, scrollTop);
        for (const child of node.children) {
            const y = number(child.props._gridBaseY, number(child.props.y, 0)) - scrollTop;
            if (child.props.y !== y) {
                child.setProps({ y });
                changed = true;
            }
        }
    };
    visit(root);
    return changed;
}
