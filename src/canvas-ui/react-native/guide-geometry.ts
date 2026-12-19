import { number } from '../components/draw-utils';
import { componentGuideSize } from '../engine/hit-test';
import { SceneNode } from '../scene';
import type { NativeCanvasFrame, NativeCanvasNode, NativeClip } from './scene';
import type { Transform } from '../types';

export interface NativeGuideBounds {
    key: string;
    x: number;
    y: number;
    width: number;
    height: number;
    transform?: Transform;
    clip?: NativeClip;
}

export function nativeGuideBounds(
    nodes: readonly NativeCanvasNode[],
    frame?: Pick<NativeCanvasFrame, 'textLayers' | 'images'>,
    mediaSizes: Readonly<Record<string, { width: number; height: number }>> = {},
): NativeGuideBounds[] {
    const textLayers = new Map(frame?.textLayers.map((item) => [item.key, item]));
    const images = new Map(frame?.images.map((item) => [item.key, item]));
    return nodes.flatMap((node) => {
        if (node.hidden || node.props.visible === false || node.transformedGroup) return [];
        const text = node.type === 'text' ? textLayers.get(node.key) : undefined;
        const image = node.type === 'image' ? images.get(node.key) : undefined;
        if (node.type === 'image' && frame && !image) return [];
        const media = mediaSizes[node.key];
        const props = {
            ...node.props,
            ...(text ? { _textWidth: text.width, _textHeight: text.height } : {}),
            ...(image ? { width: image.width, height: image.height } : {}),
            ...(media && (node.type === 'video' || node.type === 'upload') ? media : {}),
        };
        const scene = new SceneNode(node.type, props);
        for (const child of node.children ?? [])
            scene.children.push(new SceneNode(child.type, child.props));
        const size = componentGuideSize(scene);
        if (
            !size ||
            ![size.x, size.y, size.width, size.height].every(Number.isFinite) ||
            size.width <= 0 ||
            size.height <= 0
        )
            return [];
        return [
            {
                key: node.key,
                x: number(node.props.x, 0) + size.x,
                y: number(node.props.y, 0) + size.y,
                width: size.width,
                height: size.height,
                transform: node.transform,
                clip: node.clip,
            },
        ];
    });
}
