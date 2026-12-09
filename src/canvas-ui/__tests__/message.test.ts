import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VNode } from '../types';

const mocks = vi.hoisted(() => ({
    engines: [] as Array<{
        nodes: VNode[];
        update: ReturnType<typeof vi.fn>;
        start: ReturnType<typeof vi.fn>;
        requestRender: ReturnType<typeof vi.fn>;
        destroy: ReturnType<typeof vi.fn>;
    }>,
}));

vi.mock('../engine', () => ({
    CanvasEngine: class {
        nodes: VNode[] = [];
        update = vi.fn((nodes: VNode[]) => {
            this.nodes = nodes;
        });
        start = vi.fn();
        requestRender = vi.fn();
        destroy = vi.fn();
        constructor() {
            mocks.engines.push(this);
        }
    },
}));
vi.mock('../input-bridge', () => ({ WebInputBridge: class {} }));

import { message } from '../components/Message';

function environment(height = 300) {
    const listeners = new Map<string, () => void>();
    const view = {
        innerWidth: 400,
        innerHeight: height,
        devicePixelRatio: 2,
        addEventListener: (type: string, callback: () => void) => listeners.set(type, callback),
        removeEventListener: (type: string) => listeners.delete(type),
    };
    const context = { setTransform: vi.fn() };
    const elements: FakeElement[] = [];
    const document = {
        defaultView: view,
        body: null as FakeElement | null,
        createElement: (tag: string) => {
            const element = new FakeElement(tag);
            elements.push(element);
            return element;
        },
    };
    class FakeElement {
        readonly ownerDocument = document;
        readonly style: Record<string, string> = {};
        readonly dataset: Record<string, string> = {};
        readonly children: FakeElement[] = [];
        width = 300;
        height = 150;
        removed = false;
        readonly tag: string;
        constructor(tag: string) {
            this.tag = tag;
        }
        append(...children: FakeElement[]) {
            this.children.push(...children);
        }
        appendChild(child: FakeElement) {
            this.children.push(child);
            return child;
        }
        remove() {
            this.removed = true;
        }
        setAttribute() {}
        getContext() {
            return context;
        }
    }
    document.body = new FakeElement('body');
    vi.stubGlobal('document', document);
    return { document, view, listeners, elements, context };
}

beforeEach(() => {
    vi.useFakeTimers();
    mocks.engines.length = 0;
});

afterEach(() => {
    message.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('page Message', () => {
    it('reports nullish arguments without creating an overlay', () => {
        environment();
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const handle = Reflect.apply(message.info, null, [null]);
        handle.close();
        Reflect.apply(message.info, null, ['Hello', { duration: null }]);
        expect(log).toHaveBeenNthCalledWith(
            1,
            '[canvas-ui] Skipped <Message>: property "content" is null.',
        );
        expect(log).toHaveBeenNthCalledWith(
            2,
            '[canvas-ui] Skipped <Message>: property "options.duration" is null.',
        );
        expect(mocks.engines).toHaveLength(0);
        log.mockRestore();
    });

    it('stacks messages, dismisses each independently and tears down the overlay', () => {
        const { elements, listeners } = environment();
        const firstClose = vi.fn();
        const secondClose = vi.fn();
        const first = message.info('First', { onClose: firstClose });
        message.success('Second', { duration: 0, onClose: secondClose });
        const engine = mocks.engines[0];
        expect(engine.nodes.map((node) => [node.props.title, node.props.y])).toEqual([
            ['First', 0],
            ['Second', 52],
        ]);
        expect(elements.find((element) => element.tag === 'canvas')?.width).toBe(640);
        vi.advanceTimersByTime(3000);
        expect(firstClose).toHaveBeenCalledOnce();
        expect(engine.nodes.map((node) => node.props.title)).toEqual(['Second']);
        first.close();
        expect(firstClose).toHaveBeenCalledOnce();
        (engine.nodes[0].props.onClose as () => void)();
        expect(secondClose).toHaveBeenCalledOnce();
        expect(engine.destroy).toHaveBeenCalledOnce();
        expect(elements.find((element) => 'canvasUiMessages' in element.dataset)?.removed).toBe(
            true,
        );
        expect(listeners.has('resize')).toBe(false);
    });

    it('replaces oldest messages when the viewport is full or shrinks', () => {
        const { view, listeners } = environment(130);
        const removed = vi.fn();
        message.info('One', { duration: 3, onClose: removed });
        message.warning('Two', { duration: 0 });
        message.error('Three', { duration: 0 });
        const engine = mocks.engines[0];
        expect(removed).toHaveBeenCalledOnce();
        vi.advanceTimersByTime(3000);
        expect(removed).toHaveBeenCalledOnce();
        expect(engine.nodes.map((node) => node.props.title)).toEqual(['Two', 'Three']);
        view.innerHeight = 75;
        listeners.get('resize')?.();
        expect(engine.nodes.map((node) => node.props.title)).toEqual(['Three']);
    });

    it('supports reentrant callbacks and cancels all remaining timers on destroy', () => {
        environment();
        const laterClose = vi.fn();
        const first = message.info('First', {
            onClose: () => message.success('Next', { onClose: laterClose }),
        });
        first.close();
        expect(mocks.engines).toHaveLength(2);
        expect(mocks.engines[1].nodes[0].props.title).toBe('Next');
        message.destroy();
        expect(laterClose).toHaveBeenCalledOnce();
        vi.advanceTimersByTime(5000);
        expect(laterClose).toHaveBeenCalledOnce();
    });

    it('rebuilds the backing Canvas when the device pixel ratio changes', () => {
        const { view, listeners, elements } = environment();
        const closed = vi.fn();
        message.success('High DPI', { duration: 0, onClose: closed });
        const canvas = elements.find((element) => element.tag === 'canvas');
        expect(canvas?.width).toBe(640);
        view.devicePixelRatio = 1;
        listeners.get('resize')?.();
        expect(mocks.engines[0].destroy).toHaveBeenCalledOnce();
        expect(mocks.engines[1].nodes[0].props.title).toBe('High DPI');
        expect(canvas?.width).toBe(320);
        expect(closed).not.toHaveBeenCalled();
    });

    it('validates input and does not create an overlay during import', () => {
        vi.stubGlobal('document', undefined);
        expect(() => message.info('Hello')).toThrow('browser document');
        expect(() => message.info('')).toThrow('non-empty');
        expect(() => message.info('Hello', { duration: -1 })).toThrow('duration');
        expect(() => message.info('Hello', { duration: 3000000 })).toThrow('duration');
        expect(mocks.engines).toHaveLength(0);
    });
});
