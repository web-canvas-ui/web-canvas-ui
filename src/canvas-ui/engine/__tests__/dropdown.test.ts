import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import { drawDropdownOptions } from '../../components/Dropdown';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    CanvasWheelEvent,
    VNode,
    WebInputBridge,
} from '../../types';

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
    engine.setAccessibilityEnabled(true);
    const vnode: VNode = { type: 'dropdown', key: null, props, children: [] };
    engine.update([vnode]);
    const pointer = (x: number, y: number, pointerType = 'mouse') =>
        ({
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType,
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
        scroll: () => engine.scene.children[0].props._optionScroll,
        hoverOption: () => engine.scene.children[0].props._hoverOption,
    };
}

describe('Dropdown search, clearing and scrolling', () => {
    it('draws one border around the popup rather than borders on each option', () => {
        const strokeRect = vi.fn();
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 5 }),
            strokeRect,
        } as unknown as CanvasRenderingContext2D;
        drawDropdownOptions(context, {
            searchable: true,
            options: ['A', 'B', 'C'],
            maxVisibleOptions: 2,
            _activeOption: 1,
        });
        expect(strokeRect).toHaveBeenCalledOnce();
        expect(strokeRect).toHaveBeenCalledWith(0.5, 36.5, 199, 107);
    });

    it('draws the hover highlight on the hovered option', () => {
        const fills: string[] = [];
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            fillStyle: '#000',
            fillRect(this: { fillStyle: string }) {
                fills.push(this.fillStyle);
            },
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 5 }),
            strokeRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawDropdownOptions(context, { options: ['A', 'B'], _hoverOption: 1 });
        expect(fills).toContain('rgba(22, 119, 255, 0.1)');
    });

    it('keeps the selected option highlighted alongside a hovered option', () => {
        const fills: string[] = [];
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            fillStyle: '#000',
            fillRect(this: { fillStyle: string }) {
                fills.push(this.fillStyle);
            },
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 5 }),
            strokeRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawDropdownOptions(context, {
            options: [
                { label: 'First', value: 'first' },
                { label: 'Selected', value: 'selected' },
            ],
            value: 'selected',
            _hoverOption: 0,
        });
        expect(fills.filter((fill) => fill === 'rgba(22, 119, 255, 0.1)')).toHaveLength(2);
    });

    it('filters labels without exposing list rows as keyboard buttons', () => {
        const changed = vi.fn();
        const test = setup({
            searchable: true,
            maxVisibleOptions: 2,
            options: [
                'Alpha',
                { label: 'Apple', value: 'apple', disabled: true },
                'Apricot',
                'Banana',
            ],
            onChange: changed,
        });
        test.snapshot()
            .controls.find((c) => c.label === 'Search Select')
            ?.activate?.();
        const search = test.snapshot().controls.find((c) => c.kind === 'search');
        expect(search).toBeDefined();
        search?.change?.('AP');
        expect(
            test.snapshot().controls.some((c) => c.label === 'Apple' || c.label === 'Apricot'),
        ).toBe(false);
        test.click(10, 80);
        expect(changed).not.toHaveBeenCalled();
        test.click(10, 120);
        expect(changed).toHaveBeenCalledWith('Apricot');
        expect(test.snapshot().controls.find((c) => c.kind === 'search')).toBeUndefined();
    });

    it('supports keyboard selection of filtered options, skipping disabled items and scrolling', () => {
        const changed = vi.fn();
        const test = setup({
            searchable: true,
            maxVisibleOptions: 1,
            options: ['Alpha', { label: 'Apple', value: 'apple', disabled: true }, 'Apricot'],
            onChange: changed,
        });
        test.snapshot()
            .controls.find((c) => c.label === 'Search Select')
            ?.activate?.();
        const search = () => test.snapshot().controls.find((c) => c.kind === 'search');
        search()?.change?.('ap');
        search()?.keyDown?.('Enter');
        expect(changed).not.toHaveBeenCalled();
        search()?.keyDown?.('ArrowDown');
        search()?.keyDown?.('Enter');
        expect(changed).toHaveBeenCalledWith('Apricot');

        test.snapshot()
            .controls.find((c) => c.label === 'Search Select')
            ?.activate?.();
        search()?.keyDown?.('ArrowUp');
        changed.mockClear();
        test.click(10, 80);
        expect(changed).toHaveBeenLastCalledWith('Apricot');
    });

    it('scrolls only the popup and selects its scrolled option', () => {
        const changed = vi.fn();
        const test = setup({
            maxVisibleOptions: 2,
            options: ['A', 'B', 'C', 'D'],
            onChange: changed,
        });
        test.click(10, 10);
        expect(test.wheel(50, 72)).toHaveBeenCalled();
        expect(test.scroll()).toBe(72);
        test.click(10, 50);
        expect(changed).toHaveBeenCalledWith('C');
    });

    it('highlights the option under the mouse and clears the highlight outside the popup', () => {
        const test = setup({ maxVisibleOptions: 2, options: ['A', 'B', 'C'] });
        test.click(10, 10);
        test.engine.pointerMove(test.pointer(10, 50));
        expect(test.hoverOption()).toBe(0);
        test.engine.pointerMove(test.pointer(300, 300));
        expect(test.hoverOption()).toBe(-1);
    });

    it('scrolls the option list by dragging with the mouse without selecting', () => {
        const changed = vi.fn();
        const test = setup({
            maxVisibleOptions: 2,
            options: ['A', 'B', 'C', 'D'],
            onChange: changed,
        });
        test.click(10, 10);
        test.engine.pointerDown(test.pointer(10, 90));
        test.engine.pointerMove(test.pointer(10, 40));
        test.engine.pointerUp(test.pointer(10, 40));
        expect(test.scroll()).toBe(50);
        expect(changed).not.toHaveBeenCalled();
    });

    it('clears with pointer or keyboard and retains the single-value contract', () => {
        const changed = vi.fn();
        const test = setup({
            clearable: true,
            defaultValue: 'A',
            options: ['A', 'B'],
            onChange: changed,
        });
        test.snapshot()
            .controls.find((c) => c.label === 'Clear Select')
            ?.activate?.();
        expect(changed).toHaveBeenLastCalledWith('');
        test.click(10, 10);
        test.click(10, 78);
        expect(changed).toHaveBeenLastCalledWith('B');
        test.click(165, 10);
        expect(changed).toHaveBeenLastCalledWith('');
    });

    it('supports touch scrolling without selecting during a drag, and selects on tap', () => {
        const changed = vi.fn();
        const test = setup({
            maxVisibleOptions: 2,
            options: ['A', 'B', 'C', 'D'],
            onChange: changed,
        });
        test.click(10, 10);
        test.engine.pointerDown(test.pointer(10, 90, 'touch'));
        test.engine.pointerMove(test.pointer(10, 40, 'touch'));
        test.engine.pointerUp(test.pointer(10, 40, 'touch'));
        expect(changed).not.toHaveBeenCalled();
        test.engine.pointerDown(test.pointer(10, 55, 'touch'));
        test.engine.pointerUp(test.pointer(10, 55, 'touch'));
        expect(changed).toHaveBeenCalledWith('B');
    });

    it('disables web touch list dragging but preserves option taps', () => {
        const changed = vi.fn();
        const test = setup({
            maxVisibleOptions: 2,
            options: ['A', 'B', 'C', 'D'],
            onChange: changed,
        });
        const touch = (y: number) => ({
            ...test.pointer(10, y, 'touch'),
            touchDragEnabled: false,
        });
        test.click(10, 10);
        test.engine.pointerDown(touch(90));
        test.engine.pointerMove(touch(40));
        test.engine.pointerUp(touch(40));
        expect(test.scroll()).toBe(0);
        expect(changed).not.toHaveBeenCalled();
        test.engine.pointerDown(touch(55));
        test.engine.pointerUp(touch(55));
        expect(changed).toHaveBeenCalledWith('A');
    });
});
