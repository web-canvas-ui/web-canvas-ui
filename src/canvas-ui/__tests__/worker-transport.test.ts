import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CanvasPointerEvent, CanvasWheelEvent, VNode } from '../types';
import type {
    WorkerBridgeRequest,
    WorkerMediaLayout,
    WorkerRequest,
    WorkerResponse,
} from '../worker/protocol';

const mocks = vi.hoisted(() => ({
    update: vi.fn(),
    pointerDown: vi.fn(),
    pointerMove: vi.fn(),
    pointerUp: vi.fn(),
    pointerHitTest: vi.fn(),
    pointerHitsControl: vi.fn(),
    isCoalesciblePointerDrag: vi.fn(),
    isSliderDragging: vi.fn(),
    isGlassTabsDragging: vi.fn(),
    setPixelRatio: vi.fn(),
    setReducedMotion: vi.fn(),
    setAccessibilityEnabled: vi.fn(),
    requestRender: vi.fn(),
    start: vi.fn(),
    bridgeMount: vi.fn(),
    bridgeUpdate: vi.fn(),
    controlCarousel: vi.fn(),
}));

vi.mock('../engine', () => ({
    CanvasEngine: class {
        scene = { traverse: () => {}, hitRevision: -1, structureRevision: 0 };
        update = mocks.update;
        pointerDown = mocks.pointerDown;
        pointerMove = mocks.pointerMove;
        pointerUp = mocks.pointerUp;
        pointerHitTest = mocks.pointerHitTest;
        pointerHitsControl = mocks.pointerHitsControl;
        isCoalesciblePointerDrag = mocks.isCoalesciblePointerDrag;
        isSliderDragging = mocks.isSliderDragging;
        isGlassTabsDragging = mocks.isGlassTabsDragging;
        setPixelRatio = mocks.setPixelRatio;
        setReducedMotion = mocks.setReducedMotion;
        setAccessibilityEnabled = mocks.setAccessibilityEnabled;
        requestRender = mocks.requestRender;
        start = mocks.start;
        controlCarousel = mocks.controlCarousel;
    },
}));

vi.mock('../input-bridge', () => ({
    WebInputBridge: class {
        mount = mocks.bridgeMount;
        update = mocks.bridgeUpdate;
        afterRender() {}
        destroy() {}
    },
}));

import { WorkerCanvasEngine } from '../worker/client';
import { WorkerInputBridge } from '../worker/input-bridge';
import { createFormController } from '../components/Form/controller';
import { createCarouselController } from '../components/Carousel/controller';
import { SceneNode } from '../scene';
import { textControlLayout } from '../engine/nodes';
import { nodeTransform } from '../engine/transform';
import { emitCanvasViewPointerEvent } from '../engine/events';

class MockBitmap {
    width = 10;
    height = 10;
    close() {}
}

class MockWorker {
    messages: WorkerRequest[] = [];
    transfers: Transferable[][] = [];
    listener?: (event: { data: WorkerResponse }) => void;
    postMessage(message: WorkerRequest, transfer: Transferable[] = []) {
        this.messages.push(message);
        this.transfers.push(transfer);
    }
    addEventListener(type: string, listener: (event: { data: WorkerResponse }) => void) {
        if (type === 'message') this.listener = listener;
    }
    removeEventListener() {}
    terminate() {}
    emit(message: WorkerResponse) {
        this.listener?.({ data: message });
    }
}

class MockElement extends EventTarget {
    style: Record<string, string> = {};
    dataset: Record<string, string> = {};
    attributes: Record<string, string> = {};
    tagName = '';
    textContent: string | null = null;
    private classes = new Set<string>();
    classList = {
        toggle: (name: string, force: boolean) => {
            if (force) this.classes.add(name);
            else this.classes.delete(name);
            return force;
        },
        contains: (name: string) => this.classes.has(name),
        remove: (name: string) => this.classes.delete(name),
    };
    parentElement: MockElement | null = null;
    children: MockElement[] = [];
    setAttribute(name: string, value: string) {
        this.attributes[name] = value;
    }
    closest(): MockElement | null {
        return null;
    }
    contains(child: MockElement | null): boolean {
        return child === this || this.children.some((item) => item.contains(child));
    }
    appendChild(child: MockElement) {
        child.remove();
        child.parentElement = this;
        this.children.push(child);
        return child;
    }
    prepend(child: MockElement) {
        child.remove();
        child.parentElement = this;
        this.children.unshift(child);
    }
    replaceChildren(...children: MockElement[]) {
        for (const child of this.children) child.parentElement = null;
        this.children = [];
        for (const child of children) this.appendChild(child);
    }
    remove() {
        if (!this.parentElement) return;
        this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
        this.parentElement = null;
    }
}

class MockImage extends MockElement {
    src = '';
    naturalWidth = 0;
    naturalHeight = 0;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
}

class MockVideo extends MockElement {
    controlsList = new Set<string>();
    src = '';
    preload = '';
    playsInline = false;
    crossOrigin: string | null = null;
    readyState = 0;
    videoWidth = 100;
    videoHeight = 80;
    currentTime = 0;
    duration = 10;
    paused = true;
    ended = false;
    muted = false;
    loop = false;
    seeking = false;
    load = vi.fn();
    play = vi.fn(async () => {});
    pause = vi.fn();
    removeAttribute(name: string) {
        if (name === 'crossorigin') this.crossOrigin = null;
        if (name === 'src') this.src = '';
    }
}

function mediaFixture(
    onReady?: () => void,
    accessibility = false,
    guides: {
        development?: boolean;
        showGridGuides?: boolean;
        showComponentBounds?: boolean;
        touchEnabled?: boolean;
    } = {},
    setupDocument?: (document: object) => void,
) {
    const worker = new MockWorker();
    const videos: MockVideo[] = [];
    const canvasContexts: Array<{
        setTransform: ReturnType<typeof vi.fn>;
        transform: ReturnType<typeof vi.fn>;
        arc: ReturnType<typeof vi.fn>;
    }> = [];
    const document = Object.assign(new EventTarget(), {
        defaultView: null,
        activeElement: null as MockElement | null,
        createElement: (tag: string) => {
            if (tag === 'img') return new MockImage();
            if (tag === 'canvas') {
                const context = {
                    setTransform: vi.fn(),
                    transform: vi.fn(),
                    save: vi.fn(),
                    restore: vi.fn(),
                    beginPath: vi.fn(),
                    arc: vi.fn(),
                    fill: vi.fn(),
                    drawImage: vi.fn(),
                    moveTo: vi.fn(),
                    lineTo: vi.fn(),
                    stroke: vi.fn(),
                };
                canvasContexts.push(context);
                return Object.assign(new MockElement(), {
                    width: 0,
                    height: 0,
                    getContext: () => context,
                });
            }
            if (tag === 'video') {
                const video = new MockVideo();
                videos.push(video);
                return video;
            }
            return new MockElement();
        },
    });
    Object.assign(document, {
        createElementNS: (_namespace: string, tag: string) =>
            Object.assign(new MockElement(), { ownerDocument: document, tagName: tag }),
    });
    setupDocument?.(document);
    const overlay = Object.assign(new MockElement(), { ownerDocument: document });
    const surface = { width: 100, height: 100, getContext: () => ({ setTransform: vi.fn() }) };
    const canvas = Object.assign(new MockElement(), {
        width: 100,
        height: 100,
        style: { cursor: '', touchAction: '' },
        ownerDocument: document,
        getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 100,
            height: 100,
        }),
        getContext: () => ({}),
        transferControlToOffscreen: () => surface,
        setPointerCapture: vi.fn(),
        hasPointerCapture: vi.fn(() => false),
        releasePointerCapture: vi.fn(),
    });
    vi.stubGlobal('document', document);
    vi.stubGlobal('HTMLImageElement', MockImage);
    vi.stubGlobal(
        'Worker',
        class {
            constructor() {
                return worker;
            }
        },
    );
    const engine = new WorkerCanvasEngine({
        canvas: canvas as unknown as HTMLCanvasElement,
        overlay: overlay as unknown as HTMLDivElement,
        width: 100,
        height: 100,
        pixelRatio: 1,
        accessibility,
        onReady,
        ...guides,
    });
    return { worker, overlay, engine, videos, canvas, surface, canvasContexts, document };
}

function mediaLayout(type: 'image' | 'video', id: string, src: string): WorkerMediaLayout {
    return {
        type,
        id,
        src,
        layout: {
            width: 100,
            height: 80,
            transform: [1, 0, 0, 1, 15, 20],
            visible: true,
            clipPath: 'inset(5px)',
        },
        objectFit: 'cover',
        opacity: 1,
        controlsVisible: true,
    };
}

