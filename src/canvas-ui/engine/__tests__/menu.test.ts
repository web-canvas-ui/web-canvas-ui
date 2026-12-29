import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawMenu } from '../../components/Menu';
import { menuItemAt, menuSelectedKeys } from '../../components/Menu/logic';
import { setWorkerThemeColors } from '../../components/draw-utils';
import { nativePalette } from '../../react-native/theme';
import { CanvasEngine } from '../../engine';
import { createUniTouchScroll } from '../../uniapp/touch-scroll';
import { uniScrollRegions } from '../../uniapp/scroll-regions';
import { createHitSnapshot } from '../hit-test';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    CanvasWheelEvent,
    MenuItemData,
    VNode,
    WebInputBridge,
} from '../../types';

const nestedItems: MenuItemData[] = [
    {
        key: 'docs',
        label: 'Docs',
        icon: 'folder',
        children: [
            { key: 'intro', label: 'Introduction' },
            {
                key: 'guide',
                label: 'Guide',
                children: [
                    {
                        key: 'api',
                        label: 'API',
                        children: [{ key: 'input', label: 'Input' }],
                    },
                ],
            },
            { key: 'disabled', label: 'Disabled', disabled: true },
        ],
    },
];

afterEach(() => setWorkerThemeColors({}));

function setup(props: Record<string, unknown>) {
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: () => () => {},
        update: vi.fn(),
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        syncAccessibility: (next) => {
            snapshot = next;
        },
        destroy: vi.fn(),
    };
    const canvas = {
        width: 400,
        height: 400,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
    } as unknown as HTMLCanvasElement;
    const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
    const vnode: VNode = { type: 'menu', key: null, props, children: [] };
    engine.update([vnode]);
    const pointer = (x: number, y: number) =>
        ({
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        }) as unknown as CanvasPointerEvent;
    const click = (x: number, y: number) => {
        const event = pointer(x, y);
        engine.pointerDown(event);
        engine.pointerUp(event);
    };
    const wheel = (y: number, deltaY: number) => {
        const event = {
            currentTarget: canvas,
            clientX: 10,
            clientY: y,
            deltaY,
            preventDefault: vi.fn(),
        } as unknown as CanvasWheelEvent;
        engine.wheel(event);
        return event.preventDefault;
    };
    return {
        engine,
        click,
        wheel,
        pointer,
        snapshot: () => snapshot,
        node: () => engine.scene.children[0],
    };
}

function drawContext(): CanvasRenderingContext2D {
    return {
        canvas: {},
        save: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        translate: vi.fn(),
        scale: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        closePath: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        strokeRect: vi.fn(),
        measureText: (text: string) => ({ width: text.length * 7 }),
    } as unknown as CanvasRenderingContext2D;
}

