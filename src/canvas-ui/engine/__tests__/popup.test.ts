import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import React from 'react';
import { h } from 'vue';
import { Button, Popover, PopoverContent, compileChildren } from '../../react/components';
import {
    Button as VueButton,
    Popover as VuePopover,
    PopoverContent as VuePopoverContent,
} from '../../vue/components';
import { compileVueChildren } from '../../vue/compile';
import { createHitSnapshot } from '../hit-test';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    InputLayout,
    VNode,
    WebInputBridge,
} from '../../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
): VNode {
    return { type, key: null, props, children };
}

function setup() {
    const layouts = new Map<string, InputLayout>();
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: (_id, props, layout) => {
            layouts.set(props.placeholder ?? '', layout);
            return () => {};
        },
        update: (_id, props, layout) => {
            layouts.set(props.placeholder ?? '', layout);
        },
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        syncAccessibility: (next) => {
            snapshot = next;
        },
        destroy: vi.fn(),
    };
    const canvas = {
        width: 400,
        height: 300,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
    } as unknown as HTMLCanvasElement;
    const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
    engine.setAccessibilityEnabled(true);
    const pointer = (x: number, y: number): CanvasPointerEvent => ({
        currentTarget: canvas,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        preventDefault: vi.fn(),
    });
    const click = (x: number, y: number) => {
        engine.pointerDown(pointer(x, y));
        engine.pointerUp(pointer(x, y));
    };
    return { engine, layouts, snapshot: () => snapshot, pointer, click };
}

afterEach(() => vi.useRealTimers());

