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
    return { engine, click, wheel, pointer, snapshot: () => snapshot };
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
        test.click(10, 50);
        expect(changed).toHaveBeenCalledWith('C');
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
});
