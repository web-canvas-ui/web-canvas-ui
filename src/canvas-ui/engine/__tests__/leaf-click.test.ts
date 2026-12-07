import { describe, expect, it, vi } from 'vitest';
import { SceneNode } from '../../scene';
import type { CanvasPointerEvent, ComponentKind } from '../../types';
import { findHit } from '../hit-test';
import {
    advanceGlassButtonHover,
    pointerDown,
    pointerLeave,
    pointerMove,
    pointerUp,
} from '../interaction';
import { EngineState, type EngineCore } from '../state';

function setup(type: ComponentKind, props: Record<string, unknown> = {}) {
    const root = new SceneNode('root');
    const node = new SceneNode(type, { x: 10, y: 10, ...props });
    node.parent = root;
    root.children.push(node);
    const core = { scene: root, pixelRatio: 1, onEvent: vi.fn() } as unknown as EngineCore;
    const state = new EngineState();
    const canvas = {
        width: 200,
        height: 200,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
        setPointerCapture: vi.fn(),
        hasPointerCapture: () => true,
        releasePointerCapture: vi.fn(),
    } as unknown as HTMLCanvasElement;
    const event = (x: number, y: number, pointerId = 1): CanvasPointerEvent => ({
        currentTarget: canvas,
        clientX: x,
        clientY: y,
        pointerId,
        preventDefault: vi.fn(),
    });
    return { root, node, core, state, canvas, event };
}

describe.each([
    ['text', { _textWidth: 40, _textHeight: 20 }],
    ['image', { width: 40, height: 20 }],
    ['icon', { size: 20 }],
] as const)('%s click', (type, size) => {
    it('fires once on a completed click and emits the engine event', () => {
        const onClick = vi.fn();
        const { node, core, state, event } = setup(type, { ...size, onClick });
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(15, 15));
        expect(onClick).toHaveBeenCalledOnce();
        expect(core.onEvent).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click', target: { type, key: null } }),
        );
        expect(node.props.onClick).toBe(onClick);
    });

    it('ignores a cancel, a drag, a different pointer, or a release outside', () => {
        const onClick = vi.fn();
        const { core, state, event } = setup(type, { ...size, onClick });
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(15, 15), true);
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(28, 15));
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(15, 15, 2));
        pointerUp(core, state, event(100, 100));
        expect(onClick).not.toHaveBeenCalled();
    });

    it('does not intercept hits without a callback, or when hidden', () => {
        const { node, core, canvas } = setup(type, size);
        expect(findHit(core, canvas, 15, 15)).toBeNull();
        node.setProps({ onClick: vi.fn(), visible: false });
        expect(findHit(core, canvas, 15, 15)).toBeNull();
    });
});

it('resolves transformed and clipped clickable content and preserves underlying hits', () => {
    const { root, node, core, state, canvas, event } = setup('image', {
        width: 30,
        height: 20,
        scaleX: 2,
        onClick: vi.fn(),
    });
    const grid = new SceneNode('grid', { width: 40, height: 40, _gridWidth: 40 });
    root.children.splice(0, 1, grid);
    grid.parent = root;
    grid.children.push(node);
    node.parent = grid;
    expect(findHit(core, canvas, 30, 15)).toMatchObject({ node, x: 10, y: 5 });
    expect(findHit(core, canvas, 45, 15)).toBeNull();
    pointerDown(core, state, event(30, 15));
    node.setProps({ disabled: true });
    pointerUp(core, state, event(30, 15));
    expect(node.props.onClick).not.toHaveBeenCalled();
});

it('allows a decorative leaf to pass clicks to an underlying control', () => {
    const { root, node, core, canvas } = setup('image', { width: 40, height: 20 });
    const button = new SceneNode('button', { width: 60, height: 40 });
    button.parent = root;
    root.children.unshift(button);
    expect(findHit(core, canvas, 15, 15)?.node).toBe(button);
    node.setProps({ onClick: vi.fn() });
    expect(findHit(core, canvas, 15, 15)?.node).toBe(node);
});

describe('GlassButton interaction', () => {
    it('updates hover state on mouse move and clears it on leave', () => {
        const { node, core, state, event } = setup('glassButton', { onClick: vi.fn() });
        pointerMove(core, state, event(15, 15));
        let overshot = false;
        for (let frame = 0; frame < 100; frame++) {
            advanceGlassButtonHover(state, 16);
            if (Number(node.props._hoverProgress) > 1) overshot = true;
        }
        expect(overshot).toBe(true);
        expect(node.props._hoverProgress).toBe(1);

        pointerMove(core, state, event(180, 180));
        for (let frame = 0; frame < 100; frame++) advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
        pointerMove(core, state, event(15, 15));
        pointerLeave(state, 'mouse');
        for (let frame = 0; frame < 100; frame++) advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
    });

    it('does not set hover state for disabled buttons or touch pointers', () => {
        const { node, core, state, event } = setup('glassButton', {
            disabled: true,
            onClick: vi.fn(),
        });
        pointerMove(core, state, event(15, 15));
        expect(state.hoveredGlassButton).toBeNull();

        node.setProps({ disabled: false });
        pointerMove(core, state, { ...event(15, 15), pointerType: 'touch' });
        expect(state.hoveredGlassButton).toBeNull();
    });

    it('uses button default bounds, press state and completed click behavior', () => {
        const onClick = vi.fn();
        const { node, core, state, canvas, event } = setup('glassButton', { onClick });
        expect(findHit(core, canvas, 120, 45)?.node).toBe(node);
        pointerDown(core, state, event(15, 15));
        expect(node.props.pressed).toBe(true);
        pointerUp(core, state, event(15, 15));
        expect(node.props.pressed).toBe(false);
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('clears press without activation after cancellation, outside release or disabling', () => {
        const onClick = vi.fn();
        const { node, core, state, event } = setup('glassButton', { onClick });
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(15, 15), true);
        expect(node.props.pressed).toBe(false);
        pointerDown(core, state, event(15, 15));
        pointerUp(core, state, event(180, 180));
        expect(node.props.pressed).toBe(false);
        pointerDown(core, state, event(15, 15));
        node.setProps({ disabled: true });
        pointerUp(core, state, event(15, 15));
        pointerDown(core, state, event(15, 15));
        expect(node.props.pressed).toBe(false);
        expect(onClick).not.toHaveBeenCalled();
    });
});