describe('Tooltip and Popover', () => {
    it.each(['tooltip', 'popover'] as const)(
        'omits the %s wrapper guide while retaining the trigger and visible content',
        (type) => {
            const { engine } = setup();
            const trigger = node('button', { width: 90, height: 30, text: 'Open' });
            const content = node('popoverContent', { width: 140, height: 70 });
            engine.update([
                node(type, { x: 30, y: 80, text: 'Help', defaultOpen: true }, [
                    trigger,
                    ...(type === 'popover' ? [content] : []),
                ]),
            ]);
            const popup = engine.scene.children[0].children[1];
            const guides = createHitSnapshot(engine.scene, true).componentGuides ?? [];
            expect(guides.map((guide) => guide.kind)).toEqual(['button', 'popoverContent']);
            expect(guides[0]).toMatchObject({
                width: 90,
                height: 30,
                transform: [1, 0, 0, 1, 30, 80],
            });
            expect(guides[1]).toMatchObject({
                width: popup.props.width,
                height: popup.props.height,
                transform: [1, 0, 0, 1, popup.props._popupX, popup.props._popupY],
            });
            popup.setProps({ visible: false });
            expect(
                createHitSnapshot(engine.scene, true).componentGuides?.map((guide) => guide.kind),
            ).toEqual(['button']);
            engine.destroy();
        },
    );

    it('compiles popup children in React and Vue', () => {
        const react = compileChildren(
            React.createElement(
                Popover,
                null,
                React.createElement(Button, { text: 'Open' }),
                React.createElement(PopoverContent, { width: 100, height: 80 }),
            ),
        );
        const vue = compileVueChildren(
            h(
                VuePopover,
                { 'default-open': true },
                {
                    default: () => [
                        h(VueButton, { text: 'Open' }),
                        h(VuePopoverContent, { width: 100, height: 80 }),
                    ],
                },
            ),
        );
        expect(react[0].children.map((child) => child.type)).toEqual(['button', 'popoverContent']);
        expect(vue[0].children.map((child) => child.type)).toEqual(['button', 'popoverContent']);
        expect(vue[0].props.defaultOpen).toBe(true);
    });

    it('opens a tooltip on hover and focus and closes after leaving', () => {
        vi.useFakeTimers();
        const { engine, pointer, snapshot } = setup();
        engine.update([
            node('tooltip', { x: 20, y: 80, text: 'Helpful text' }, [
                node('button', { width: 100, height: 30, text: 'Help' }),
            ]),
        ]);
        const tooltip = engine.scene.children[0];
        expect(tooltip.props._popupOpen).toBe(false);
        expect(snapshot().controls[0].layout.description).toBe('Helpful text');
        engine.pointerMove(pointer(30, 90));
        expect(tooltip.props._popupOpen).toBe(true);
        expect(tooltip.children[1].props._popupY).toBe(
            80 - 6 - Number(tooltip.children[1].props.height),
        );
        engine.pointerMove(pointer(300, 200));
        vi.advanceTimersByTime(120);
        expect(tooltip.props._popupOpen).toBe(false);
        snapshot().controls[0].focus?.();
        expect(tooltip.props._popupOpen).toBe(true);
        snapshot().controls[0].blur?.();
        vi.advanceTimersByTime(120);
        expect(tooltip.props._popupOpen).toBe(false);
        engine.destroy();
    });

    it('supports click-triggered tooltips and closes them on outside clicks', () => {
        const { engine, pointer, click } = setup();
        const onOpenChange = vi.fn();
        engine.update([
            node(
                'tooltip',
                { x: 20, y: 80, text: 'Helpful text', trigger: 'click', onOpenChange },
                [node('button', { width: 100, height: 30, text: 'Help' })],
            ),
        ]);
        const tooltip = engine.scene.children[0];
        engine.pointerMove(pointer(30, 90));
        expect(tooltip.props._popupOpen).toBe(false);
        click(30, 90);
        expect(tooltip.props._popupOpen).toBe(true);
        expect(onOpenChange).toHaveBeenLastCalledWith(true);
        click(300, 200);
        expect(tooltip.props._popupOpen).toBe(false);
        expect(onOpenChange).toHaveBeenLastCalledWith(false);
        engine.destroy();
    });

    it('opens on click, escapes a ScrollView clip, and routes clicks to its contents', () => {
        const { engine, click, layouts } = setup();
        const onClick = vi.fn();
        const onOpenChange = vi.fn();
        engine.update([
            node('scrollView', { width: 140, height: 90 }, [
                node('popover', { x: 10, y: 60, onOpenChange }, [
                    node('button', { width: 100, height: 20, text: 'Open' }),
                    node('popoverContent', { width: 120, height: 80 }, [
                        node('button', {
                            x: 5,
                            y: 10,
                            width: 70,
                            height: 25,
                            text: 'Action',
                            onClick,
                        }),
                        node('input', {
                            x: 5,
                            y: 45,
                            width: 100,
                            height: 25,
                            placeholder: 'Popup input',
                        }),
                    ]),
                ]),
            ]),
        ]);
        const scroll = engine.scene.children[0];
        const popover = scroll.children[0];
        expect(scroll.props._gridContentHeight).toBe(80);
        click(20, 70);
        expect(onOpenChange).toHaveBeenCalledWith(true);
        expect(popover.props._popupOpen).toBe(true);
        expect(scroll.props._gridContentHeight).toBe(80);
        const content = popover.children[1];
        expect(content.props._popupY).toBe(86);
        expect(layouts.get('Popup input')).toMatchObject({ visible: true, popupLayer: 3 });
        click(Number(content.props._popupX) + 10, 100);
        expect(onClick).toHaveBeenCalledOnce();
        expect(popover.props._popupOpen).toBe(true);
        click(300, 250);
        expect(popover.props._popupOpen).toBe(false);
        expect(layouts.get('Popup input')?.visible).toBe(false);
        engine.destroy();
    });

    it('supports hover popovers and controlled visibility', () => {
        vi.useFakeTimers();
        const { engine, pointer, click } = setup();
        const onOpenChange = vi.fn();
        const tree = (open: boolean) => [
            node('popover', { trigger: 'hover', open, onOpenChange }, [
                node('button', { width: 80, height: 30 }),
                node('popoverContent', { width: 100, height: 50 }),
            ]),
        ];
        engine.update(tree(false));
        engine.pointerMove(pointer(10, 10));
        expect(onOpenChange).toHaveBeenCalledWith(true);
        expect(engine.scene.children[0].props._popupOpen).toBe(false);
        engine.update(tree(true));
        click(10, 10);
        expect(engine.scene.children[0].props._popupOpen).toBe(true);
        engine.pointerMove(pointer(300, 200));
        vi.advanceTimersByTime(120);
        expect(onOpenChange).toHaveBeenLastCalledWith(false);
        engine.destroy();
    });

    it('flips near canvas edges and keeps the popup inside the canvas', () => {
        const { engine } = setup();
        engine.update([
            node('popover', { x: 360, y: 270, defaultOpen: true }, [
                node('button', { width: 30, height: 20 }),
                node('popoverContent', { width: 100, height: 80 }),
            ]),
        ]);
        const content = engine.scene.children[0].children[1];
        expect(content.props._popupX).toBe(300);
        expect(content.props._popupY).toBe(184);
        engine.destroy();
    });

    it('routes clicks to a popup above an open dropdown overlay', () => {
        const { engine, click } = setup();
        const action = vi.fn();
        engine.update([
            node('dropdown', {
                x: 20,
                y: 20,
                width: 140,
                height: 30,
                options: ['First', 'Second'],
            }),
            node('popover', { x: 40, y: 45, defaultOpen: true }, [
                node('button', { width: 80, height: 30 }),
                node('popoverContent', { width: 120, height: 80 }, [
                    node('button', { x: 5, y: 5, width: 80, height: 25, onClick: action }),
                ]),
            ]),
        ]);
        engine.scene.children[0].setProps({ open: true });
        click(35, 91);
        expect(action).toHaveBeenCalledOnce();
        expect(engine.scene.children[0].props.value).toBe('');
        engine.destroy();
    });

    it('keeps an outer hover popover open while the pointer is in a nested popover', () => {
        vi.useFakeTimers();
        const { engine, pointer } = setup();
        engine.update([
            node('popover', { x: 20, y: 20, trigger: 'hover' }, [
                node('button', { width: 100, height: 30 }),
                node('popoverContent', { width: 160, height: 80 }, [
                    node('popover', { x: 10, y: 10, trigger: 'hover' }, [
                        node('button', { width: 80, height: 25 }),
                        node('popoverContent', { width: 100, height: 50 }),
                    ]),
                ]),
            ]),
        ]);
        const outer = engine.scene.children[0];
        engine.pointerMove(pointer(30, 30));
        const inner = outer.children[1].children[0];
        const outerContent = outer.children[1];
        engine.pointerMove(
            pointer(
                Number(outerContent.props._popupX) + 20,
                Number(outerContent.props._popupY) + 20,
            ),
        );
        expect(inner.props._popupOpen).toBe(true);
        const innerContent = inner.children[1];
        engine.pointerMove(
            pointer(
                Number(innerContent.props._popupX) + 10,
                Number(innerContent.props._popupY) + 10,
            ),
        );
        vi.advanceTimersByTime(150);
        expect(outer.props._popupOpen).toBe(true);
        expect(inner.props._popupOpen).toBe(true);
        engine.destroy();
    });

    it('hides an open popup when its trigger is scrolled out and restores it when visible again', () => {
        const { engine, layouts } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [
                node('popover', { y: 60, defaultOpen: true }, [
                    node('button', { width: 100, height: 30 }),
                    node('popoverContent', { width: 120, height: 80 }, [
                        node('input', { placeholder: 'Floating input' }),
                    ]),
                ]),
            ]),
        ]);
        const scroll = engine.scene.children[0];
        const content = scroll.children[0].children[1];
        expect(layouts.get('Floating input')?.visible).toBe(true);
        const wheel = (deltaY: number) =>
            engine.wheel({
                currentTarget: {
                    width: 400,
                    height: 300,
                    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
                } as HTMLCanvasElement,
                clientX: 190,
                clientY: 90,
                deltaY,
                preventDefault: vi.fn(),
            });
        wheel(180);
        expect(content.props.visible).toBe(false);
        expect(layouts.get('Floating input')?.visible).toBe(false);
        wheel(-180);
        expect(content.props.visible).toBe(true);
        expect(layouts.get('Floating input')?.visible).toBe(true);
        engine.destroy();
    });

    it('rejects malformed popup content and unsupported triggers', () => {
        const { engine } = setup();
        expect(() => engine.update([node('popoverContent', { width: 100, height: 50 })])).toThrow(
            'inside <Popover>',
        );
        expect(() => engine.update([node('tooltip', { text: 'Hint' })])).toThrow('one trigger');
        expect(() =>
            engine.update([
                node('popover', { trigger: 'invalid' }, [
                    node('button'),
                    node('popoverContent', { width: 100, height: 50 }),
                ]),
            ]),
        ).toThrow('trigger');
        expect(() =>
            engine.update([
                node('tooltip', { text: 'Hint', trigger: 'invalid' }, [node('button')]),
            ]),
        ).toThrow('trigger');
        engine.destroy();
    });
});
