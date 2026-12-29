import React from 'react';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import {
    Button,
    Flex,
    GlassButton,
    GlassTabs,
    GlassCard,
    GlassSlider,
    GlassSwitch,
    GlassRadio,
    GlassCheckbox,
    GlassInput,
    Input,
    Stack,
    compileChildren,
} from '../react/components';
import {
    Button as VueButton,
    Flex as VueFlex,
    GlassButton as VueGlassButton,
    GlassTabs as VueGlassTabs,
    GlassCard as VueGlassCard,
    GlassSlider as VueGlassSlider,
    GlassSwitch as VueGlassSwitch,
    GlassRadio as VueGlassRadio,
    GlassCheckbox as VueGlassCheckbox,
    GlassInput as VueGlassInput,
    Stack as VueStack,
} from '../vue/components';
import { compileVueChildren } from '../vue/compile';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    InputEvents,
    InputLayout,
    VNode,
    WebInputBridge,
} from '../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
    key: string | null = null,
): VNode {
    return { type, key, props, children };
}

function setup() {
    const mounted = new Map<string, InputEvents>();
    const layouts = new Map<string, InputLayout>();
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: (id, _props, layout, events) => {
            mounted.set(id, events);
            layouts.set(id, layout);
            return () => {
                mounted.delete(id);
                layouts.delete(id);
            };
        },
        update: (id, _props, layout) => {
            layouts.set(id, layout);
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
    const click = (x: number, y: number) => {
        const event: CanvasPointerEvent = {
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            preventDefault: vi.fn(),
        };
        engine.pointerDown(event);
        engine.pointerUp(event);
    };
    const wheel = (x: number, y: number, deltaY: number) =>
        engine.wheel({
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            deltaY,
            preventDefault: vi.fn(),
        });
    return { engine, mounted, layouts, canvas, click, wheel, snapshot: () => snapshot };
}

describe('Stack', () => {
    it('compiles GlassInput in React and Vue', () => {
        const props = { placeholder: 'Name', clearable: true };
        expect(compileChildren(React.createElement(GlassInput, props))[0]).toMatchObject({
            type: 'glassInput',
            props,
            children: [],
        });
        expect(compileVueChildren(h(VueGlassInput, props))[0]).toMatchObject({
            type: 'glassInput',
            props,
            children: [],
        });
    });

    it('compiles glass choice controls in React and Vue', () => {
        const props = { options: ['A', 'B'] };
        for (const [type, react, vue] of [
            ['glassRadio', React.createElement(GlassRadio, props), h(VueGlassRadio, props)],
            [
                'glassCheckbox',
                React.createElement(GlassCheckbox, props),
                h(VueGlassCheckbox, props),
            ],
        ] as const) {
            expect(compileChildren(react)[0]).toMatchObject({ type, props, children: [] });
            expect(compileVueChildren(vue)[0]).toMatchObject({ type, props, children: [] });
        }
    });

    it.each(['slider', 'glassSlider'] as const)(
        'keeps %s hit geometry stable and commits the released pointer position',
        (type) => {
            const { engine, canvas } = setup();
            const onChange = vi.fn();
            engine.update([node(type, { width: 160, onChange }, [], 'volume')]);
            const pointer = (x: number, pointerId = 1): CanvasPointerEvent => ({
                currentTarget: canvas,
                clientX: x,
                clientY: 16,
                pointerId,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            });
            engine.pointerDown(pointer(8));
            const revision = engine.scene.hitRevision;
            expect(engine.isCoalesciblePointerDrag(1)).toBe(true);
            expect(engine.isCoalesciblePointerDrag(2)).toBe(false);
            engine.pointerMove(pointer(40, 2));
            expect(engine.getNode('volume')?.props.value).toBe(0);
            engine.pointerMove(pointer(80));
            expect(engine.getNode('volume')?.props.value).toBe(50);
            expect(engine.scene.hitRevision).toBe(revision);
            engine.pointerUp(pointer(152));
            expect(engine.getNode('volume')?.props.value).toBe(100);
            expect(onChange).toHaveBeenLastCalledWith(100);
            expect(engine.isCoalesciblePointerDrag(1)).toBe(false);
            engine.destroy();
        },
    );

    it('marks GlassTabs drags as coalescible', () => {
        const { engine, canvas } = setup();
        engine.update([
            node('glassTabs', { width: 180, options: ['Day', 'Week'], value: 'Day' }, [], 'period'),
        ]);
        const pointer = (x: number, pointerId = 1): CanvasPointerEvent => ({
            currentTarget: canvas,
            clientX: x,
            clientY: 16,
            pointerId,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(20));
        expect(engine.isGlassTabsDragging(1)).toBe(true);
        expect(engine.isCoalesciblePointerDrag(1)).toBe(true);
        expect(engine.isCoalesciblePointerDrag(2)).toBe(false);
        engine.pointerMove(pointer(80));
        engine.pointerUp(pointer(80));
        expect(engine.isGlassTabsDragging(1)).toBe(false);
        expect(engine.isCoalesciblePointerDrag(1)).toBe(false);
        engine.destroy();
    });

    it('compiles GlassSwitch in React and Vue', () => {
        const props = { defaultChecked: true, ariaLabel: 'Switch' };
        expect(compileChildren(React.createElement(GlassSwitch, props))[0]).toMatchObject({
            type: 'glassSwitch',
            props,
            children: [],
        });
        expect(compileVueChildren(h(VueGlassSwitch, props))[0]).toMatchObject({
            type: 'glassSwitch',
            props,
            children: [],
        });
    });

    it('compiles GlassSlider in React and Vue', () => {
        const props = { min: 10, max: 50, defaultValue: 20 };
        expect(compileChildren(React.createElement(GlassSlider, props))[0]).toMatchObject({
            type: 'glassSlider',
            props,
            children: [],
        });
        expect(compileVueChildren(h(VueGlassSlider, props))[0]).toMatchObject({
            type: 'glassSlider',
            props,
            children: [],
        });
    });

    it('compiles GlassCard children in React and Vue', () => {
        const react = compileChildren(
            React.createElement(
                GlassCard,
                { width: 200 },
                React.createElement(Button, { text: 'Go' }),
            ),
        );
        const vue = compileVueChildren(
            h(VueGlassCard, { width: 200 }, { default: () => [h(VueButton, { text: 'Go' })] }),
        );
        for (const tree of [react, vue]) {
            expect(tree[0]).toMatchObject({
                type: 'glassCard',
                props: { width: 200 },
                children: [{ type: 'button', props: { text: 'Go' } }],
            });
        }
    });

    it('keeps card children interactive and positioned relative to the card', () => {
        const { engine, click, layouts } = setup();
        const onClick = vi.fn();
        engine.update([
            node('glassCard', { x: 70, y: 30, width: 200, height: 130 }, [
                node('button', { x: 20, y: 15, width: 100, height: 30, onClick }),
                node('input', { x: 20, y: 60, width: 100 }, [], 'card-input'),
            ]),
        ]);
        click(95, 50);
        expect(onClick).toHaveBeenCalledOnce();
        expect([...layouts.values()][0].transform).toEqual([1, 0, 0, 1, 90, 90]);
        engine.destroy();
    });

    it('compiles GlassTabs options and active color in React and Vue', () => {
        const props = {
            options: ['Day', 'Week'],
            defaultValue: 'Week',
            activeColor: '#722ed1',
            fontWeight: 'bold' as const,
        };
        expect(compileChildren(React.createElement(GlassTabs, props))[0]).toMatchObject({
            type: 'glassTabs',
            props,
            children: [],
        });
        expect(compileVueChildren(h(VueGlassTabs, props))[0]).toMatchObject({
            type: 'glassTabs',
            props,
            children: [],
        });
        expect(
            compileVueChildren(
                h(VueGlassTabs, { options: props.options, 'active-color': '#722ed1' }),
            )[0].props.activeColor,
        ).toBe('#722ed1');
    });

    it('compiles GlassButton text children in React and Vue and preserves stack layout', () => {
        const react = compileChildren(
            React.createElement(
                Stack,
                { gap: 8 },
                React.createElement(GlassButton, {}, 'Save'),
                React.createElement(GlassButton, { text: 'Override' }, 'Ignored'),
            ),
        );
        const vue = compileVueChildren(h(VueGlassButton, {}, { default: () => ['Save'] }));
        expect(react[0].children[0]).toMatchObject({
            type: 'glassButton',
            props: { text: 'Save' },
        });
        expect(react[0].children[1].props.text).toBe('Override');
        expect(vue[0]).toMatchObject({
            type: 'glassButton',
            props: { text: 'Save' },
        });
        expect(() =>
            compileChildren(React.createElement(GlassButton, {}, React.createElement(Button))),
        ).toThrow('GlassButton');
        expect(() =>
            compileVueChildren(h(VueGlassButton, {}, { default: () => [h(VueButton)] })),
        ).toThrow('GlassButton');
        const { engine, click } = setup();
        const onClick = vi.fn();
        engine.update([
            node('stack', { gap: 8 }, [
                node('glassButton', { text: 'First' }),
                node('glassButton', { text: 'Second', onClick }),
            ]),
        ]);
        click(10, 58);
        expect(onClick).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('compiles React and Vue children and rejects invalid settings', () => {
        const react = compileChildren(
            React.createElement(
                Stack,
                { gap: 8 },
                React.createElement(Button, { text: 'Save' }),
                React.createElement(Input, {}),
            ),
        );
        expect(react[0].children.map((child) => child.type)).toEqual(['button', 'input']);
        const vue = compileVueChildren(
            h(VueStack, { align: 'center' }, { default: () => [h(VueButton, { text: 'Save' })] }),
        );
        expect(vue[0]).toMatchObject({
            type: 'stack',
            props: { align: 'center' },
            children: [{ type: 'button' }],
        });

        const { engine } = setup();
        for (const props of [
            { gap: -1 },
            { direction: 'diagonal' },
            { align: 'stretch' },
            { width: NaN },
        ])
            expect(() => engine.update([node('stack', props)])).toThrow('Stack');
        engine.destroy();
    });

    it('arranges natural sizes, alignment, offsets and transformed circles without including hidden children', () => {
        const { engine } = setup();
        engine.update([
            node(
                'stack',
                { x: 10, y: 20, direction: 'horizontal', gap: 5, height: 40, align: 'center' },
                [
                    node('rect', { width: 30, height: 20, x: 2, y: 3 }),
                    node('rect', { width: 200, height: 200, visible: false }),
                    node('circle', { radius: 10 }),
                    node('rect', { width: 10, height: 20, rotation: Math.PI / 2 }),
                ],
            ),
        ]);
        const stack = engine.scene.children[0];
        expect(stack.children[0].props).toMatchObject({ x: 2, y: 13 });
        expect(stack.children[2].props.x).toBe(45);
        expect(stack.children[2].props.y).toBe(20);
        expect(stack.children[3].props.x).toBeCloseTo(80);
        expect(stack.children[3].props.y).toBeCloseTo(15);
        expect(stack.props._stackWidth).toBeCloseTo(80);
        expect(stack.props._stackHeight).toBe(40);
        engine.destroy();
    });

    it('updates hit testing and input overlays after nesting, offsets and reordering', () => {
        const { engine, layouts, click } = setup();
        const onClick = vi.fn();
        const input = node('input', { width: 100, placeholder: 'Name' }, [], 'name');
        const button = node('button', { width: 80, height: 30, onClick }, [], 'button');
        const tree = (children: VNode[]) => [
            node('stack', { x: 10, y: 20, direction: 'vertical', gap: 10 }, children),
        ];
        engine.update(
            tree([
                node('group', { x: 3 }, [node('rect', { x: 5, y: 5, width: 40, height: 20 })]),
                button,
                input,
            ]),
        );
        expect([...layouts.values()][0].transform.slice(4)).toEqual([10, 90]);
        click(15, 55);
        expect(onClick).toHaveBeenCalledOnce();
        engine.update(tree([input, button]));
        expect([...layouts.values()][0].transform.slice(4)).toEqual([10, 20]);
        click(15, 75);
        expect(onClick).toHaveBeenCalledTimes(2);
        engine.destroy();
    });

    it('reflows nested stacks and uses their measured bounds inside ScrollView', () => {
        const { engine } = setup();
        const stack = (secondHeight: number) =>
            node('stack', { gap: 10 }, [
                node('stack', { direction: 'horizontal', gap: 5 }, [
                    node('rect', { width: 30, height: 20 }),
                    node('rect', { width: 40, height: secondHeight }),
                ]),
                node('rect', { width: 20, height: 30 }),
            ]);
        engine.update([node('scrollView', { width: 200, height: 50 }, [stack(40)])]);
        const view = engine.scene.children[0];
        const outer = view.children[0];
        expect(outer.children[1].props.y).toBe(50);
        expect(view.props._gridContentHeight).toBe(80);
        engine.update([node('scrollView', { width: 200, height: 50 }, [stack(60)])]);
        expect(outer.children[1].props.y).toBe(70);
        expect(view.props._gridContentHeight).toBe(100);
        engine.destroy();
    });

    it('repositions and clips inputs when scrolling a Stack', () => {
        const { engine, layouts, wheel } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 70 }, [
                node('stack', { gap: 10 }, [
                    node('rect', { width: 100, height: 80 }),
                    node('input', { width: 100, placeholder: 'Scrolled input' }),
                ]),
            ]),
        ]);
        const view = engine.scene.children[0];
        const input = [...layouts.values()][0];
        expect(input.visible).toBe(false);
        wheel(20, 20, 100);
        expect(Number(view.props._scrollTop)).toBeCloseTo(54.9);
        expect([...layouts.values()][0].visible).toBe(true);
        expect([...layouts.values()][0].transform[5]).toBeCloseTo(35.1);
        engine.destroy();
    });

    it('reflows after form errors and after restoring fields', () => {
        const { engine, click, mounted } = setup();
        engine.update([
            node('form', {}, [
                node('stack', { gap: 5 }, [
                    node('formItem', { name: 'email', rules: [{ required: true }] }, [
                        node('input'),
                    ]),
                    node('button', { formAction: 'submit', height: 40 }),
                ]),
            ]),
        ]);
        const stack = engine.scene.children[0].children[0];
        const y = Number(stack.children[1].props.y);
        click(10, y + 5);
        expect(Number(stack.children[1].props.y)).toBeGreaterThan(y);
        [...mounted.values()][0].input('filled', 6);
        expect(stack.children[1].props.y).toBe(y);
        engine.destroy();
    });

    it('reflows when Collapse expands and collapses', () => {
        const { engine, click } = setup();
        engine.update([
            node('stack', { gap: 5 }, [
                node('collapse', { width: 120 }, [
                    node('collapseItem', { id: 'one', title: 'Details', height: 50 }, [
                        node('text', { text: 'Details' }),
                    ]),
                ]),
                node('rect', { width: 30, height: 10 }),
            ]),
        ]);
        const stack = engine.scene.children[0];
        expect(stack.children[1].props.y).toBe(45);
        click(10, 10);
        expect(stack.children[1].props.y).toBe(95);
        click(10, 10);
        expect(stack.children[1].props.y).toBe(45);
        engine.destroy();
    });

    it('repositions inputs when opening a second accordion item', () => {
        const { engine, click, layouts } = setup();
        engine.update([
            node('collapse', { width: 120, defaultActiveKeys: ['one'], accordion: true }, [
                node('collapseItem', { id: 'one', title: 'First', height: 72 }, [
                    node('text', { text: 'First panel' }),
                ]),
                node('collapseItem', { id: 'two', title: 'Second', height: 72 }, [
                    node('input', { x: 8, y: 8, placeholder: 'Second panel input' }),
                ]),
            ]),
        ]);
        expect([...layouts.values()][0].visible).toBe(false);
        click(10, 117);
        expect([...layouts.values()][0]).toMatchObject({
            visible: true,
            transform: [1, 0, 0, 1, 8, 88],
        });
        engine.destroy();
    });

    it('keeps popup content out of layout while positioning and interacting with the trigger', () => {
        const { engine, click } = setup();
        const onClick = vi.fn();
        engine.update([
            node('stack', { x: 10, y: 20, gap: 5 }, [
                node('popover', { trigger: 'click' }, [
                    node('button', { width: 100, height: 30, text: 'Open' }),
                    node('popoverContent', { width: 150, height: 100 }, [
                        node('button', { width: 80, height: 30, text: 'Inside', onClick }),
                    ]),
                ]),
                node('rect', { width: 20, height: 10 }),
            ]),
        ]);
        const stack = engine.scene.children[0];
        expect(stack.children[1].props.y).toBe(35);
        click(20, 30);
        const content = stack.children[0].children[1];
        expect(content.props.visible).toBe(true);
        expect(stack.children[1].props.y).toBe(35);
        click(Number(content.props._popupX) + 10, Number(content.props._popupY) + 10);
        expect(onClick).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('applies frame transform overrides as offsets and reflows scaled children', () => {
        const { engine, click } = setup();
        engine.update([
            node('stack', { direction: 'horizontal', gap: 5 }, [
                node('rect', { width: 20, height: 10 }, [], 'first'),
                node('rect', { width: 10, height: 10 }, [], 'second'),
            ]),
        ]);
        expect(engine.getNode('second')?.props.x).toBe(25);
        engine.setNodeTransform('first', { x: 4, scaleX: 2 });
        click(300, 250);
        expect(engine.getNode('first')?.props.x).toBe(4);
        expect(engine.getNode('second')?.props.x).toBe(45);
        engine.clearNodeTransform('first');
        expect(engine.getNode('first')?.props.x).toBe(0);
        expect(engine.getNode('second')?.props.x).toBe(25);
        engine.destroy();
    });
});

describe('Flex', () => {
    it('compiles React and Vue children and validates sizing settings', () => {
        expect(
            compileChildren(
                React.createElement(
                    Flex,
                    { width: 200 },
                    React.createElement(Input, { flexGrow: 1 }),
                ),
            )[0],
        ).toMatchObject({ type: 'flex', children: [{ type: 'input', props: { flexGrow: 1 } }] });
        expect(
            compileVueChildren(
                h(VueFlex, { width: 200 }, { default: () => [h(VueButton, { 'flex-grow': 1 })] }),
            )[0],
        ).toMatchObject({ type: 'flex', children: [{ type: 'button', props: { flexGrow: 1 } }] });
        const { engine } = setup();
        for (const props of [{ width: 0 }, { width: 100, wrap: 'yes' }])
            expect(() => engine.update([node('flex', props)])).toThrow('Flex');
        expect(() =>
            engine.update([node('flex', { width: 100 }, [node('rect', { flexGrow: -1 })])]),
        ).toThrow('flexGrow');
        engine.destroy();
    });

    it('grows and shrinks actual control dimensions and updates the input overlay', () => {
        const { engine, layouts, click } = setup();
        const onClick = vi.fn();
        const tree = (width: number) => [
            node('flex', { width, gap: 10 }, [
                node('input', { width: 100, flexGrow: 1, flexShrink: 1, placeholder: 'Search' }),
                node('button', { width: 80, height: 30, onClick }),
            ]),
        ];
        engine.update(tree(300));
        const flex = engine.scene.children[0];
        expect(flex.children[0].props.width).toBe(210);
        expect([...layouts.values()][0].width).toBe(210);
        expect(flex.children[1].props.x).toBe(220);
        click(230, 10);
        expect(onClick).toHaveBeenCalledOnce();
        engine.update(tree(150));
        expect(flex.children[0].props.width).toBe(60);
        expect([...layouts.values()][0].width).toBe(60);
        expect(flex.children[1].props.x).toBe(70);
        engine.destroy();
    });

    it('resizes number inputs and sliders along their supported axes', () => {
        const { engine, layouts } = setup();
        const tree = (width: number) => [
            node('flex', { width, gap: 10 }, [
                node('inputNumber', { width: 100, flexGrow: 1, flexShrink: 1 }),
                node('slider', { width: 100, flexGrow: 1, flexShrink: 1 }),
            ]),
        ];
        engine.update(tree(300));
        let children = engine.scene.children[0].children;
        expect(children[0].props.width).toBe(145);
        expect([...layouts.values()][0].width).toBe(145);
        expect(children[1].props).toMatchObject({ x: 155, width: 145 });
        engine.update(tree(100));
        children = engine.scene.children[0].children;
        expect(children[0].props.width).toBe(45);
        expect([...layouts.values()][0].width).toBe(45);
        expect(children[1].props).toMatchObject({ x: 55, width: 45 });

        engine.update([
            node('flex', { direction: 'vertical', height: 100, gap: 10 }, [
                node('glassSlider', { width: 80, height: 20, flexGrow: 1 }),
                node('rect', { width: 20, height: 30 }),
            ]),
        ]);
        children = engine.scene.children[0].children;
        expect(children[0].props.height).toBe(60);
        expect(children[1].props.y).toBe(70);
        engine.destroy();
    });

    it('includes a resized rectangle stroke in its occupied space', () => {
        const { engine } = setup();
        const tree = (width: number) => [
            node('flex', { width, gap: 5 }, [
                node('rect', {
                    width: 20,
                    height: 10,
                    stroke: '#000',
                    strokeWidth: 4,
                    flexGrow: 1,
                    flexShrink: 1,
                }),
                node('rect', { width: 50, height: 10 }),
            ]),
        ];
        engine.update(tree(100));
        expect(engine.scene.children[0].children[0].props).toMatchObject({ x: 2, width: 41 });
        expect(engine.scene.children[0].children[1].props.x).toBe(50);
        engine.update(tree(30));
        expect(engine.scene.children[0].children[0].props.width).toBe(0);
        expect(engine.scene.children[0].children[1].props.x).toBe(9);
        engine.update([
            node('flex', { direction: 'vertical', height: 100, gap: 5 }, [
                node('rect', {
                    width: 10,
                    height: 20,
                    stroke: '#000',
                    strokeWidth: 4,
                    flexGrow: 1,
                }),
                node('rect', { width: 10, height: 50 }),
            ]),
        ]);
        expect(engine.scene.children[0].children[0].props).toMatchObject({ y: 2, height: 41 });
        expect(engine.scene.children[0].children[1].props.y).toBe(50);
        engine.destroy();
    });

    it('wraps and distributes growth per line, ignoring hidden children', () => {
        const { engine } = setup();
        engine.update([
            node('flex', { width: 100, gap: 10, wrap: true }, [
                node('rect', { width: 40, height: 20, flexGrow: 1 }),
                node('rect', { width: 40, height: 30, flexGrow: 1 }),
                node('rect', { width: 30, height: 15 }),
                node('rect', { width: 90, height: 80, visible: false }),
            ]),
        ]);
        const flex = engine.scene.children[0];
        expect(flex.children[0].props.width).toBe(45);
        expect(flex.children[1].props.x).toBe(55);
        expect(flex.children[2].props.y).toBe(40);
        expect(flex.props._flexHeight).toBe(55);
        engine.destroy();
    });

    it('supports vertical layout and reports unsupported resizing', () => {
        const { engine } = setup();
        engine.update([
            node('flex', { direction: 'vertical', height: 100, gap: 10 }, [
                node('rect', { width: 10, height: 20, flexGrow: 1 }),
                node('button', { width: 20, height: 30 }),
            ]),
        ]);
        expect(engine.scene.children[0].children[0].props.height).toBe(60);
        expect(engine.scene.children[0].children[1].props.y).toBe(70);
        expect(() =>
            engine.update([
                node('flex', { direction: 'vertical', height: 100 }, [
                    node('input', { flexGrow: 1 }),
                ]),
            ]),
        ).toThrow('cannot resize input height');
        engine.destroy();
    });

    it('shrinks proportionally without negative sizes and retains overflow when needed', () => {
        const { engine } = setup();
        engine.update([
            node('flex', { width: 50, gap: 5 }, [
                node('rect', { width: 20, height: 10, flexShrink: 1 }),
                node('rect', { width: 80, height: 10, flexShrink: 1 }),
                node('rect', { width: 50, height: 10 }),
            ]),
        ]);
        const children = engine.scene.children[0].children;
        expect(children[0].props.width).toBe(0);
        expect(children[1].props.width).toBe(0);
        expect(children[2].props.x).toBe(10);
        engine.destroy();
    });

    it('reflows a Flex inside Stack when its dimensions change', () => {
        const { engine } = setup();
        const tree = (width: number) => [
            node('stack', { gap: 5 }, [
                node('flex', { width, wrap: true, gap: 5 }, [
                    node('rect', { width: 40, height: 20 }),
                    node('rect', { width: 40, height: 20 }),
                ]),
                node('rect', { width: 10, height: 10 }),
            ]),
        ];
        engine.update(tree(100));
        const stack = engine.scene.children[0];
        expect(stack.children[1].props.y).toBe(25);
        engine.update(tree(50));
        expect(stack.children[1].props.y).toBe(50);
        engine.destroy();
    });

    it('repositions wrapped controls inside ScrollView and preserves clipping', () => {
        const { engine, layouts, wheel } = setup();
        engine.update([
            node('scrollView', { width: 150, height: 50 }, [
                node('flex', { width: 100, gap: 5, wrap: true }, [
                    node('rect', { width: 100, height: 40 }),
                    node('input', { width: 80, flexGrow: 1, placeholder: 'In flex' }),
                ]),
            ]),
        ]);
        const layout = () => [...layouts.values()][0];
        expect(layout().width).toBe(100);
        expect(layout().clipPath).toBeDefined();
        wheel(20, 20, 50);
        expect(layout().visible).toBe(true);
        expect(layout().transform[5]).toBeCloseTo(15.1);
        engine.destroy();
    });

    it('keeps date and dropdown controls above their supported minimum dimensions', () => {
        const { engine, layouts } = setup();
        engine.update([
            node('flex', { direction: 'vertical', height: 10, gap: 5 }, [
                node('datePicker', { height: 36, flexShrink: 1 }),
                node('dropdown', { height: 36, flexShrink: 1, options: [] }),
            ]),
        ]);
        const flex = engine.scene.children[0];
        expect(flex.children[0].props.height).toBe(20);
        expect(flex.children[1].props.height).toBe(20);
        expect([...layouts.values()][0].height).toBe(20);
        engine.destroy();
    });

    it('resizes images and aligns vertical wrapped columns', () => {
        const { engine } = setup();
        engine.update([
            node(
                'flex',
                { direction: 'vertical', height: 100, gap: 10, wrap: true, align: 'end' },
                [
                    node('image', { src: '', width: 30, height: 30, flexGrow: 1 }),
                    node('rect', { width: 60, height: 50 }),
                    node('rect', { width: 20, height: 20 }),
                ],
            ),
        ]);
        const flex = engine.scene.children[0];
        expect(flex.children[0].props).toMatchObject({ x: 30, y: 0, height: 40 });
        expect(flex.children[1].props.y).toBe(50);
        expect(flex.children[2].props).toMatchObject({ x: 70, y: 0 });
        expect(flex.props._flexWidth).toBe(90);
        engine.destroy();
    });
});