describe('Menu recursive navigation', () => {
    it('jumps on scrollTop changes and preserves manual scroll between updates', () => {
        const props = {
            width: 160,
            height: 72,
            items: Array.from({ length: 10 }, (_, i) => ({ key: String(i), label: String(i) })),
            scrollTop: 36,
        };
        const { engine, wheel, node } = setup(props);
        expect(node().props._menuScrollTop).toBe(36);
        wheel(30, 36);
        engine.update([{ type: 'menu', key: null, props, children: [] }]);
        expect(node().props._menuScrollTop).toBe(72);
        engine.update([
            { type: 'menu', key: null, props: { ...props, scrollTop: 9999 }, children: [] },
        ]);
        expect(node().props._menuScrollTop).toBe(288);
        engine.destroy();
    });

    it.each(['light', 'dark'] as const)(
        'draws menu states with the %s theme and respects explicit colors',
        (mode) => {
            const palette = nativePalette({ mode, color: 'green' });
            setWorkerThemeColors(palette);
            const context = drawContext();
            const fills: string[] = [];
            const textColors = new Map<string, string>();
            vi.mocked(context.fillRect).mockImplementation(() =>
                fills.push(String(context.fillStyle)),
            );
            vi.mocked(context.fillText).mockImplementation((text) => {
                textColors.set(text, String(context.fillStyle));
            });
            const props = {
                width: 160,
                height: 144,
                items: [
                    { key: 'selected', label: 'Selected' },
                    { key: 'hovered', label: 'Hovered' },
                    { key: 'disabled', label: 'Disabled', disabled: true },
                    { key: 'normal', label: 'Normal' },
                    { key: 'extra', label: 'Extra' },
                ],
                selectedKey: 'selected',
                _menuHoveredKey: 'hovered',
            };
            drawMenu(context, props);
            expect(fills).toEqual([
                palette['--canvas-ui-menu-background'],
                palette['--canvas-ui-menu-selected-background'],
                palette['--canvas-ui-menu-hover-background'],
                palette['--canvas-ui-scrollbar-track'],
                palette['--canvas-ui-menu-scrollbar'],
            ]);
            expect(textColors.get('Selected')).toBe(palette['--canvas-ui-menu-selected']);
            expect(textColors.get('Normal')).toBe(palette['--canvas-ui-menu-color']);
            expect(textColors.get('Disabled')).toBe(palette['--canvas-ui-menu-disabled']);
            expect(context.strokeStyle).toBe(palette['--canvas-ui-menu-border']);

            fills.length = 0;
            drawMenu(context, {
                ...props,
                backgroundColor: '#010101',
                selectedBackgroundColor: '#020202',
                hoverBackgroundColor: '#030303',
                scrollbarColor: '#040404',
                textColor: '#050505',
                selectedColor: '#060606',
                disabledColor: '#070707',
                borderColor: '#080808',
            });
            expect(fills).toEqual([
                '#010101',
                '#020202',
                '#030303',
                palette['--canvas-ui-scrollbar-track'],
                '#040404',
            ]);
            expect(textColors.get('Selected')).toBe('#060606');
            expect(textColors.get('Normal')).toBe('#050505');
            expect(textColors.get('Disabled')).toBe('#070707');
            expect(context.strokeStyle).toBe('#080808');
        },
    );

    it('draws the expanded touch thumb outside the menu content clip', () => {
        const context = drawContext();
        drawMenu(context, {
            width: 160,
            height: 100,
            items: Array.from({ length: 10 }, (_, index) => ({
                key: String(index),
                label: String(index),
            })),
            _scrollbarDragProgress: 1,
        });
        const fills = vi.mocked(context.fillRect);
        const thumb = fills.mock.calls[fills.mock.calls.length - 1];
        expect(thumb[0] + thumb[2]).toBeGreaterThan(160);
        expect(thumb[1]).toBeLessThan(0);
        expect(vi.mocked(context.restore).mock.invocationCallOrder[0]).toBeLessThan(
            fills.mock.invocationCallOrder[fills.mock.invocationCallOrder.length - 1],
        );
    });

    it('updates worker scroll regions when expanding or collapsing changes overflow', () => {
        const test = setup({
            width: 240,
            height: 72,
            items: [
                {
                    key: 'root',
                    label: 'Root',
                    children: Array.from({ length: 10 }, (_, index) => ({
                        key: `item-${index}`,
                        label: `Item ${index}`,
                    })),
                },
            ],
        });
        const before = createHitSnapshot(test.engine.scene);
        expect(before.scrollRegions).toEqual([]);
        expect(uniScrollRegions(test.engine.scene)).toEqual([]);
        test.click(24, 18);
        const expanded = createHitSnapshot(test.engine.scene);
        expect(expanded.revision).toBeGreaterThan(before.revision);
        expect(expanded.scrollRegions).toHaveLength(1);
        expect(uniScrollRegions(test.engine.scene)).toMatchObject([
            { layout: { width: 240, height: 72 } },
        ]);
        expect(uniScrollRegions(test.engine.scene, false)).toHaveLength(0);
        test.click(24, 18);
        const collapsed = createHitSnapshot(test.engine.scene);
        expect(collapsed.revision).toBeGreaterThan(expanded.revision);
        expect(collapsed.scrollRegions).toEqual([]);
        expect(uniScrollRegions(test.engine.scene)).toEqual([]);
        test.engine.destroy();
    });

    it('draws a named icon to the left of its menu label', () => {
        const context = drawContext();

        drawMenu(context, {
            items: [{ key: 'home', label: 'Home', icon: 'home' }],
            width: 160,
            height: 36,
        });

        expect(context.translate).toHaveBeenNthCalledWith(1, 12, 10);
        expect(context.fillText).toHaveBeenCalledWith('Home', 36, 19);
    });

    it('centers menu labels using their measured glyph bounds', () => {
        const context = drawContext();
        vi.spyOn(context, 'measureText').mockReturnValue({
            width: 28,
            actualBoundingBoxAscent: 10,
            actualBoundingBoxDescent: 2,
        } as TextMetrics);

        drawMenu(context, {
            items: [{ key: 'home', label: 'Home' }],
            width: 160,
            height: 36,
        });

        expect(context.fillText).toHaveBeenCalledWith('Home', 12, 22);
    });

    it('ignores unknown icon names without hiding the menu label', () => {
        const context = drawContext();
        const items: MenuItemData[] = [
            { key: 'invalid', label: 'Still visible', icon: 'not-an-icon' },
        ];

        expect(() => drawMenu(context, { items, width: 160, height: 36 })).not.toThrow();
        expect(context.translate).not.toHaveBeenCalled();
        expect(context.fillText).toHaveBeenCalledWith('Still visible', 12, 18);
    });

    it('highlights enabled rows under the mouse and clears hover on leave', () => {
        const test = setup({
            items: nestedItems,
            width: 240,
            height: 200,
            defaultExpandedKeys: ['docs'],
        });

        test.engine.pointerMove(test.pointer(24, 90));
        expect(test.node().props._menuHoveredKey).toBe('guide');

        test.engine.pointerMove(test.pointer(24, 126));
        expect(test.node().props._menuHoveredKey).toBeUndefined();

        test.engine.pointerMove(test.pointer(24, 90));
        test.engine.pointerLeave('mouse');
        expect(test.node().props._menuHoveredKey).toBeUndefined();
    });

    it('marks a selected item and all its ancestors as selected', () => {
        const selected = menuSelectedKeys(nestedItems, 'input');

        expect(selected).toEqual(new Set(['docs', 'guide', 'api', 'input']));
        expect(selected.has('intro')).toBe(false);
    });

    it('expands nested parents and selects only enabled leaf items', () => {
        const onSelect = vi.fn();
        const onExpandedChange = vi.fn();
        const test = setup({
            items: nestedItems,
            width: 240,
            height: 200,
            defaultExpandedKeys: ['docs'],
            onSelect,
            onExpandedChange,
        });

        test.click(24, 90);
        expect(test.node().props._menuExpandedKeys).toEqual(['docs', 'guide']);
        expect(onExpandedChange).toHaveBeenLastCalledWith(['docs', 'guide']);
        test.click(24, 126);
        expect(test.node().props._menuExpandedKeys).toEqual(['docs', 'guide', 'api']);
        expect(
            menuItemAt(
                {
                    items: nestedItems,
                    width: 240,
                    height: 200,
                    _menuExpandedKeys: ['docs', 'guide', 'api'],
                },
                24,
                162,
            )?.item.key,
        ).toBe('input');

        test.click(24, 162);
        expect(onSelect).toHaveBeenCalledWith(
            'input',
            nestedItems[0].children?.[1].children?.[0].children?.[0],
        );
        expect(test.node().props._menuSelectedKey).toBe('input');

        test.click(24, 198);
        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('keeps controlled expansion in the caller and reports requested keys', () => {
        const onExpandedChange = vi.fn();
        const test = setup({
            items: nestedItems,
            width: 240,
            height: 200,
            expandedKeys: ['docs'],
            onExpandedChange,
        });

        test.click(24, 90);
        expect(onExpandedChange).toHaveBeenCalledWith(['docs', 'guide']);
        expect(test.node().props._menuExpandedKeys).toEqual(['docs']);
    });

    it('scrolls the expanded tree by wheel and pointer drag', () => {
        const items: MenuItemData[] = [
            {
                key: 'root',
                label: 'Root',
                children: Array.from({ length: 10 }, (_, index) => ({
                    key: `item-${index}`,
                    label: `Item ${index}`,
                })),
            },
        ];
        const test = setup({
            items,
            width: 240,
            height: 72,
            defaultExpandedKeys: ['root'],
        });

        expect(test.wheel(20, 54)).toHaveBeenCalledOnce();
        expect(test.node().props._menuScrollTop).toBe(54);

        const down = test.pointer(20, 60);
        const move = test.pointer(20, 30);
        test.engine.pointerDown(down);
        test.engine.pointerMove(move);
        test.engine.pointerUp(move);
        expect(test.node().props._menuScrollTop).toBe(84);
    });

    it('drags the scrollbar thumb across its full track range', () => {
        const items: MenuItemData[] = [
            {
                key: 'root',
                label: 'Root',
                children: Array.from({ length: 10 }, (_, index) => ({
                    key: `item-${index}`,
                    label: `Item ${index}`,
                })),
            },
        ];
        const test = setup({
            items,
            width: 240,
            height: 72,
            defaultExpandedKeys: ['root'],
        });

        test.engine.pointerDown(test.pointer(237, 9));
        test.engine.pointerMove(test.pointer(237, 63));
        test.engine.pointerUp(test.pointer(237, 63));

        expect(test.node().props._menuScrollTop).toBe(324);
    });

    it('supports mini-program content and scrollbar drags without selecting rows', () => {
        const onSelect = vi.fn();
        const test = setup({
            width: 240,
            height: 72,
            items: Array.from({ length: 10 }, (_, index) => ({
                key: `item-${index}`,
                label: `Item ${index}`,
            })),
            onSelect,
        });
        const touch = createUniTouchScroll(() => test.engine);
        const event = (x: number, y: number) => ({
            ...test.pointer(x, y),
            pointerType: 'touch',
        });

        touch.down(event(20, 60));
        touch.move(event(20, 30));
        touch.up(event(20, 30));
        expect(test.node().props._menuScrollTop).toBe(30);
        expect(onSelect).not.toHaveBeenCalled();

        touch.down(event(237, 9));
        touch.move(event(237, 63));
        touch.up(event(237, 63));
        expect(test.node().props._menuScrollTop).toBe(288);
        expect(onSelect).not.toHaveBeenCalled();

        touch.down(event(20, 18));
        touch.up(event(20, 18), true);
        expect(onSelect).not.toHaveBeenCalled();
        touch.down(event(20, 18));
        touch.up(event(20, 18));
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('prevents disabled web touch drags while retaining menu taps', () => {
        const onSelect = vi.fn();
        const test = setup({
            width: 240,
            height: 72,
            items: Array.from({ length: 10 }, (_, index) => ({
                key: `item-${index}`,
                label: `Item ${index}`,
            })),
            onSelect,
        });
        const touch = (x: number, y: number) => ({
            ...test.pointer(x, y),
            pointerType: 'touch',
            touchDragEnabled: false,
        });
        test.engine.pointerDown(touch(20, 60));
        test.engine.pointerMove(touch(20, 30));
        test.engine.pointerUp(touch(20, 30));
        expect(test.node().props._menuScrollTop).toBe(0);
        expect(onSelect).not.toHaveBeenCalled();
        test.engine.pointerDown(touch(20, 18));
        test.engine.pointerUp(touch(20, 18));
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('respects the uni-app touch switch for menu content and scrollbar', () => {
        const onSelect = vi.fn();
        const test = setup({
            width: 240,
            height: 72,
            items: Array.from({ length: 10 }, (_, index) => ({
                key: `item-${index}`,
                label: `Item ${index}`,
            })),
            onSelect,
        });
        const touch = (x: number, y: number, enabled = false) => ({
            ...test.pointer(x, y),
            pointerType: 'touch',
            touchDragEnabled: enabled,
        });
        expect(uniScrollRegions(test.engine.scene, false)).toHaveLength(0);
        expect(uniScrollRegions(test.engine.scene, true)).toHaveLength(1);
        test.engine.pointerDown(touch(20, 60));
        test.engine.pointerMove(touch(20, 30));
        test.engine.pointerUp(touch(20, 30));
        test.engine.pointerDown(touch(237, 60));
        test.engine.pointerMove(touch(237, 30));
        test.engine.pointerUp(touch(237, 30));
        expect(test.node().props._menuScrollTop).toBe(0);
        test.engine.pointerDown(touch(20, 18));
        test.engine.pointerUp(touch(20, 18));
        expect(onSelect).toHaveBeenCalledOnce();
        test.engine.pointerDown(touch(20, 60, true));
        test.engine.pointerMove(touch(20, 30, true));
        test.engine.pointerUp(touch(20, 30, true));
        expect(test.node().props._menuScrollTop).toBe(30);
    });

    it('rejects duplicate keys in nested menu data', () => {
        expect(() =>
            setup({
                items: [
                    { key: 'same', label: 'Parent', children: [{ key: 'same', label: 'Child' }] },
                ],
            }),
        ).toThrow('Duplicate Menu item key "same".');
    });
});
