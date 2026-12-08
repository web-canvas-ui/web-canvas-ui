import { describe, expect, it, vi } from 'vitest';
import { drawMenu } from '../../components/Menu';
import { menuItemAt, menuSelectedKeys } from '../../components/Menu/logic';
import { CanvasEngine } from '../../engine';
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
        test.click(24, 18);
        const expanded = createHitSnapshot(test.engine.scene);
        expect(expanded.revision).toBeGreaterThan(before.revision);
        expect(expanded.scrollRegions).toHaveLength(1);
        test.click(24, 18);
        const collapsed = createHitSnapshot(test.engine.scene);
        expect(collapsed.revision).toBeGreaterThan(expanded.revision);
        expect(collapsed.scrollRegions).toEqual([]);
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
        expect(context.fillText).toHaveBeenCalledWith('Home', 36, 18);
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
