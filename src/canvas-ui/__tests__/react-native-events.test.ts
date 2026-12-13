import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, Carousel, CarouselItem } from '../react-native/components';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';
import { hitNativeCanvas, NativeEventSequence } from '../react-native/events';
import { NativeFrameScene } from '../react-native/frame';
import { createNativeCanvasFrame } from '../react-native/scene';
import { nativeTransform } from '../react-native/transform';

describe('React Native Canvas events', () => {
    it('resolves keyed targets and local coordinates in clipped carousel content', () => {
        const scene = new NativeFrameScene();
        const tree = React.createElement(
            Carousel,
            {
                key: 'carousel',
                x: 20,
                y: 30,
                width: 100,
                height: 60,
                autoplay: false,
                showArrows: false,
                showDots: false,
            },
            React.createElement(
                CarouselItem,
                { key: 'slide' },
                React.createElement(Button, { key: 'button', x: 80, y: 10, width: 40, height: 20 }),
            ),
        );
        const nodes = expandNativeComposites(
            compileChildren(scene.prepare(tree, true)),
            new Map(),
            vi.fn(),
        ).nodes;
        const frame = createNativeCanvasFrame(nodes, 200, 150);
        const hit = hitNativeCanvas(nodes, frame, 110, 45);
        expect(hit).toMatchObject({
            target: { type: 'button', key: 'button' },
            localX: 10,
            localY: 5,
        });
        expect(hitNativeCanvas(nodes, frame, 130, 45)).toBeNull();
        expect(hitNativeCanvas(nodes, frame, 30, 50)).toMatchObject({
            target: { type: 'carousel', key: 'carousel' },
            localX: 10,
            localY: 20,
        });
    });

    it('emits click only for a matching target without excessive movement or cancellation', () => {
        const sequence = new NativeEventSequence();
        const emit = vi.fn();
        const target = { type: 'button' as const, key: 'button', identity: 'one' };
        const hit = { target, localX: 2, localY: 3 };
        sequence.pointer('pointerdown', 1, 10, 10, hit, emit);
        sequence.pointer('pointerup', 1, 15, 10, hit, emit);
        expect(emit.mock.calls.map(([event]) => event.type)).toEqual([
            'pointerdown',
            'pointerup',
            'click',
        ]);
        emit.mockClear();
        sequence.pointer('pointerdown', 1, 10, 10, hit, emit);
        sequence.pointer('pointermove', 1, 25, 10, hit, emit);
        sequence.pointer('pointerup', 1, 10, 10, hit, emit);
        sequence.pointer('pointerdown', 2, 10, 10, hit, emit);
        sequence.pointer('pointercancel', 2, 10, 10, hit, emit);
        expect(emit.mock.calls.some(([event]) => event.type === 'click')).toBe(false);
    });

    it('resolves transformed coordinates and does not click after changing targets', () => {
        const scene = new NativeFrameScene();
        const nodes = compileChildren(
            scene.prepare(React.createElement(Button, { key: 'one', x: 10, y: 20 }), true),
        );
        nodes[0].transform = nativeTransform(10, 20, 0, 2, 2);
        const frame = createNativeCanvasFrame(nodes, 300, 200);
        const hit = hitNativeCanvas(nodes, frame, 30, 40);
        expect(hit).toMatchObject({
            target: { type: 'button', key: 'one' },
            localX: 10,
            localY: 10,
        });
        const emit = vi.fn();
        const sequence = new NativeEventSequence();
        sequence.pointer('pointerdown', 1, 30, 40, hit, emit);
        sequence.pointer('pointerup', 1, 30, 40, null, emit);
        expect(emit.mock.calls.some(([event]) => event.type === 'click')).toBe(false);
    });
});