async function workerRuntimeFixture(touchEnabled = false) {
    const scope: {
        onmessage?: (event: { data: WorkerRequest }) => void;
        postMessage: ReturnType<typeof vi.fn>;
    } = { postMessage: vi.fn() };
    vi.stubGlobal('self', scope);
    vi.stubGlobal('ImageBitmap', MockBitmap);
    vi.stubGlobal(
        'createImageBitmap',
        vi.fn(async () => new MockBitmap()),
    );
    vi.stubGlobal(
        'OffscreenCanvas',
        class {
            getContext() {
                return { setTransform: vi.fn() };
            }
        },
    );
    const fixture = mediaFixture(undefined, false, { touchEnabled });
    await import('../worker/runtime');
    scope.onmessage?.({ data: fixture.worker.messages[0] });
    const update = async (tree: VNode[]) => {
        const previous = fixture.worker.messages.filter(
            (message) => message.type === 'update',
        ).length;
        fixture.engine.update(tree);
        await vi.waitFor(() =>
            expect(
                fixture.worker.messages.filter((message) => message.type === 'update'),
            ).toHaveLength(previous + 1),
        );
        const message = fixture.worker.messages.filter((item) => item.type === 'update')[previous];
        if (message.type !== 'update') throw new Error('Missing worker update.');
        scope.onmessage?.({ data: message });
        return message;
    };
    return { ...fixture, scope, update };
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
    mocks.update.mockReset();
    mocks.pointerDown.mockReset();
    mocks.pointerMove.mockReset();
    mocks.pointerUp.mockReset();
    mocks.pointerHitTest.mockReset();
    mocks.pointerHitsControl.mockReset();
    mocks.isCoalesciblePointerDrag.mockReset();
    mocks.isSliderDragging.mockReset();
    mocks.isGlassTabsDragging.mockReset();
    mocks.setPixelRatio.mockReset();
    mocks.requestRender.mockReset();
    mocks.start.mockReset();
    mocks.bridgeMount.mockReset();
    mocks.bridgeUpdate.mockReset();
    mocks.setAccessibilityEnabled.mockReset();
});

