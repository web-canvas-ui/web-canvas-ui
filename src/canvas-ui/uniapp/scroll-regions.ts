import { number } from '../components/draw-utils';
import { isSliderKind } from '../components/shared';
import { menuMetrics } from '../components/Menu/logic';
import type { MenuDrawProps } from '../components/Menu';
import { accessibilityId } from '../engine/accessibility';
import { activeDialog, controlSize, textControlLayout } from '../engine/nodes';
import { nodeTransform } from '../engine/transform';
import type { SceneNode } from '../scene';
import type { InputLayout } from '../types';

export interface UniScrollRegion {
    id: string;
    layout: InputLayout;
}

export function uniScrollRegions(scene: SceneNode, touchEnabled = true): UniScrollRegion[] {
    const regions: UniScrollRegion[] = [];
    const modal = activeDialog(scene);
    scene.traverse((node) => {
        let height: number;
        let width: number;
        let id: string;
        if (isSliderKind(node.type)) {
            if (!touchEnabled || node.props.disabled === true) return;
            ({ width, height } = controlSize(node));
            if (width <= 0 || height <= 0) return;
            id = accessibilityId(node);
        } else if (node.type === 'carousel') {
            if (!touchEnabled) return;
            if (
                node.props.vertical !== true ||
                node.children.filter((child) => child.type === 'carouselItem').length < 2 ||
                typeof node.props._stateKey !== 'string'
            )
                return;
            width = number(node.props.width, 300);
            height = number(node.props.height, 180);
            id = `carousel:${node.props._stateKey}`;
        } else if (node.type === 'menu') {
            if (!touchEnabled) return;
            if (node.props.disabled === true || typeof node.props._menuStateKey !== 'string')
                return;
            const metrics = menuMetrics(node.props as unknown as MenuDrawProps);
            if (metrics.maxScroll <= 0) return;
            ({ width, height } = metrics);
            id = `menu:${node.props._menuStateKey}`;
        } else if (node.type === 'grid' || node.type === 'scrollView') {
            if (!touchEnabled) return;
            height = number(node.props.height, 0);
            width = number(node.props._gridWidth, number(node.props.width, 0));
            if (
                height <= 0 ||
                width <= 0 ||
                number(node.props._gridContentHeight, height) <= height ||
                typeof node.props._gridStateKey !== 'string'
            )
                return;
            id = node.props._gridStateKey;
        } else return;
        const layout = textControlLayout(
            node,
            { width, height, transform: nodeTransform(node), visible: true },
            modal,
            true,
        );
        if (layout.visible) regions.push({ id, layout });
    });
    return regions;
}
