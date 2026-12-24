import { describe, expect, it, vi } from 'vitest';
import { SceneNode } from '../../scene';
import type { CanvasPointerEvent, ComponentKind } from '../../types';
import { findHit } from '../hit-test';
import {
    advanceGlassButtonHover,
    advanceGlassTabs,
    advanceGlassSwitches,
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

describe.each([
    ['switch', 40, true],
    ['glassSwitch', 40, true],
    ['radio', 65, 'B'],
    ['glassRadio', 65, 'B'],
    ['checkbox', 65, ['A', 'B']],
    ['glassCheckbox', 65, ['A', 'B']],
    ['slider', 80, 50],
    ['glassSlider', 80, 50],
] as const)('scaled %s interaction', (type, localX, expected) => {
    it('maps the rendered position back to the control before changing its value', () => {
        const changed = vi.fn();
        const { node, core, state, canvas, event } = setup(type, {
            scaleX: 2,
            scaleY: 1.5,
            options: ['A', 'B'],
            value: type.includes('Checkbox') || type === 'checkbox' ? ['A'] : 'A',
            checked: false,
            onChange: changed,
        });
        const x = 10 + localX * 2;
        const y = 10 + 14 * 1.5;
        expect(findHit(core, canvas, x, y)).toMatchObject({ node, x: localX, y: 14 });
        pointerDown(core, state, event(x, y));
        expect(changed).toHaveBeenCalledExactlyOnceWith(expected);
    });
});

describe.each(['slider', 'glassSlider'] as const)('%s controlled dragging', (type) => {
    it.each(['touchDragEnabled'] as const)(
        'keeps touch taps but disables touch dragging with %s',
        (option) => {
            const changed = vi.fn();
            const { node, core, state, event } = setup(type, { value: 0, onChange: changed });
            const touch = (x: number) => ({
                ...event(x, 26),
                pointerType: 'touch',
                [option]: false,
            });
            pointerDown(core, state, touch(58));
            const value = node.props.value;
            const calls = changed.mock.calls.length;
            expect(calls).toBeGreaterThan(0);
            expect(state.activeSlider).toBeNull();
            pointerMove(core, state, touch(126));
            pointerUp(core, state, touch(126));
            expect(node.props.value).toBe(value);
            expect(changed).toHaveBeenCalledTimes(calls);

            pointerDown(core, state, {
                ...event(58, 26),
                pointerType: 'mouse',
                [option]: false,
            });
            pointerMove(core, state, {
                ...event(126, 26),
                pointerType: 'mouse',
                [option]: false,
            });
            pointerUp(core, state, {
                ...event(126, 26),
                pointerType: 'mouse',
                [option]: false,
            });
            expect(node.props.value).not.toBe(value);
        },
    );

    it('keeps the latest pointer value across stale updates and accepts updates after release', () => {
        const changed = vi.fn();
        const { root, node, core, state, event } = setup(type, { value: 0, onChange: changed });
        const update = (value: number, extra: Record<string, unknown> = {}) =>
            root.syncChildren(
                [
                    {
                        type,
                        key: null,
                        props: { x: 10, y: 10, value, onChange: changed, ...extra },
                        children: [],
                    },
                ],
                () => {},
            );

        pointerDown(core, state, event(18, 26));
        pointerMove(core, state, event(90, 26));
        expect(node.props.value).toBe(50);
        update(10);
        expect(node.props.value).toBe(50);
        pointerMove(core, state, event(126, 26));
        expect(node.props.value).toBe(75);
        update(50);
        expect(node.props.value).toBe(75);

        pointerUp(core, state, event(126, 26));
        expect(node.props._dragging).toBe(false);
        update(20);
        expect(node.props.value).toBe(20);
        expect(changed.mock.calls.map(([value]) => value)).toEqual([50, 75]);
    });

    it('preserves button touch clicks when touch dragging is disabled', () => {
        const onClick = vi.fn();
        const { core, state, event } = setup('button', { width: 80, height: 40, onClick });
        const touch = { ...event(20, 20), pointerType: 'touch', touchDragEnabled: false };
        pointerDown(core, state, touch);
        pointerUp(core, state, touch);
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('accepts changed range constraints and disabled updates during a drag', () => {
        const { root, node, core, state, event } = setup(type, { value: 0 });
        pointerDown(core, state, event(90, 26));
        root.syncChildren(
            [{ type, key: null, props: { x: 10, y: 10, max: 20, value: 10 }, children: [] }],
            () => {},
        );
        expect(node.props.value).toBe(10);
        root.syncChildren(
            [{ type, key: null, props: { x: 10, y: 10, disabled: true, value: 5 }, children: [] }],
            () => {},
        );
        pointerMove(core, state, event(126, 26));
        expect(node.props.value).toBe(5);
        expect(node.props._dragging).toBe(false);
        pointerUp(core, state, event(126, 26), true);
        expect(state.activeSlider).toBeNull();
    });
});

it('hits a button through nested rotation, nonuniform scaling, CSS size and pixel ratio', () => {
    const onClick = vi.fn();
    const { root, node, core, state, canvas, event } = setup('button', {
        width: 80,
        height: 30,
        scaleX: 2,
        scaleY: 1.5,
        onClick,
    });
    const group = new SceneNode('group', {
        x: 100,
        y: 20,
        rotation: Math.PI / 2,
        scaleX: 1.5,
        scaleY: 0.75,
    });
    root.children.splice(0, 1, group);
    group.parent = root;
    group.children.push(node);
    node.parent = group;
    canvas.width = 400;
    canvas.height = 400;
    canvas.getBoundingClientRect = () =>
        ({ left: 50, top: 25, width: 200, height: 200 }) as DOMRect;
    core.pixelRatio = 2;
    const x = 50 + 81.25;
    const y = 25 + 95;
    const hit = findHit(core, canvas, x, y);
    expect(hit?.node).toBe(node);
    expect(hit?.x).toBeCloseTo(20);
    expect(hit?.y).toBeCloseTo(10);
    pointerDown(core, state, event(x, y));
    pointerUp(core, state, event(x, y));
    expect(onClick).toHaveBeenCalledOnce();
});

describe('GlassTabs interaction', () => {
    const options = ['Day', 'Week', { label: 'Month', value: 'month', disabled: true }];

    it('uses the GlassButton spring while dragging, but not while hovering', () => {
        const { node, core, state, event } = setup('glassTabs', {
            width: 180,
            height: 40,
            options,
            value: 'Day',
        });
        pointerMove(core, state, event(20, 20));
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBeUndefined();
        pointerDown(core, state, event(20, 20));
        pointerMove(core, state, event(90, 20));
        let overshot = false;
        for (let frame = 0; frame < 100; frame++) {
            advanceGlassButtonHover(state, 16);
            if (Number(node.props._hoverProgress) > 1) overshot = true;
        }
        expect(overshot).toBe(true);
        expect(node.props._hoverProgress).toBe(1);
        pointerUp(core, state, event(90, 20));
        for (let frame = 0; frame < 100; frame++) advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
        pointerDown(core, state, { ...event(90, 20), pointerType: 'touch' });
        state.reducedMotion = true;
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(1);
        pointerUp(core, state, { ...event(90, 20), pointerType: 'touch' }, true);
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
    });
});

describe('GlassSwitch interaction', () => {
    it('toggles with pointer input and animates the thumb and hover', () => {
        const changed = vi.fn();
        const { node, core, state, event } = setup('glassSwitch', {
            checked: false,
            _glassPosition: 0,
            onChange: changed,
        });
        pointerMove(core, state, event(15, 15));
        advanceGlassButtonHover(state, 16);
        expect(Number(node.props._hoverProgress)).toBeGreaterThan(0);
        pointerDown(core, state, event(15, 15));
        expect(changed).toHaveBeenCalledExactlyOnceWith(true);
        advanceGlassSwitches(core, state, 16);
        expect(Number(node.props._glassPosition)).toBeGreaterThan(0);
        expect(Number(node.props._glassPosition)).toBeLessThan(1);
        for (let frame = 0; frame < 100; frame++) advanceGlassSwitches(core, state, 16);
        expect(node.props._glassPosition).toBe(1);
        node.setProps({ disabled: true });
        pointerDown(core, state, event(15, 15));
        expect(changed).toHaveBeenCalledOnce();
    });

    it('preserves animation across reconciliation and respects reduced motion', () => {
        const { root, core, state } = setup('glassSwitch', { checked: false });
        root.syncChildren(
            [{ type: 'glassSwitch', key: 'switch', props: { checked: false }, children: [] }],
            () => {},
        );
        const node = root.children[0];
        root.syncChildren(
            [{ type: 'glassSwitch', key: 'switch', props: { checked: true }, children: [] }],
            () => {},
        );
        expect(node.props._glassPosition).toBe(0);
        advanceGlassSwitches(core, state, 16);
        expect(Number(node.props._glassPosition)).toBeGreaterThan(0);
        state.reducedMotion = true;
        advanceGlassSwitches(core, state, 16);
        expect(node.props._glassPosition).toBe(1);
    });
});

describe.each([
    ['glassRadio', 'A', 'B'],
    ['glassCheckbox', ['A'], ['A', 'B']],
] as const)('%s interaction', (type, initial, expected) => {
    it('selects enabled options, ignores disabled options, and limits hover to one option', () => {
        const changed = vi.fn();
        const { node, core, state, event } = setup(type, {
            options: ['A', 'B', { label: 'C', value: 'C', disabled: true }],
            value: initial,
            onChange: changed,
        });
        pointerMove(core, state, event(15, 20));
        advanceGlassButtonHover(state, 16);
        expect(node.props._glassHoverIndex).toBe(0);
        expect(Number(node.props._hoverProgress)).toBeGreaterThan(0);
        pointerMove(core, state, event(70, 20));
        expect(node.props._glassHoverIndex).toBe(1);
        pointerDown(core, state, event(70, 20));
        expect(changed).toHaveBeenCalledExactlyOnceWith(expected);
        pointerMove(core, state, event(130, 20));
        pointerDown(core, state, event(130, 20));
        expect(changed).toHaveBeenCalledOnce();
        state.reducedMotion = true;
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
    });
});

describe('GlassSlider interaction', () => {
    it('preserves the hover spring and pointer value during drag reconciliation', () => {
        const root = new SceneNode('root');
        const descriptor = (value: number) => ({
            type: 'glassSlider' as const,
            key: 'volume',
            props: { value },
            children: [],
        });
        root.syncChildren([descriptor(20)], () => {});
        const slider = root.children[0];
        slider.setProps({
            _hoverProgress: 0.5,
            _hoverVelocity: 1,
            _dragging: true,
            _dragProgress: 0.4,
            _dragVelocity: 2,
        });
        root.syncChildren([descriptor(30)], () => {});
        expect(root.children[0]).toBe(slider);
        expect(slider.props).toMatchObject({
            value: 20,
            _hoverProgress: 0.5,
            _hoverVelocity: 1,
            _dragging: true,
            _dragProgress: 0.4,
            _dragVelocity: 2,
        });
    });

    it('smoothly expands while dragging and contracts on release or cancellation', () => {
        const { node, core, state, event } = setup('glassSlider', { value: 50 });
        pointerDown(core, state, event(90, 26));
        expect(node.props._dragProgress).toBeUndefined();
        advanceGlassButtonHover(state, 16);
        expect(Number(node.props._dragProgress)).toBeGreaterThan(0);
        expect(Number(node.props._dragProgress)).toBeLessThan(1);
        for (let frame = 0; frame < 100; frame++) advanceGlassButtonHover(state, 16);
        expect(node.props._dragProgress).toBe(1);
        pointerUp(core, state, event(90, 26), true);
        expect(node.props._dragProgress).toBe(1);
        advanceGlassButtonHover(state, 16);
        expect(Number(node.props._dragProgress)).toBeGreaterThan(0);
        expect(Number(node.props._dragProgress)).toBeLessThan(1);
        for (let frame = 0; frame < 100; frame++) advanceGlassButtonHover(state, 16);
        expect(node.props._dragProgress).toBe(0);
        state.reducedMotion = true;
        pointerDown(core, state, event(90, 26));
        advanceGlassButtonHover(state, 16);
        expect(node.props._dragProgress).toBe(1);
        pointerUp(core, state, event(90, 26));
        advanceGlassButtonHover(state, 16);
        expect(node.props._dragProgress).toBe(0);
    });

    it('updates with pointer drag and quantizes using the slider step', () => {
        const onChange = vi.fn();
        const { node, core, state, event } = setup('glassSlider', {
            width: 160,
            height: 32,
            min: 0,
            max: 100,
            step: 10,
            value: 50,
            onChange,
        });
        pointerDown(core, state, event(18, 26));
        expect(node.props.value).toBe(0);
        expect(node.props._dragging).toBe(true);
        pointerMove(core, state, event(126, 26));
        expect(node.props.value).toBe(80);
        pointerUp(core, state, event(126, 26));
        expect(node.props._dragging).toBe(false);
        expect(onChange.mock.calls.map(([value]) => value)).toEqual([0, 80]);
        pointerDown(core, state, { ...event(126, 26), pointerType: 'touch' });
        expect(node.props._dragging).toBe(true);
        pointerUp(core, state, { ...event(126, 26), pointerType: 'touch' }, true);
        expect(node.props._dragging).toBe(false);
        pointerDown(core, state, event(126, 26));
        node.setProps({ disabled: true });
        pointerMove(core, state, event(162, 26));
        expect(node.props._dragging).toBe(false);
        expect(node.props.value).toBe(80);
        pointerUp(core, state, event(162, 26));
        pointerDown(core, state, event(162, 26));
        expect(node.props.value).toBe(80);
    });

    it('animates only the hovered thumb and honors reduced motion and touch', () => {
        const { node, core, state, event } = setup('glassSlider', { value: 50 });
        pointerMove(core, state, event(30, 26));
        expect(state.hoveredGlassButton).toBeNull();
        pointerMove(core, state, event(90, 26));
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBeGreaterThan(0);
        state.reducedMotion = true;
        pointerLeave(state, 'mouse');
        advanceGlassButtonHover(state, 16);
        expect(node.props._hoverProgress).toBe(0);
        pointerMove(core, state, { ...event(90, 26), pointerType: 'touch' });
        expect(state.hoveredGlassButton).toBeNull();
    });
});

describe('GlassTabs selection', () => {
    const options = ['Day', 'Week', { label: 'Month', value: 'month', disabled: true }];
    it('ignores a disabled web touch drag but still accepts a tap', () => {
        const onChange = vi.fn();
        const { node, core, state, event } = setup('glassTabs', {
            width: 180,
            height: 40,
            options,
            value: 'Day',
            onChange,
        });
        const touch = (x: number) => ({
            ...event(x, 20),
            pointerType: 'touch',
            touchDragEnabled: false,
        });
        pointerDown(core, state, touch(20));
        pointerMove(core, state, touch(90));
        pointerUp(core, state, touch(90));
        expect(node.props.value).toBe('Day');
        expect(onChange).not.toHaveBeenCalled();
        pointerDown(core, state, touch(90));
        pointerUp(core, state, touch(90));
        expect(onChange).toHaveBeenCalledExactlyOnceWith('Week');
    });

    it('commits click and drag selections, but not disabled options or cancelled gestures', () => {
        const onChange = vi.fn();
        const { node, core, state, event } = setup('glassTabs', {
            width: 180,
            height: 40,
            options,
            value: 'Day',
            onChange,
        });
        advanceGlassTabs(core, state, 16);
        pointerDown(core, state, { ...event(20, 20), pointerType: 'mouse' });
        expect(node.props._glassDragPosition).toBeDefined();
        pointerMove(core, state, { ...event(90, 20), pointerType: 'mouse' });
        expect(node.props._glassDragPosition).toBeGreaterThan(0);
        pointerUp(core, state, { ...event(90, 20), pointerType: 'mouse' });
        expect(node.props.value).toBe('Week');
        expect(onChange).toHaveBeenCalledExactlyOnceWith('Week');
        pointerDown(core, state, event(150, 20));
        pointerUp(core, state, event(150, 20));
        pointerDown(core, state, event(20, 20));
        pointerMove(core, state, event(90, 20));
        pointerUp(core, state, event(20, 20), true);
        expect(node.props.value).toBe('Week');
        expect(node.props._glassDragPosition).toBeUndefined();
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('keeps controlled values unchanged and animates external updates with reduced-motion support', () => {
        const onChange = vi.fn();
        const { node, core, state, event } = setup('glassTabs', {
            width: 180,
            height: 40,
            options,
            value: 'Day',
            _controlledValue: true,
            onChange,
        });
        advanceGlassTabs(core, state, 16);
        pointerDown(core, state, event(90, 20));
        pointerUp(core, state, event(90, 20));
        expect(node.props.value).toBe('Day');
        expect(onChange).toHaveBeenCalledExactlyOnceWith('Week');
        node.setProps({ value: 'Week' });
        advanceGlassTabs(core, state, 16);
        expect(Number(node.props._glassPosition)).toBeGreaterThan(0);
        expect(Number(node.props._glassPosition)).toBeLessThan(1);
        state.reducedMotion = true;
        advanceGlassTabs(core, state, 16);
        expect(node.props._glassPosition).toBe(1);
        expect(node.props._glassVelocity).toBe(0);
    });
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