describe('worker component transport', () => {
    it('opts into web touch gestures and restores the original touch action', () => {
        const { worker, engine, canvas } = mediaFixture();
        expect(canvas.style.touchAction).toBe('');
        expect(worker.messages[0]).toMatchObject({ type: 'init', touchEnabled: false });

        engine.setTouchEnabled(true);
        expect(canvas.style.touchAction).toBe('none');
        expect(worker.messages.at(-1)).toEqual({ type: 'set-touch-enabled', enabled: true });
        const count = worker.messages.length;
        engine.setTouchEnabled(true);
        expect(worker.messages).toHaveLength(count);

        engine.setTouchEnabled(false);
        expect(canvas.style.touchAction).toBe('');
        expect(worker.messages.at(-1)).toEqual({ type: 'set-touch-enabled', enabled: false });
        engine.destroy();

        const enabled = mediaFixture(undefined, false, { touchEnabled: true });
        expect(enabled.canvas.style.touchAction).toBe('none');
        expect(enabled.worker.messages[0]).toMatchObject({ type: 'init', touchEnabled: true });
        enabled.engine.destroy();
        expect(enabled.canvas.style.touchAction).toBe('');
    });

    it('routes only enabled touch pointers through the web gesture coordinator', async () => {
        const { engine, scope } = await workerRuntimeFixture();
        const send = (action: 'down' | 'move' | 'up' | 'cancel', pointerType: string) => {
            scope.onmessage?.({
                data: {
                    type: 'pointer',
                    action,
                    event: { x: 20, y: 20, pointerId: 1, pointerType, customHitResults: {} },
                },
            });
        };
        send('down', 'touch');
        send('up', 'touch');
        expect(mocks.pointerHitTest).not.toHaveBeenCalled();

        scope.onmessage?.({ data: { type: 'set-touch-enabled', enabled: true } });
        send('down', 'mouse');
        send('up', 'mouse');
        expect(mocks.pointerHitTest).not.toHaveBeenCalled();
        send('down', 'touch');
        expect(mocks.pointerHitTest).toHaveBeenCalledOnce();
        scope.onmessage?.({ data: { type: 'set-touch-enabled', enabled: false } });
        send('move', 'touch');
        send('up', 'touch');
        send('down', 'touch');
        send('up', 'touch');
        expect(mocks.pointerHitTest).toHaveBeenCalledOnce();
        expect(mocks.pointerDown).toHaveBeenCalledTimes(4);
        expect(mocks.pointerUp).toHaveBeenCalledTimes(4);
        expect(mocks.pointerDown.mock.calls.map(([event]) => event.touchDragEnabled)).toEqual([
            false,
            undefined,
            true,
            false,
        ]);
        expect(mocks.pointerMove.mock.lastCall?.[0].touchDragEnabled).toBe(true);
        engine.destroy();
    });

    it('ignores a release for a pointer that is no longer active', () => {
        const { worker, engine, canvas } = mediaFixture();
        canvas.hasPointerCapture.mockReturnValue(true);
        canvas.releasePointerCapture.mockImplementation(() => {
            throw new DOMException('Pointer is no longer active', 'NotFoundError');
        });
        engine.pointerDown({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        const bridge = {
            type: 'bridge' as const,
            method: 'pointer-capture' as const,
            pointerId: 1,
            captureGestureId: down.gestureId,
        };
        worker.emit({ ...bridge, captured: true });
        expect(() => worker.emit({ ...bridge, captured: false })).not.toThrow();
        expect(canvas.releasePointerCapture).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('enables web gestures from the initial worker options', async () => {
        const { engine, scope } = await workerRuntimeFixture(true);
        scope.onmessage?.({
            data: {
                type: 'pointer',
                action: 'down',
                event: { x: 20, y: 20, pointerId: 1, pointerType: 'touch', customHitResults: {} },
            },
        });
        expect(mocks.pointerHitTest).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('converts web touch coordinates using the canvas CSS bounds', () => {
        const { worker, engine, canvas } = mediaFixture(undefined, false, { touchEnabled: true });
        canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 200 });
        engine.pointerDown({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 110,
            clientY: 70,
            pointerId: 1,
            pointerType: 'touch',
            preventDefault: vi.fn(),
        });
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'pointer',
            action: 'down',
            event: { x: 50, y: 25 },
        });
        engine.destroy();
    });

    it('controls grid labels and component outlines independently in development', () => {
        vi.stubEnv('NODE_ENV', 'development');
        const { engine, worker, overlay } = mediaFixture();

        engine.resize(250, 210, 1);
        engine.setGridGuides(true);
        expect(overlay.classList.contains('canvas-ui-alignment-guides')).toBe(true);
        const grid = overlay.children.find(
            (child) => 'data-canvas-grid-labels' in child.attributes,
        );
        expect(grid?.children.map((child) => child.textContent)).toEqual([
            '0',
            '100',
            '200',
            '100',
            '200',
        ]);
        expect(
            worker.messages.filter((message) => message.type === 'set-component-guides'),
        ).toEqual([]);

        engine.setComponentBounds(true);
        expect(worker.messages.at(-1)).toEqual({ type: 'set-component-guides', enabled: true });
        const componentSvg = overlay.children.find(
            (child) => child.tagName === 'svg' && child !== grid,
        );
        expect(componentSvg).toBeDefined();
        engine.setGridGuides(false);
        expect(overlay.classList.contains('canvas-ui-alignment-guides')).toBe(false);
        expect(overlay.children).not.toContain(grid);
        expect(overlay.children).toContain(componentSvg);
        engine.setGridGuides(true);
        engine.setComponentBounds(false);
        expect(overlay.classList.contains('canvas-ui-alignment-guides')).toBe(true);
        expect(overlay.children).not.toContain(componentSvg);
        expect(worker.messages.at(-1)).toEqual({ type: 'set-component-guides', enabled: false });
        engine.destroy();
    });

    it('does not enable either guide in production', () => {
        vi.stubEnv('NODE_ENV', 'production');
        const { engine, worker, overlay } = mediaFixture(undefined, false, {
            showGridGuides: true,
            showComponentBounds: true,
        });
        engine.setGridGuides(true);
        engine.setComponentBounds(true);
        expect(overlay.classList.contains('canvas-ui-alignment-guides')).toBe(false);
        expect(overlay.children.some((child) => child.tagName === 'svg')).toBe(false);
        expect(worker.messages[0]).toMatchObject({ type: 'init', showComponentBounds: false });
        expect(worker.messages.some((message) => message.type === 'set-component-guides')).toBe(
            false,
        );
        engine.destroy();
    });

    it('uses the adapter development mode when it is provided', () => {
        vi.stubEnv('NODE_ENV', 'production');
        const { engine, overlay, worker } = mediaFixture(undefined, false, {
            development: true,
            showGridGuides: true,
            showComponentBounds: true,
        });
        expect(overlay.classList.contains('canvas-ui-alignment-guides')).toBe(true);
        expect(worker.messages[0]).toMatchObject({ type: 'init', showComponentBounds: true });
        engine.destroy();
    });

    it('requests a redraw after the worker receives updated theme colors', async () => {
        const { scope } = await workerRuntimeFixture();
        mocks.requestRender.mockClear();

        scope.onmessage?.({
            data: {
                type: 'set-theme-colors',
                colors: { '--canvas-ui-collapse-header-background': '#abcdef' },
            },
        });

        expect(mocks.requestRender).toHaveBeenCalledOnce();
    });

    it('sends theme colors only when the computed tokens change', () => {
        let notifyMutation: () => void = () => {
            throw new Error('Theme observer was not installed.');
        };
        let color = '#123456';
        const { worker, engine } = mediaFixture(undefined, false, {}, (document) => {
            Object.assign(document, {
                styleSheets: [
                    {
                        cssRules: [{ style: { length: 1, item: () => '--canvas-ui-primary' } }],
                    },
                ],
                defaultView: {
                    MutationObserver: class {
                        constructor(callback: () => void) {
                            notifyMutation = callback;
                        }
                        observe() {}
                        disconnect() {}
                    },
                    getComputedStyle: () => ({ getPropertyValue: () => color }),
                },
            });
        });
        const themeMessages = () =>
            worker.messages.filter((message) => message.type === 'set-theme-colors');
        expect(themeMessages()).toMatchObject([{ colors: { '--canvas-ui-primary': '#123456' } }]);
        notifyMutation();
        expect(themeMessages()).toHaveLength(1);
        color = '#abcdef';
        notifyMutation();
        expect(themeMessages()).toHaveLength(2);
        expect(themeMessages()[1]).toMatchObject({
            colors: { '--canvas-ui-primary': '#abcdef' },
        });
        color = '';
        notifyMutation();
        expect(themeMessages()[2]).toMatchObject({ colors: {} });
        engine.destroy();
    });

    it('does not send non-serializable event callback return values to the worker', async () => {
        const { worker, engine } = mediaFixture();
        engine.update([
            {
                type: 'button',
                key: 'search',
                props: { onClick: () => ({ close: () => {} }) },
                children: [],
            },
        ]);
        await vi.waitFor(() =>
            expect(worker.messages.some((message) => message.type === 'update')).toBe(true),
        );
        const update = worker.messages.find((message) => message.type === 'update');
        if (!update || update.type !== 'update') throw new Error('Missing worker update.');
        const node = update.tree[0];
        if (node.type === 'grid-reference') throw new Error('Missing Button node.');
        const callbackId = node.props.onClick as {
            __canvasWorkerCallback: number;
        };

        worker.emit({
            type: 'callback',
            requestId: 1,
            callbackId: callbackId.__canvasWorkerCallback,
            args: [],
        });
        await vi.waitFor(() =>
            expect(worker.messages.some((message) => message.type === 'callback-result')).toBe(
                true,
            ),
        );
        const result = worker.messages.find((message) => message.type === 'callback-result');
        expect(result).toEqual({ type: 'callback-result', requestId: 1 });
        expect(() => structuredClone(result)).not.toThrow();
        engine.destroy();
    });

    it('controls a Carousel through a mounted controller', async () => {
        const { engine, update, worker, scope } = await workerRuntimeFixture();
        const controller = createCarouselController();
        await update([
            {
                type: 'carousel',
                key: 'carousel',
                props: { width: 100, height: 80, controller },
                children: [
                    { type: 'carouselItem', key: 'one', props: {}, children: [] },
                    { type: 'carouselItem', key: 'two', props: {}, children: [] },
                ],
            },
        ]);

        controller.previous();
        controller.next();
        controller.goTo(1);
        const commands = worker.messages.filter((message) => message.type === 'carousel-command');
        expect(commands).toMatchObject([
            { action: 'previous' },
            { action: 'next' },
            { action: 'go-to', index: 1 },
        ]);
        scope.onmessage?.({ data: commands[0] });
        expect(mocks.controlCarousel).toHaveBeenCalledWith(
            expect.stringMatching(/^carousel-/),
            'previous',
            undefined,
        );
        engine.destroy();
        expect(() => controller.next()).toThrow('not attached');
    });

    it('skips nullish CustomDraw props before serializing without dropping siblings', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { update, engine } = await workerRuntimeFixture();
        const message = await update([
            { type: 'customDraw', key: 'bad', props: { width: 10, height: 10 }, children: [] },
            { type: 'rect', key: 'good', props: { width: 10, height: 10 }, children: [] },
        ]);
        expect(log).toHaveBeenCalledWith(
            '[canvas-ui] Skipped <CustomDraw>: property "draw" is undefined.',
        );
        expect(message.tree).toMatchObject([
            { type: 'group', key: 'bad', props: { visible: false } },
            { type: 'rect', key: 'good' },
        ]);
        engine.destroy();
    });

    it('routes accessibility changes to the worker engine', async () => {
        const { scope } = await workerRuntimeFixture();
        scope.onmessage?.({ data: { type: 'set-accessibility', enabled: true } });
        expect(mocks.setAccessibilityEnabled).toHaveBeenCalledWith(true);
    });

    it('keeps accessibility callbacks usable across refreshes and reorder, but retires removed controls', () => {
        const post = vi.fn<(message: WorkerBridgeRequest) => void>();
        const bridge = new WorkerInputBridge(post);
        const layout = {
            width: 100,
            height: 30,
            visible: true,
            transform: [1, 0, 0, 1, 0, 0],
        } as const;
        const first = vi.fn();
        const latest = vi.fn();
        const other = vi.fn();
        const control = (id: string, activate: () => void) => ({
            id,
            kind: 'checkbox' as const,
            label: id,
            layout,
            disabled: false,
            activate,
        });
        const callbackId = (id: string): number => {
            const message = post.mock.lastCall?.[0];
            if (!message || message.method !== 'sync-accessibility')
                throw new Error('Missing accessibility snapshot.');
            const item = message.snapshot.controls.find((entry) => entry.id === id);
            const reference: unknown = item?.activate;
            if (typeof reference !== 'object' || reference === null)
                throw new Error('Missing callback reference.');
            return Number(Reflect.get(reference, '__canvasWorkerCallback'));
        };
        bridge.syncAccessibility({
            controls: [control('one', first), control('two', other)],
            order: ['one', 'two'],
        });
        const oldId = callbackId('one');
        bridge.syncAccessibility({
            controls: [control('two', other), control('one', latest)],
            order: ['two', 'one'],
        });
        expect(callbackId('one')).toBe(oldId);
        bridge.handleEvent('accessibility', String(oldId), []);
        expect(latest).toHaveBeenCalledOnce();
        expect(first).not.toHaveBeenCalled();

        bridge.syncAccessibility({ controls: [control('two', other)], order: ['two'] });
        bridge.handleEvent('accessibility', String(oldId), []);
        expect(latest).toHaveBeenCalledOnce();
    });

    it('preserves newer native input against stale worker updates without dropping layout changes', () => {
        const { worker, engine } = mediaFixture();
        mocks.bridgeMount.mockReturnValue(() => {});
        const layout = {
            width: 100,
            height: 30,
            visible: true,
            transform: [1, 0, 0, 1, 0, 0],
        } as const;
        worker.emit({
            type: 'bridge',
            method: 'mount',
            id: 'input:test',
            props: { value: 'old' },
            layout,
        });
        const events = mocks.bridgeMount.mock.calls[0][3];
        events.input('new', 3);
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'bridge-event',
            event: 'input',
            revision: 1,
        });
        worker.emit({
            type: 'bridge',
            method: 'update',
            id: 'input:test',
            props: { value: 'old', disabled: true },
            layout: { ...layout, width: 120 },
            inputRevision: 0,
        });
        expect(mocks.bridgeUpdate).toHaveBeenLastCalledWith(
            'input:test',
            { value: 'new', disabled: true },
            { ...layout, width: 120 },
        );
        worker.emit({
            type: 'bridge',
            method: 'update',
            id: 'input:test',
            props: { value: 'controlled' },
            layout,
            inputRevision: 1,
        });
        expect(mocks.bridgeUpdate).toHaveBeenLastCalledWith(
            'input:test',
            { value: 'controlled' },
            layout,
        );
        engine.destroy();
    });

    it('skips unchanged unfocused input updates but preserves focus, edits and layout changes', () => {
        const post = vi.fn();
        const bridge = new WorkerInputBridge(post);
        const layout = {
            width: 100,
            height: 30,
            visible: true,
            transform: [1, 0, 0, 1, 0, 0],
        } as const;
        const events = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        const dispose = bridge.mount('input:test', { value: 'a' }, layout, events);
        post.mockClear();
        bridge.update(
            'input:test',
            { value: 'a' },
            { ...layout, transform: [...layout.transform] },
        );
        expect(post).not.toHaveBeenCalled();

        bridge.update('input:test', { value: 'a' }, { ...layout, width: 120 });
        bridge.update('input:test', { value: 'b' }, { ...layout, width: 120 });
        expect(post).toHaveBeenCalledTimes(2);
        post.mockClear();

        bridge.handleEvent('input:test', 'focus', undefined);
        bridge.update('input:test', { value: 'b' }, { ...layout, width: 120 });
        expect(post).toHaveBeenCalledOnce();
        bridge.handleEvent('input:test', 'blur', undefined);
        post.mockClear();
        bridge.update('input:test', { value: 'b' }, { ...layout, width: 120 });
        expect(post).toHaveBeenCalledOnce();

        bridge.handleEvent('input:test', 'input', { value: 'changed', cursor: 7 });
        post.mockClear();
        bridge.update('input:test', { value: 'b' }, { ...layout, width: 120 });
        expect(post).toHaveBeenCalledOnce();
        dispose();
    });

    it('does not suppress updates for mutable input props or textarea layouts', () => {
        const post = vi.fn();
        const bridge = new WorkerInputBridge(post);
        const layout = {
            width: 100,
            height: 30,
            visible: true,
            transform: [1, 0, 0, 1, 0, 0],
        } as const;
        const events = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        const props = { value: 'a', metadata: { changed: false } };
        bridge.mount('input:test', props, layout, events);
        post.mockClear();
        props.metadata.changed = true;
        bridge.update('input:test', props, layout);
        expect(post).toHaveBeenCalledOnce();

        bridge.mount('textarea:test', { value: 'a' }, layout, events);
        post.mockClear();
        bridge.update('textarea:test', { value: 'a' }, layout);
        expect(post).toHaveBeenCalledOnce();
    });

    it('delivers browser textarea layout snapshots to the worker input events', () => {
        const bridge = new WorkerInputBridge(vi.fn());
        const textareaLayout = vi.fn();
        bridge.mount(
            'textarea:test',
            { value: 'abc-def' },
            { width: 100, height: 50, visible: true, transform: [1, 0, 0, 1, 0, 0] },
            {
                input: vi.fn(),
                selection: vi.fn(),
                focus: vi.fn(),
                blur: vi.fn(),
                scroll: vi.fn(),
                textareaLayout,
            },
        );
        const snapshot = {
            text: 'abc-def',
            font: '14px sans-serif',
            width: 84,
            cursor: 7,
            layout: { lines: [], caret: { row: 0, x: 0 } },
        };
        bridge.handleEvent('textarea:test', 'textareaLayout', snapshot);
        expect(textareaLayout).toHaveBeenCalledExactlyOnceWith(snapshot);
    });

    it('notifies once after the worker completes its first render', () => {
        const onReady = vi.fn();
        const { worker } = mediaFixture(onReady);

        worker.emit({ type: 'ready' });
        worker.emit({ type: 'ready' });

        expect(onReady).toHaveBeenCalledTimes(1);
    });

    it('posts ready after the worker completes its first render', async () => {
        const { scope } = await workerRuntimeFixture();
        const afterRender = mocks.start.mock.calls[0]?.[0] as (() => void) | undefined;
        if (!afterRender) throw new Error('Worker render callback was not registered.');

        expect(scope.postMessage).not.toHaveBeenCalledWith({ type: 'ready' });
        afterRender();
        afterRender();

        expect(
            scope.postMessage.mock.calls.filter(([message]) => message.type === 'ready'),
        ).toHaveLength(1);
    });

    it('transfers the visible canvas once and resizes it through the worker', () => {
        const { worker, engine, surface } = mediaFixture();
        expect(worker.messages[0]).toMatchObject({
            type: 'init',
            canvas: surface,
            accessibility: false,
        });
        expect(worker.transfers[0]).toEqual([surface]);
        engine.resize(200, 150, 2);
        expect(worker.messages).toContainEqual({
            type: 'resize',
            width: 200,
            height: 150,
            pixelRatio: 2,
        });
        engine.resize(200, 150, 2);
        expect(worker.messages.filter((message) => message.type === 'resize')).toHaveLength(1);
        engine.destroy();
    });

    it('initializes and updates the accessibility setting through the worker', () => {
        const { worker, engine } = mediaFixture(undefined, true);
        expect(worker.messages[0]).toMatchObject({ type: 'init', accessibility: true });

        engine.setAccessibilityEnabled(false);
        expect(worker.messages).toContainEqual({ type: 'set-accessibility', enabled: false });
        engine.destroy();
    });

    it('draws directly to the transferred surface and resizes it in the worker', async () => {
        const { worker, surface, scope } = await workerRuntimeFixture();
        expect(
            scope.postMessage.mock.calls.filter(([message]) => message.type === 'error'),
        ).toEqual([]);
        const afterRender = mocks.start.mock.calls[0][0] as () => void;
        afterRender();
        expect(scope.postMessage.mock.calls.some(([message]) => message.type === 'bitmap')).toBe(
            false,
        );
        scope.onmessage?.({
            data: { type: 'resize', width: 200, height: 150, pixelRatio: 2 },
        });
        expect([surface.width, surface.height]).toEqual([400, 300]);
        expect(mocks.setPixelRatio).toHaveBeenCalledWith(2);
        expect(mocks.requestRender).toHaveBeenCalled();
        expect(worker.messages[0].type).toBe('init');
    });

    it('coalesces repeated redraw tree updates until the worker acknowledges them', async () => {
        const { worker, engine } = mediaFixture();
        engine.requestRender();
        engine.requestRender();
        engine.requestRender();
        await vi.waitFor(() =>
            expect(worker.messages.filter((message) => message.type === 'update')).toHaveLength(1),
        );
        expect(worker.messages.filter((message) => message.type === 'request-render')).toHaveLength(
            1,
        );
        const first = worker.messages.find((message) => message.type === 'update');
        if (!first || first.type !== 'update' || first.refreshId === undefined)
            throw new Error('Missing refresh update.');
        worker.emit({ type: 'refresh-complete', id: first.refreshId });
        await vi.waitFor(() =>
            expect(worker.messages.filter((message) => message.type === 'update')).toHaveLength(2),
        );
        expect(worker.messages.filter((message) => message.type === 'request-render')).toHaveLength(
            2,
        );
        const second = worker.messages.filter((message) => message.type === 'update')[1];
        if (second.type !== 'update' || second.refreshId === undefined)
            throw new Error('Missing pending refresh update.');
        worker.emit({ type: 'refresh-complete', id: second.refreshId });
        await Promise.resolve();
        expect(worker.messages.filter((message) => message.type === 'update')).toHaveLength(2);
        engine.destroy();
    });

    it('acknowledges pointer handling and reports coalescible drag detection', async () => {
        const { worker, engine, scope, canvas } = await workerRuntimeFixture();
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 97,
            clientY: 5,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        mocks.isCoalesciblePointerDrag.mockReturnValue(true);
        engine.pointerDown(pointer);
        const down = worker.messages.find(
            (message) => message.type === 'pointer' && message.action === 'down',
        );
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        scope.onmessage?.({ data: down });
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        engine.pointerMove({ ...pointer, clientY: 30 });
        const move = worker.messages.at(-1);
        if (!move || move.type !== 'pointer') throw new Error('Missing pointer move.');
        scope.onmessage?.({ data: move });
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'pointer-move-result',
            gestureId: down.gestureId,
            pointerId: 1,
        });
        expect(mocks.pointerMove).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('tags worker capture and release messages with their pointer gesture', async () => {
        const { worker, engine, scope, canvas } = await workerRuntimeFixture();
        mocks.pointerDown.mockImplementationOnce((event: CanvasPointerEvent) => {
            event.currentTarget.setPointerCapture(event.pointerId);
        });
        mocks.pointerMove.mockImplementationOnce((event: CanvasPointerEvent) => {
            event.currentTarget.setPointerCapture(event.pointerId);
        });
        mocks.pointerUp.mockImplementationOnce((event: CanvasPointerEvent) => {
            event.currentTarget.releasePointerCapture(event.pointerId);
        });
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(pointer);
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        scope.onmessage?.({ data: down });
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'bridge',
            method: 'pointer-capture',
            pointerId: 1,
            captureGestureId: down.gestureId,
            captured: true,
        });
        worker.emit({
            type: 'pointer-down-result',
            pointerId: 1,
            gestureId: down.gestureId,
            coalescible: false,
        });
        engine.pointerMove({ ...pointer, clientX: 30 });
        const move = worker.messages.at(-1);
        if (!move || move.type !== 'pointer') throw new Error('Missing pointer move.');
        scope.onmessage?.({ data: move });
        expect(
            scope.postMessage.mock.calls.filter(
                ([message]) => message.method === 'pointer-capture' && message.captured,
            ),
        ).toHaveLength(2);
        expect(scope.postMessage).toHaveBeenLastCalledWith({
            type: 'bridge',
            method: 'pointer-capture',
            pointerId: 1,
            captureGestureId: down.gestureId,
            captured: true,
        });
        engine.pointerUp(pointer);
        const up = worker.messages.at(-1);
        if (!up || up.type !== 'pointer') throw new Error('Missing pointer up.');
        scope.onmessage?.({ data: up });
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'bridge',
            method: 'pointer-capture',
            pointerId: 1,
            captureGestureId: down.gestureId,
            captured: false,
        });
        engine.destroy();
    });

    it('acknowledges slider moves immediately so the latest position can reach the next frame', async () => {
        const { worker, engine, scope, canvas } = await workerRuntimeFixture();
        const requestFrame = vi.fn();
        vi.stubGlobal('requestAnimationFrame', requestFrame);
        mocks.isCoalesciblePointerDrag.mockReturnValue(true);
        mocks.isSliderDragging.mockReturnValue(true);
        const pointer = (x: number) => ({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: x,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(0));
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        scope.onmessage?.({ data: down });
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        engine.pointerMove(pointer(10));
        const firstMove = worker.messages.at(-1);
        if (!firstMove || firstMove.type !== 'pointer') throw new Error('Missing pointer move.');
        engine.pointerMove(pointer(20));
        engine.pointerMove(pointer(30));
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(2);
        scope.onmessage?.({ data: firstMove });
        expect(requestFrame).not.toHaveBeenCalled();
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'pointer-move-result',
            gestureId: down.gestureId,
            pointerId: 1,
        });
        worker.emit({ type: 'pointer-move-result', gestureId: down.gestureId, pointerId: 1 });
        expect(worker.messages.at(-1)).toMatchObject({ action: 'move', event: { x: 30 } });
        engine.pointerMove(pointer(40));
        engine.pointerMove(pointer(50));
        engine.pointerUp(pointer(50));
        const pointers = worker.messages.filter((message) => message.type === 'pointer');
        expect(pointers.map((message) => [message.action, message.event.x])).toEqual([
            ['down', 0],
            ['move', 10],
            ['move', 30],
            ['move', 50],
            ['up', 50],
        ]);
        worker.emit({ type: 'pointer-move-result', gestureId: down.gestureId, pointerId: 1 });
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(5);
        engine.destroy();
    });

    it('acknowledges GlassTabs moves on the next animation frame', async () => {
        const { worker, engine, scope, canvas } = await workerRuntimeFixture();
        let frame: FrameRequestCallback | undefined;
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
            frame = callback;
            return 1;
        });
        mocks.isCoalesciblePointerDrag.mockReturnValue(true);
        mocks.isGlassTabsDragging.mockReturnValue(true);
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(pointer);
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        scope.onmessage?.({ data: down });
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        engine.pointerMove({ ...pointer, clientX: 60 });
        engine.pointerMove({ ...pointer, clientX: 100 });
        const move = worker.messages.at(-1);
        if (!move || move.type !== 'pointer') throw new Error('Missing pointer move.');
        scope.onmessage?.({ data: move });
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(2);
        expect(scope.postMessage).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'pointer-move-result' }),
        );
        if (!frame) throw new Error('Missing animation frame.');
        frame(16);
        expect(scope.postMessage).toHaveBeenCalledWith({
            type: 'pointer-move-result',
            gestureId: down.gestureId,
            pointerId: 1,
        });
        worker.emit({ type: 'pointer-move-result', gestureId: down.gestureId, pointerId: 1 });
        expect(worker.messages.at(-1)).toMatchObject({ action: 'move', event: { x: 100 } });
        engine.destroy();
    });

    it('coalesces scrollbar moves while preserving the last position and release', () => {
        const { worker, engine, canvas } = mediaFixture();
        const pointer = (y: number) => ({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 97,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(5));
        engine.pointerMove(pointer(10));
        engine.pointerMove(pointer(20));
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(1);
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        engine.pointerMove(pointer(30));
        engine.pointerMove(pointer(40));
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(2);
        worker.emit({ type: 'pointer-move-result', gestureId: down.gestureId, pointerId: 1 });
        engine.pointerMove(pointer(50));
        engine.pointerMove(pointer(60));
        engine.pointerUp(pointer(60));
        const messages = worker.messages.filter((message) => message.type === 'pointer');
        expect(messages.map((message) => [message.action, message.event.y])).toEqual([
            ['down', 5],
            ['move', 20],
            ['move', 40],
            ['move', 60],
            ['up', 60],
        ]);
        worker.emit({ type: 'pointer-move-result', gestureId: down.gestureId, pointerId: 1 });
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(5);
        engine.destroy();
    });

    it('preserves ordinary pointer events and handles a release before drag detection', () => {
        const { worker, engine, canvas } = mediaFixture();
        const pointer = (y: number) => ({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(5));
        engine.pointerMove(pointer(10));
        engine.pointerMove(pointer(20));
        engine.pointerUp(pointer(20));
        let down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: false,
        });
        expect(
            worker.messages
                .filter((message) => message.type === 'pointer')
                .map((message) => [message.action, message.event.y]),
        ).toEqual([
            ['down', 5],
            ['move', 10],
            ['move', 20],
            ['up', 20],
        ]);

        engine.pointerDown(pointer(5));
        engine.pointerMove(pointer(10));
        engine.pointerMove(pointer(20));
        engine.pointerUp(pointer(20));
        engine.pointerMove(pointer(30));
        down = worker.messages.filter((message) => message.type === 'pointer').at(-1);
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing second pointer down.');
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        expect(
            worker.messages
                .filter((message) => message.type === 'pointer')
                .slice(4)
                .map((message) => [message.action, message.event.y]),
        ).toEqual([
            ['down', 5],
            ['move', 20],
            ['up', 20],
            ['move', 30],
        ]);
        engine.destroy();
    });

    it('ignores a capture request delivered after the pointer has been released', () => {
        const { worker, engine, canvas } = mediaFixture();
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'touch',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(pointer);
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        engine.pointerUp(pointer);
        worker.emit({
            type: 'bridge',
            method: 'pointer-capture',
            pointerId: 1,
            captureGestureId: down.gestureId,
            captured: true,
        });
        expect(canvas.setPointerCapture).not.toHaveBeenCalled();
        worker.emit({
            type: 'pointer-down-result',
            pointerId: 1,
            gestureId: down.gestureId,
            coalescible: false,
        });
        expect(worker.messages.filter((message) => message.type === 'pointer')).toMatchObject([
            { action: 'down' },
            { action: 'up', event: { captureGestureId: down.gestureId } },
        ]);
        engine.destroy();
    });

    it('does not apply stale capture or release requests to a reused pointer ID', () => {
        const { worker, engine, canvas } = mediaFixture();
        canvas.hasPointerCapture.mockReturnValue(true);
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        const capture = (id: number, captured: boolean) =>
            worker.emit({
                type: 'bridge',
                method: 'pointer-capture',
                pointerId: 1,
                captureGestureId: id,
                captured,
            });
        engine.pointerDown(pointer);
        const first = worker.messages.find((message) => message.type === 'pointer');
        if (!first || first.type !== 'pointer' || first.gestureId === undefined)
            throw new Error('Missing first pointer down.');
        capture(first.gestureId, true);
        engine.pointerUp(pointer);
        engine.pointerDown(pointer);
        const second = worker.messages.filter((message) => message.type === 'pointer').at(-1);
        if (!second || second.type !== 'pointer' || second.gestureId === undefined)
            throw new Error('Missing second pointer down.');
        capture(first.gestureId, false);
        expect(canvas.releasePointerCapture).not.toHaveBeenCalled();
        capture(first.gestureId, true);
        capture(second.gestureId, true);
        expect(canvas.setPointerCapture).toHaveBeenCalledTimes(2);
        capture(first.gestureId, false);
        expect(canvas.releasePointerCapture).not.toHaveBeenCalled();
        capture(second.gestureId, false);
        expect(canvas.releasePointerCapture).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('cancels the worker gesture when the browser pointer has already ended', () => {
        const { worker, engine, canvas } = mediaFixture();
        canvas.setPointerCapture.mockImplementation(() => {
            throw new DOMException('Pointer is no longer active', 'NotFoundError');
        });
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'touch',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(pointer);
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        engine.pointerMove({ ...pointer, clientY: 30 });
        expect(() =>
            worker.emit({
                type: 'bridge',
                method: 'pointer-capture',
                pointerId: 1,
                captureGestureId: down.gestureId,
                captured: true,
            }),
        ).not.toThrow();
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'pointer',
            action: 'cancel',
            event: { pointerId: 1, y: 30, captureGestureId: down.gestureId, buttons: 0 },
        });
        worker.emit({
            type: 'pointer-down-result',
            pointerId: 1,
            gestureId: down.gestureId,
            coalescible: true,
        });
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(2);
        engine.destroy();
    });

    it('propagates unexpected pointer capture errors', () => {
        const { worker, engine, canvas } = mediaFixture();
        canvas.setPointerCapture.mockImplementation(() => {
            throw new DOMException('Unexpected failure', 'SecurityError');
        });
        engine.pointerDown({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        expect(() =>
            worker.emit({
                type: 'bridge',
                method: 'pointer-capture',
                pointerId: 1,
                captureGestureId: down.gestureId,
                captured: true,
            }),
        ).toThrow('Unexpected failure');
        engine.destroy();
    });

    it('bounds pending drag messages and preserves the latest position on release', () => {
        const { worker, engine, canvas } = mediaFixture();
        const pointer = (x: number) => ({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: x,
            clientY: 20,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(0));
        const down = worker.messages.find((message) => message.type === 'pointer');
        if (!down || down.type !== 'pointer' || down.gestureId === undefined)
            throw new Error('Missing pointer down.');
        worker.emit({
            type: 'pointer-down-result',
            gestureId: down.gestureId,
            pointerId: 1,
            coalescible: true,
        });
        for (let x = 1; x <= 1000; x++) engine.pointerMove(pointer(x));
        expect(worker.messages.filter((message) => message.type === 'pointer')).toHaveLength(2);
        engine.pointerUp(pointer(1001));
        expect(
            worker.messages
                .filter((message) => message.type === 'pointer')
                .map((message) => [message.action, message.event.x]),
        ).toEqual([
            ['down', 0],
            ['move', 1],
            ['move', 1000],
            ['up', 1001],
        ]);
        engine.destroy();
    });

    it('forwards CanvasView pointer coordinates and restores the original source for each callback', async () => {
        const { worker, engine, scope, update, canvas } = await workerRuntimeFixture();
        const callback = vi.fn();
        const source = () => ({
            nodeName: 'CANVAS',
            width: 10,
            height: 10,
            getContext: () => ({}),
        });
        const sources = [source(), source()];
        await update(
            sources.map((item) => ({
                type: 'canvasView',
                key: null,
                props: { source: item, width: 40, height: 20, onPointerEvent: callback },
                children: [],
            })),
        );
        const decoded = mocks.update.mock.lastCall?.[0] as VNode[];
        const pointer = {
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 10,
            pointerId: 7,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        for (const [index, item] of decoded.entries()) {
            emitCanvasViewPointerEvent(
                'pointermove',
                new SceneNode('canvasView', item.props),
                20,
                10,
                pointer,
            );
            const message = scope.postMessage.mock.lastCall?.[0] as WorkerResponse;
            expect(message.type).toBe('callback');
            if (message.type !== 'callback') throw new Error('Missing pointer callback.');
            expect(message.args[0]).not.toHaveProperty('source');
            expect(() => structuredClone(message)).not.toThrow();
            worker.emit(message);
            expect(callback).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    type: 'pointermove',
                    source: sources[index],
                    sourceX: 5,
                    sourceY: 5,
                    sourceWidth: 10,
                    sourceHeight: 10,
                    pointerId: 7,
                }),
            );
        }
        emitCanvasViewPointerEvent(
            'pointermove',
            new SceneNode('canvasView', {
                source: sources[0],
                width: 40,
                height: 20,
                onPointerEvent: callback,
            }),
            20,
            10,
            pointer,
        );
        expect(callback).toHaveBeenLastCalledWith(
            expect.objectContaining({ source: sources[0], sourceX: 5, sourceY: 5 }),
        );
        engine.destroy();
    });

    it('does not show pointer feedback when clicking targets that have not opted in', () => {
        const { worker, overlay, engine, canvas } = mediaFixture();
        worker.emit({
            type: 'hit-snapshot',
            snapshot: {
                revision: 1,
                entries: [
                    {
                        key: 'table-cell',
                        kind: 'text',
                        bounds: [0, 0, 40, 40],
                        order: 1,
                        cursor: null,
                        feedback: false,
                    },
                    {
                        key: 'table-row-select',
                        kind: 'checkbox',
                        bounds: [50, 0, 90, 40],
                        order: 2,
                        cursor: 'pointer',
                        feedback: false,
                    },
                    {
                        key: 'custom-draw',
                        kind: 'customDraw',
                        bounds: [0, 50, 40, 90],
                        order: 3,
                        cursor: 'pointer',
                        feedback: false,
                    },
                ],
            },
        });

        for (const [clientX, clientY] of [
            [20, 20],
            [60, 20],
            [20, 60],
        ]) {
            const pointerEvent = {
                currentTarget: canvas as unknown as HTMLCanvasElement,
                clientX,
                clientY,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            };
            engine.pointerDown(pointerEvent);
            expect(overlay.children[0].style.display).toBe('none');
            engine.pointerUp(pointerEvent);
        }
        engine.destroy();
    });

    it('does not change native input focus when the canvas is pressed', () => {
        class Input extends MockElement {
            type = 'text';
        }
        vi.stubGlobal('HTMLInputElement', Input);
        const { overlay, engine, canvas, document } = mediaFixture();
        const input = new Input();
        overlay.appendChild(input);
        const press = (eventTarget: object) => {
            const event = new Event('pointerdown', { cancelable: true });
            Object.defineProperty(event, 'target', { value: eventTarget });
            document.dispatchEvent(event);
            return event;
        };
        document.activeElement = input;
        expect(press(canvas).defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(input);
        expect(press(new MockElement()).defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(input);
        engine.destroy();
    });

    it('allows page scrolling at ScrollView boundaries and respects nested scrollable views', () => {
        const { worker, engine, canvas } = mediaFixture();
        const view = (scrollTop: number, maxScroll: number) => ({
            callbackId: -1,
            transform: [1, 0, 0, 1, 0, 0] as const,
            width: 100,
            height: 100,
            scrollTop,
            maxScroll,
        });

        const wheel = (deltaY: number) => {
            const preventDefault = vi.fn();
            engine.wheel({
                currentTarget: canvas as unknown as HTMLCanvasElement,
                clientX: 20,
                clientY: 30,
                deltaY,
                preventDefault,
            } as CanvasWheelEvent);
            return preventDefault;
        };
        worker.emit({ type: 'custom-hit-descriptors', descriptors: [view(0, 100)] });
        expect(wheel(-10)).not.toHaveBeenCalled();
        expect(wheel(10)).toHaveBeenCalledOnce();
        worker.emit({ type: 'custom-hit-descriptors', descriptors: [view(100, 100)] });
        expect(wheel(10)).not.toHaveBeenCalled();
        expect(wheel(-10)).toHaveBeenCalledOnce();
        worker.emit({
            type: 'custom-hit-descriptors',
            descriptors: [view(100, 100), { ...view(20, 200), callbackId: -2 }],
        });
        expect(wheel(10)).toHaveBeenCalledOnce();
        worker.emit({ type: 'custom-hit-descriptors', descriptors: [view(0, 0)] });
        expect(wheel(10)).not.toHaveBeenCalled();
        worker.emit({
            type: 'custom-hit-descriptors',
            descriptors: [
                {
                    ...view(0, 100),
                    clips: [{ transform: [1, 0, 0, 1, 0, 0], width: 10, height: 100 }],
                },
            ],
        });
        expect(wheel(10)).not.toHaveBeenCalled();
        worker.emit({
            type: 'custom-hit-descriptors',
            descriptors: [{ ...view(0, 100), transform: [1, 0, 0, -1, 0, 100] }],
        });
        expect(wheel(10)).not.toHaveBeenCalled();
        expect(wheel(-10)).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('only installs the slider touch listener while touch dragging is enabled', () => {
        const { worker, engine, canvas } = mediaFixture();
        worker.emit({
            type: 'hit-snapshot',
            snapshot: {
                revision: 1,
                entries: [],
                touchSliderRegions: [
                    [10, 10, 40, 30],
                    [10, 50, 40, 70],
                ],
            },
        });
        const touchStart = (clientX: number, clientY: number) => {
            const event = new Event('touchstart', { cancelable: true });
            Object.defineProperty(event, 'changedTouches', {
                value: [{ clientX, clientY }],
            });
            canvas.dispatchEvent(event);
            return event.defaultPrevented;
        };
        expect(touchStart(20, 20)).toBe(false);
        engine.setTouchEnabled(true);
        expect(touchStart(20, 20)).toBe(true);
        expect(touchStart(20, 60)).toBe(true);
        expect(touchStart(60, 20)).toBe(false);
        expect(touchStart(50, 50)).toBe(false);
        engine.setTouchEnabled(false);
        expect(touchStart(20, 20)).toBe(false);
        engine.setTouchEnabled(true);
        engine.destroy();
        expect(touchStart(20, 20)).toBe(false);
    });

    it('prevents page scrolling while the pointer is over a scrollable dropdown popup', () => {
        const { worker, engine, canvas } = mediaFixture();
        worker.emit({
            type: 'hit-snapshot',
            snapshot: {
                revision: 1,
                entries: [],
                scrollRegions: [[10, 20, 90, 80]],
            },
        });
        const preventDefault = vi.fn();
        engine.wheel({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 20,
            clientY: 30,
            deltaY: 10,
            preventDefault,
        } as CanvasWheelEvent);
        expect(preventDefault).toHaveBeenCalledOnce();
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'wheel',
            x: 20,
            y: 30,
            deltaY: 10,
        });
        const outsidePreventDefault = vi.fn();
        engine.wheel({
            currentTarget: canvas as unknown as HTMLCanvasElement,
            clientX: 5,
            clientY: 5,
            deltaY: 10,
            preventDefault: outsidePreventDefault,
        } as CanvasWheelEvent);
        expect(outsidePreventDefault).not.toHaveBeenCalled();
        engine.destroy();
    });

    it('reuses unchanged virtual grids, but resends changed, removed, or explicitly refreshed grids', async () => {
        const { worker, engine, scope, update } = await workerRuntimeFixture();
        const makeGrid = (token: number, label: string): VNode => ({
            type: 'grid',
            key: 'grid',
            props: { virtual: true, _gridCacheToken: token },
            children: [
                {
                    type: 'button',
                    key: 'item',
                    props: { text: label, onClick: vi.fn() },
                    children: [],
                },
            ],
        });
        const grid = makeGrid(1, 'first');
        const sibling: VNode = { type: 'text', key: null, props: { text: 'one' }, children: [] };
        const first = await update([grid, sibling]);
        expect(first.tree[0].type).toBe('grid');
        expect(first.tree[0]).toHaveProperty('gridCacheId');
        const decoded = mocks.update.mock.lastCall?.[0] as VNode[];
        const original = decoded[0];

        const second = await update([grid, { ...sibling, props: { text: 'two' } }]);
        expect(second.tree[0]).toEqual({
            type: 'grid-reference',
            gridCacheId: expect.any(Number),
        });
        const reused = mocks.update.mock.lastCall?.[0] as VNode[];
        expect(reused[0]).toBe(original);
        expect(reused[0].children[0].props.onClick).toBe(original.children[0].props.onClick);
        expect(reused[1].props.text).toBe('two');

        const replacement = makeGrid(2, 'changed');
        const changed = await update([replacement]);
        expect(changed.tree[0].type).toBe('grid');
        expect((mocks.update.mock.lastCall?.[0] as VNode[])[0].children[0].props.text).toBe(
            'changed',
        );

        await update([]);
        const restored = await update([grid]);
        expect(restored.tree[0].type).toBe('grid');
        const previous = worker.messages.filter((message) => message.type === 'update').length;
        engine.requestRender();
        await vi.waitFor(() =>
            expect(worker.messages.filter((message) => message.type === 'update')).toHaveLength(
                previous + 1,
            ),
        );
        const refreshed = worker.messages.filter((message) => message.type === 'update')[previous];
        if (refreshed.type !== 'update') throw new Error('Missing refreshed update.');
        expect(refreshed.tree[0].type).toBe('grid');
        scope.onmessage?.({ data: refreshed });
        expect((await update([grid])).tree[0].type).toBe('grid-reference');
        engine.destroy();
    });

    it('does not cache grids with forms, dynamic drawing, or transferable bitmaps', async () => {
        const { engine, update } = await workerRuntimeFixture();
        const controller = createFormController();
        const children: VNode[] = [
            { type: 'form', key: null, props: { controller }, children: [] },
            { type: 'canvasView', key: null, props: { source: new MockBitmap() }, children: [] },
            {
                type: 'customDraw',
                key: null,
                props: { width: 10, height: 10, draw: vi.fn() },
                children: [],
            },
            {
                type: 'text',
                key: null,
                props: { data: { image: new MockBitmap() } },
                children: [],
            },
        ];
        for (const [index, child] of children.entries()) {
            const grid: VNode = {
                type: 'grid',
                key: 'grid',
                props: { virtual: true, _gridCacheToken: index + 1 },
                children: [child],
            };
            const first = await update([grid]);
            const second = await update([grid]);
            expect(first.tree[0].type).toBe('grid');
            expect(first.tree[0]).not.toHaveProperty('gridCacheId');
            expect(second.tree[0].type).toBe('grid');
            expect(second.tree[0]).not.toHaveProperty('gridCacheId');
        }
        engine.destroy();
    });

    it('reuses a nested static grid while updating its dynamic parent', async () => {
        const { engine, update } = await workerRuntimeFixture();
        const nested: VNode = {
            type: 'grid',
            key: 'nested',
            props: { virtual: true, _gridCacheToken: 2 },
            children: [{ type: 'text', key: null, props: { text: 'nested' }, children: [] }],
        };
        const parent: VNode = {
            type: 'grid',
            key: 'parent',
            props: { virtual: true, _gridCacheToken: 1 },
            children: [
                {
                    type: 'form',
                    key: null,
                    props: { controller: createFormController() },
                    children: [],
                },
                nested,
            ],
        };
        await update([parent]);
        const next = await update([parent]);
        const outer = next.tree[0];
        if (outer.type === 'grid-reference') throw new Error('Parent must not be cached.');
        expect(outer.children[1]).toEqual({
            type: 'grid-reference',
            gridCacheId: expect.any(Number),
        });
        const decoded = mocks.update.mock.lastCall?.[0] as VNode[];
        expect(decoded[0].children[1].children[0].props.text).toBe('nested');
        expect(decoded[0].children[0].props.controller).toEqual(
            expect.objectContaining({ getValues: expect.any(Function) }),
        );
        engine.destroy();
    });

    it('reports an invalid grid cache reference instead of using stale content', async () => {
        const { scope, engine } = await workerRuntimeFixture();
        scope.onmessage?.({
            data: { type: 'update', tree: [{ type: 'grid-reference', gridCacheId: 999 }] },
        });
        expect(scope.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'error',
                message: expect.stringContaining('Unknown Worker Grid cache 999'),
            }),
        );
        engine.destroy();
    });

    it('retries failed images without CORS and ignores stale errors after a source change', () => {
        const { worker, overlay, engine } = mediaFixture();
        const image = {
            ...mediaLayout('image', 'image-1', 'first.png'),
            objectFit: 'none' as const,
            objectPosition: { x: 25, y: 75 },
        };
        worker.emit({ type: 'media-layout', items: [image] });
        const wrapper = overlay.children.find((element) => element.dataset.canvasUiMedia);
        expect(wrapper?.style.transform).toBe('matrix(1,0,0,1,15,20)');
        expect(wrapper?.style.clipPath).toBe('inset(5px)');
        const first = wrapper?.children[0] as MockImage;
        expect(first.src).toBe('first.png');
        first.naturalWidth = 200;
        first.naturalHeight = 200;
        first.onload?.();
        expect(first.style.objectPosition).toBe('25% 62.5%');
        worker.emit({ type: 'media-layout', items: [{ ...image, src: 'second.png' }] });
        first.onerror?.();
        expect(worker.messages.some((message) => message.type === 'image-fallback-error')).toBe(
            false,
        );
        const second = overlay.children.find((element) => element.dataset.canvasUiMedia)
            ?.children[0] as MockImage;
        second.onerror?.();
        expect(worker.messages).toContainEqual({
            type: 'image-fallback-error',
            id: 'image-1',
            src: 'second.png',
        });
        worker.emit({ type: 'media-layout', items: [] });
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia)).toBe(false);
        engine.destroy();
    });

    it('draws carousel controls over fallback images and updates them across slide changes', () => {
        const { worker, overlay, engine, canvasContexts } = mediaFixture();
        const image = mediaLayout('image', 'image-1', 'no-cors.png');
        image.carouselControls = [
            {
                transform: [1, 0, 0, 1, 15, 20],
                props: { width: 100, height: 80, _itemCount: 2, _activeIndex: 0 },
            },
        ];
        worker.emit({ type: 'media-layout', items: [image] });
        const wrapper = overlay.children.find((element) => element.dataset.canvasUiMedia);
        const controls = wrapper?.children[1];
        const context = canvasContexts[0];
        expect(wrapper?.children[0]).toBeInstanceOf(MockImage);
        expect(controls?.style.pointerEvents).toBe('none');
        expect(context.transform.mock.calls).toEqual([
            [1, -0, -0, 1, -15, -20],
            [1, 0, 0, 1, 15, 20],
        ]);
        expect(context.arc).toHaveBeenLastCalledWith(43, 66, 4, 0, Math.PI * 2);

        image.carouselControls[0].props._activeIndex = 1;
        worker.emit({ type: 'media-layout', items: [image] });
        expect(context.arc).toHaveBeenLastCalledWith(57, 66, 4, 0, Math.PI * 2);

        worker.emit({
            type: 'media-layout',
            items: [{ ...image, layout: { ...image.layout, visible: false } }],
        });
        expect(wrapper?.style.display).toBe('none');
        expect(wrapper?.children).toHaveLength(1);
        engine.destroy();
    });

    it('uses the native video only after CORS failure and preserves worker playback commands', () => {
        const { worker, overlay, engine, videos } = mediaFixture();
        const bitmap = vi.fn();
        vi.stubGlobal('createImageBitmap', bitmap);
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-1', src: 'movie.webm' });
        const layout = mediaLayout('video', 'video-1', 'movie.webm');
        layout.carouselControls = [
            {
                transform: [1, 0, 0, 1, 15, 20],
                props: { width: 100, height: 80, _itemCount: 2 },
            },
        ];
        worker.emit({
            type: 'media-layout',
            items: [layout],
        });
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia)).toBe(false);
        const video = videos[0];
        if (!video) throw new Error('Missing video.');
        expect(video.crossOrigin).toBe('anonymous');
        video.dispatchEvent(new Event('error'));
        expect(video.crossOrigin).toBeNull();
        expect(video.load).toHaveBeenCalledOnce();
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia === 'video')).toBe(
            true,
        );
        expect(
            overlay.children.find((element) => element.dataset.canvasUiMedia === 'video')?.children,
        ).toHaveLength(2);
        video.readyState = 2;
        video.dispatchEvent(new Event('loadeddata'));
        expect(bitmap).not.toHaveBeenCalled();
        const states = worker.messages.filter((message) => message.type === 'video-state');
        expect(
            states.every((message) => message.type !== 'video-state' || !message.state.error),
        ).toBe(true);
        worker.emit({ type: 'bridge', method: 'video-command', id: 'video-1', command: 'play' });
        worker.emit({
            type: 'bridge',
            method: 'video-command',
            id: 'video-1',
            command: 'seek',
            value: 3,
        });
        expect(video.play).toHaveBeenCalledOnce();
        expect(video.currentTime).toBe(3);
        worker.emit({ type: 'bridge', method: 'video-command', id: 'video-1', command: 'pause' });
        expect(video.pause).toHaveBeenCalledOnce();
        video.dispatchEvent(new Event('error'));
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia === 'video')).toBe(
            false,
        );
        expect(worker.messages).toContainEqual(
            expect.objectContaining({
                type: 'video-state',
                state: expect.objectContaining({
                    error: expect.stringContaining('movie.webm'),
                    loadFailed: true,
                }),
            }),
        );
        video.dispatchEvent(new Event('loadeddata'));
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia === 'video')).toBe(
            true,
        );
        worker.emit({ type: 'bridge', method: 'unmount-video', id: 'video-1' });
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia)).toBe(false);
        engine.destroy();
    });

    it('keeps CORS-authorized video frames on the worker path', async () => {
        const { worker, overlay, engine, videos } = mediaFixture();
        const frame = new MockBitmap();
        const bitmap = vi.fn(async () => frame);
        vi.stubGlobal('createImageBitmap', bitmap);
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-2', src: 'cors.webm' });
        worker.emit({
            type: 'media-layout',
            items: [mediaLayout('video', 'video-2', 'cors.webm')],
        });
        const video = videos[0];
        video.readyState = 2;
        video.dispatchEvent(new Event('loadeddata'));
        await vi.waitFor(() =>
            expect(worker.messages).toContainEqual(
                expect.objectContaining({ type: 'video-frame', id: 'video-2', frame }),
            ),
        );
        expect(bitmap).toHaveBeenCalledWith(video);
        expect(overlay.children.some((element) => element.dataset.canvasUiMedia)).toBe(false);
        expect(
            worker.messages.some(
                (message) => message.type === 'video-state' && Boolean(message.state.error),
            ),
        ).toBe(false);
        engine.destroy();
    });

    it('reports native video mute changes to the worker while paused', () => {
        const { worker, engine, videos } = mediaFixture();
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-mute', src: 'clip.mp4' });
        const video = videos[0];
        video.muted = false;
        video.dispatchEvent(new Event('volumechange'));
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'video-state',
            id: 'video-mute',
            state: { muted: false, paused: true },
        });
        worker.emit({ type: 'bridge', method: 'unmount-video', id: 'video-mute' });
        const messageCount = worker.messages.length;
        video.dispatchEvent(new Event('volumechange'));
        expect(worker.messages).toHaveLength(messageCount);
        engine.destroy();
    });

    it('stops frame capture while native picture-in-picture is active and resumes on exit', () => {
        const requestFrame = vi.fn(() => 7);
        const cancelFrame = vi.fn();
        vi.stubGlobal('requestAnimationFrame', requestFrame);
        vi.stubGlobal('cancelAnimationFrame', cancelFrame);
        const bitmap = vi.fn(async () => new MockBitmap());
        vi.stubGlobal('createImageBitmap', bitmap);
        const { worker, engine, videos } = mediaFixture();
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-pip', src: 'clip.mp4' });
        const video = videos[0];
        video.readyState = 2;
        video.paused = false;
        video.dispatchEvent(new Event('play'));
        expect(requestFrame).toHaveBeenCalledOnce();

        video.dispatchEvent(new Event('enterpictureinpicture'));
        expect(cancelFrame).toHaveBeenCalledWith(7);
        const frameCount = bitmap.mock.calls.length;
        worker.emit({
            type: 'bridge',
            method: 'video-command',
            id: 'video-pip',
            command: 'capture',
        });
        expect(bitmap).toHaveBeenCalledTimes(frameCount);

        video.dispatchEvent(new Event('leavepictureinpicture'));
        expect(bitmap).toHaveBeenCalledTimes(frameCount + 1);
        expect(worker.messages.at(-1)).toMatchObject({
            type: 'video-state',
            state: { pictureInPicture: false },
        });
        engine.destroy();
    });

    it('does not report a stale playback rejection to a replacement video', async () => {
        const { worker, engine, videos } = mediaFixture();
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-3', src: 'first.mp4' });
        let rejectPlay: ((error: Error) => void) | undefined;
        videos[0].play.mockImplementation(
            () =>
                new Promise<void>((_resolve, reject) => {
                    rejectPlay = reject;
                }),
        );
        worker.emit({ type: 'bridge', method: 'video-command', id: 'video-3', command: 'play' });
        worker.emit({ type: 'bridge', method: 'mount-video', id: 'video-3', src: 'second.mp4' });
        rejectPlay?.(new Error('old video failed'));
        await Promise.resolve();
        expect(
            worker.messages.some(
                (message) => message.type === 'video-state' && Boolean(message.state.error),
            ),
        ).toBe(false);
        engine.destroy();
    });

    it('clips partially visible media to grids without changing text control visibility', () => {
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'grid',
                    key: 'grid',
                    props: { width: 100, height: 100 },
                    children: [
                        {
                            type: 'image',
                            key: 'image',
                            props: { src: 'image.png', x: 90, y: 20, width: 30, height: 30 },
                            children: [],
                        },
                    ],
                },
            ],
            () => {},
        );
        const node = root.children[0].children[0];
        const layout = { width: 30, height: 30, transform: nodeTransform(node), visible: true };
        expect(textControlLayout(node, layout, null).visible).toBe(false);
        const clipped = textControlLayout(node, layout, null, true);
        expect(clipped.visible).toBe(true);
        expect(clipped.clipPath).toContain('10px');
        root.children[0].setProps({ visible: false });
        expect(textControlLayout(node, layout, null, true).visible).toBe(false);
    });

    it('preserves browser objects, shared data, and user fields across the worker boundary', async () => {
        const scope: {
            onmessage?: (event: { data: WorkerRequest }) => void;
            postMessage: () => void;
        } = {
            postMessage: vi.fn(),
        };
        const worker = new MockWorker();
        const context = { setTransform: vi.fn() };
        const getWorkerContext = vi.fn(() => context);
        const motionPreference = {
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        const document = Object.assign(new EventTarget(), {
            defaultView: {
                matchMedia: () => motionPreference,
                getComputedStyle: () => ({ getPropertyValue: () => '' }),
            },
            styleSheets: [],
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? { width: 0, height: 0, getContext: () => context }
                    : new MockElement(),
        });
        const canvas = Object.assign(new MockElement(), {
            style: { cursor: '' },
            ownerDocument: document,
            getContext: () => ({}),
            transferControlToOffscreen: () => ({ getContext: getWorkerContext }),
        });
        const overlay = Object.assign(new MockElement(), { ownerDocument: document });
        vi.stubGlobal('self', scope);
        vi.stubGlobal('ImageBitmap', MockBitmap);
        vi.stubGlobal(
            'createImageBitmap',
            vi.fn(async () => new MockBitmap()),
        );
        vi.stubGlobal(
            'Worker',
            class {
                constructor() {
                    return worker;
                }
            },
        );
        vi.stubGlobal(
            'OffscreenCanvas',
            class {
                getContext() {
                    return context;
                }
            },
        );
        vi.stubGlobal('document', document);

        await import('../worker/runtime');
        const engine = new WorkerCanvasEngine({
            canvas: canvas as unknown as HTMLCanvasElement,
            overlay: overlay as unknown as HTMLDivElement,
            width: 100,
            height: 100,
            pixelRatio: 1,
        });
        scope.onmessage?.({ data: worker.messages[0] });
        expect(worker.messages[0]).toMatchObject({ reducedMotion: true });
        expect(mocks.setReducedMotion).toHaveBeenCalledWith(true);
        const motionListener = motionPreference.addEventListener.mock.calls[0][1] as (event: {
            matches: boolean;
        }) => void;
        motionListener({ matches: false });
        expect(worker.messages.at(-1)).toEqual({ type: 'motion-preference', reduced: false });
        scope.onmessage?.({ data: worker.messages[worker.messages.length - 1] });
        expect(mocks.setReducedMotion).toHaveBeenLastCalledWith(false);
        expect(getWorkerContext).toHaveBeenCalledWith('2d', {
            alpha: true,
            desynchronized: true,
            willReadFrequently: false,
            colorSpace: 'srgb',
        });

        const shared = { label: 'reused' };
        const userData = {
            __canvasWorkerCallback: 'user data',
            nested: { __canvasWorkerFormController: 'not a controller' },
            escaped: { __canvasWorkerPlainObject: 'user data' },
        };
        const date = new Date('2024-01-02T00:00:00Z');
        const blob = new Blob(['content']);
        const pattern = /^[a-z]+$/i;
        const controller = createFormController();
        const source = { nodeName: 'CANVAS', width: 10, height: 10, getContext: () => context };
        const tree: VNode[] = [
            {
                type: 'grid',
                key: null,
                props: {
                    shared: [shared, shared],
                    userData,
                    date,
                    blob,
                    __canvasWorkerCallback: 'prop',
                },
                children: [],
            },
            {
                type: 'customDraw',
                key: null,
                props: { width: 10, height: 10, draw: () => {} },
                children: [],
            },
            {
                type: 'canvasView',
                key: null,
                props: { width: 10, height: 10, source },
                children: [],
            },
            {
                type: 'form',
                key: null,
                props: { controller },
                children: [
                    {
                        type: 'formItem',
                        key: null,
                        props: { name: 'name', rules: [{ pattern }] },
                        children: [],
                    },
                ],
            },
        ];
        engine.update(tree);
        await vi.waitFor(() =>
            expect(worker.messages.some((message) => message.type === 'update')).toBe(true),
        );
        const update = worker.messages.find((message) => message.type === 'update');
        if (!update || update.type !== 'update') throw new Error('Missing worker update.');
        scope.onmessage?.({ data: update });
        const decoded = mocks.update.mock.lastCall?.[0] as VNode[];
        expect(decoded[0].props.shared).toEqual([shared, shared]);
        expect(decoded[0].props.userData).toEqual(userData);
        expect(decoded[0].props.date).toBe(date);
        expect(decoded[0].props.blob).toBe(blob);
        expect(decoded[0].props.__canvasWorkerCallback).toBe('prop');
        expect(decoded[1].props._workerDrawBitmap).toBeInstanceOf(MockBitmap);
        expect(decoded[2].props.source).toBeInstanceOf(MockBitmap);
        expect(decoded[3].props.controller).toEqual(
            expect.objectContaining({ getValues: expect.any(Function) }),
        );
        expect(decoded[3].children[0].props.rules).toEqual([{ pattern }]);

        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const cyclic: { self?: unknown } = {};
        cyclic.self = cyclic;
        engine.update([{ type: 'grid', key: null, props: { cyclic }, children: [] }]);
        await vi.waitFor(() =>
            expect(error).toHaveBeenCalledWith(
                '[canvas-ui] Worker renderer failed:',
                expect.objectContaining({ message: expect.stringContaining('cyclic data') }),
            ),
        );
        engine.destroy();
    });
});
