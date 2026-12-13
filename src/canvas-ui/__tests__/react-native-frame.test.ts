import React from 'react';
import { describe, expect, it } from 'vitest';
import { Group, Rect } from '../react-native/components';
import { compileChildren } from '../react-native/components/shared';
import { NativeFrameScene } from '../react-native/frame';

describe('React Native frame scene', () => {
    it('applies keyed overrides across reorders and clears them on removal', () => {
        const scene = new NativeFrameScene();
        const tree = (keys: string[], x = 1) =>
            React.createElement(
                Group,
                { key: 'group', x: 10 },
                keys.map((key) => React.createElement(Rect, { key, x, width: 10, height: 10 })),
            );
        scene.prepare(tree(['one', 'two']));
        const frame = scene.context(16, null);
        expect(frame.getNode('group')?.children).toHaveLength(2);
        expect(frame.setNodeTransform('one', { x: 8, visible: false })).toBe(true);
        expect(scene.hasOverrides()).toBe(true);
        expect(frame.getNode('one')?.props.x).toBe(8);
        expect(scene.consumeChanges()).toEqual({ changed: true, redraw: false });
        const reordered = compileChildren(scene.prepare(tree(['two', 'one'], 3)));
        expect(reordered.find((node) => node.hidden && node.props.x === 18)).toBeDefined();
        expect(frame.clearNodeTransform('one')).toBe(true);
        expect(scene.hasOverrides()).toBe(false);
        expect(compileChildren(scene.prepare(tree(['one'], 3)))[0].props.x).toBe(13);
        frame.setNodeTransform('one', { x: 12 });
        scene.prepare(tree([]));
        expect(frame.getNode('one')).toBeUndefined();
        expect(compileChildren(scene.prepare(tree(['one'], 5)))[0].props.x).toBe(15);
    });

    it('batches updates, preserves explicit overrides, and requests redraw separately', () => {
        const scene = new NativeFrameScene();
        const tree = (x: number) => React.createElement(Rect, { key: 'box', x });
        scene.prepare(tree(4));
        const frame = scene.context(0, null);
        expect(frame.setNodeTransform('missing', { x: 1 })).toBe(false);
        expect(frame.clearNodeTransform('missing')).toBe(false);
        frame.setNodeTransforms({ box: { x: 4, rotation: 0 } });
        expect(scene.consumeChanges()).toEqual({ changed: true, redraw: false });
        scene.prepare(tree(9));
        expect(frame.getNode('box')?.props.x).toBe(4);
        frame.requestRender();
        expect(scene.consumeChanges()).toEqual({ changed: false, redraw: true });
        expect(scene.consumeChanges()).toEqual({ changed: false, redraw: false });
    });
});
