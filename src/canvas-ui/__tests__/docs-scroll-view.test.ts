import { describe, expect, it, vi } from 'vitest';
import demoScript from '../../../docs/assets/component-demo.js?raw';

type DemoEvent = {
    clientX: number;
    clientY: number;
    deltaY: number;
    key: string;
    pointerId: number;
    preventDefault: ReturnType<typeof vi.fn>;
};

function setupDemo(component = 'scroll-view') {
    const handlers = new Map<string, (event: DemoEvent) => void>();
    const text: string[] = [];
    const status = { textContent: '' };
    const context = new Proxy(
        {
            setTransform: () => {
                text.length = 0;
            },
            fillText: (value: string) => text.push(value),
        },
        {
            get(target, key) {
                return Reflect.get(target, key) ?? (() => {});
            },
        },
    );
    const canvas = {
        dataset: { component, lang: 'en' },
        style: {},
        classList: { add: vi.fn(), remove: vi.fn() },
        parentElement: { clientWidth: 328 },
        getContext: () => context,
        closest: () => ({ querySelector: () => status }),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 296 }),
        setPointerCapture: vi.fn(),
        addEventListener: (type: string, handler: (event: DemoEvent) => void) =>
            handlers.set(type, handler),
    };
    const window = {
        CanvasUIIconDemo: { ICON_NAMES: [], drawIcon: () => {} },
        devicePixelRatio: 1,
        addEventListener: () => {},
    };
    const document = {
        addEventListener: () => {},
        querySelectorAll: (selector: string) => (selector === '.demo-canvas' ? [canvas] : []),
    };
    class ResizeObserver {
        observe() {}
    }
    new Function('window', 'document', 'ResizeObserver', demoScript)(
        window,
        document,
        ResizeObserver,
    );

    function dispatch(type: string, values: Partial<DemoEvent> = {}) {
        const event: DemoEvent = {
            clientX: 40,
            clientY: 100,
            deltaY: 0,
            key: '',
            pointerId: 1,
            preventDefault: vi.fn(),
            ...values,
        };
        handlers.get(type)?.(event);
        return event;
    }

    return { canvas, dispatch, handlers, status, text };
}

describe('documentation ScrollView preview', () => {
    it('draws items and scrolls only within the viewport, passing wheel events at boundaries', () => {
        const demo = setupDemo();
        expect(demo.text).toContain('01  Canvas dashboard');
        expect(demo.text).not.toContain('10  Settings panel');

        const outside = demo.dispatch('wheel', { clientY: 50, deltaY: 100 });
        expect(outside.preventDefault).not.toHaveBeenCalled();

        const wheel = demo.dispatch('wheel', { deltaY: 100 });
        expect(wheel.preventDefault).toHaveBeenCalledOnce();
        expect(demo.status.textContent).toBe('Scroll position: 100 / 320');
        expect(demo.text).not.toContain('01  Canvas dashboard');
        expect(demo.text).toContain('06  Design system');

        demo.dispatch('wheel', { deltaY: 1000 });
        expect(demo.text).toContain('10  Settings panel');
        expect(demo.dispatch('wheel', { deltaY: 1 }).preventDefault).not.toHaveBeenCalled();
        expect(demo.dispatch('keydown', { key: 'ArrowUp' }).preventDefault).toHaveBeenCalledOnce();
        expect(demo.status.textContent).toBe('Scroll position: 280 / 320');
    });

    it('drags the scrollbar and clips row hit targets to the viewport', () => {
        const demo = setupDemo();
        demo.dispatch('wheel', { deltaY: 20 });
        demo.dispatch('pointerdown', { clientY: 285 });
        expect(demo.status.textContent).toBe('Scroll position: 20 / 320');

        demo.dispatch('pointerdown', { clientX: 280, clientY: 100 });
        expect(demo.canvas.setPointerCapture).toHaveBeenCalledWith(1);
        demo.dispatch('pointermove', { clientX: 280, clientY: 300 });
        expect(demo.status.textContent).toBe('Scroll position: 320 / 320');
        expect(demo.text).toContain('10  Settings panel');
        demo.dispatch('pointercancel');
        demo.dispatch('pointermove', { clientX: 280, clientY: 90 });
        expect(demo.status.textContent).toBe('Scroll position: 320 / 320');
    });

    it('does not add scrolling handlers to other component previews', () => {
        const demo = setupDemo('button');
        expect(demo.handlers.has('wheel')).toBe(false);
        expect(demo.text).toContain('Button');
    });

    it('shows and updates the InputNumber preview', () => {
        const demo = setupDemo('input-number');
        expect(demo.text).toContain('2');
        demo.dispatch('pointerdown', { clientX: 215, clientY: 155 });
        expect(demo.status.textContent).toBe('Value: 3');
        expect(demo.text).toContain('3');
    });

    it('shows a Stack preview and switches direction', () => {
        const demo = setupDemo('stack');
        expect(demo.text).toEqual(
            expect.arrayContaining(['Stack', 'Vertical', 'Horizontal', '1', '2', '3']),
        );
        demo.dispatch('pointerdown', { clientX: 160, clientY: 80 });
        expect(demo.status.textContent).toBe('Direction: horizontal');
        expect(demo.text).toEqual(expect.arrayContaining(['1', '2', '3']));
    });

    it('shows a Flex preview and changes the available width', () => {
        const demo = setupDemo('flex');
        expect(demo.text).toEqual(
            expect.arrayContaining(['Flex', 'Flexible input', 'Narrow container']),
        );
        demo.dispatch('pointerdown', { clientX: 40, clientY: 80 });
        expect(demo.status.textContent).toBe('Narrow container');
        expect(demo.text).toContain('Expand container');
    });

    it('shows all Alert variants and dismisses the closable example', () => {
        const demo = setupDemo('alert');
        expect(demo.text).toEqual(
            expect.arrayContaining([
                'Information',
                'Saved successfully',
                'Please check your input',
                'Save failed',
            ]),
        );
        demo.dispatch('pointerdown', { clientX: 260, clientY: 245 });
        expect(demo.status.textContent).toBe('Alert closed');
        expect(demo.text).not.toContain('Save failed');
        expect(demo.text).toContain('Information');
    });

    it('shows and automatically removes a Message preview', () => {
        vi.useFakeTimers();
        try {
            const demo = setupDemo('message');
            expect(demo.text.filter((text) => text === 'Information')).toHaveLength(1);
            demo.dispatch('pointerdown', { clientX: 40, clientY: 70 });
            expect(demo.status.textContent).toBe('Message shown for 3 seconds');
            expect(demo.text.filter((text) => text === 'Information')).toHaveLength(2);
            vi.advanceTimersByTime(3000);
            expect(demo.text.filter((text) => text === 'Information')).toHaveLength(1);
        } finally {
            vi.useRealTimers();
        }
    });
});
