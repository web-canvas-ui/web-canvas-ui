import { describe, expect, it, vi } from 'vitest';
import { SceneNode } from '../../scene';
import { CanvasEngine } from '../../engine';
import { createUniTouchScroll } from '../../uniapp/touch-scroll';
import { createWebTouch } from '../../web/touch';
import { uniScrollRegions } from '../../uniapp/scroll-regions';
import type { CanvasPointerEvent, VNode, WebInputBridge } from '../../types';
import { advanceCarousels, changeCarousel, transitionProgress } from '../carousel';
import { EngineState } from '../state';
import type { CarouselTransition, EngineCore } from '../state';
import {
    bindCarouselController,
    createCarouselController,
    unbindCarouselController,
} from '../../components/Carousel/controller';

// --- fixtures ---------------------------------------------------------------

function makeCore(scene: SceneNode): EngineCore {
    // The carousel helpers only touch `scene` (traverse); text-control visibility
    // is exercised with an empty overlay map, so the bridge is never called.
    return { scene, inputBridge: {} } as unknown as EngineCore;
}

function carouselFixture(
    carouselProps: Record<string, unknown> = {},
    itemCount = 2,
): { scene: SceneNode; carousel: SceneNode; items: SceneNode[] } {
    const scene = new SceneNode('root');
    const carousel = new SceneNode('carousel', { _stateKey: 'c1', ...carouselProps });
    carousel.parent = scene;
    scene.children.push(carousel);
    const items: SceneNode[] = [];
    for (let index = 0; index < itemCount; index++) {
        const item = new SceneNode('carouselItem', {});
        item.parent = carousel;
        carousel.children.push(item);
        items.push(item);
    }
    return { scene, carousel, items };
}

const transition = (over: Partial<CarouselTransition> = {}): CarouselTransition => ({
    from: 0,
    to: 1,
    direction: 1,
    startedAt: 0,
    duration: 100,
    ...over,
});

// --- transitionProgress -----------------------------------------------------

describe('transitionProgress', () => {
    it('reports 1 immediately for a zero-duration transition', () => {
        expect(transitionProgress(transition({ duration: 0 }), 999)).toBe(1);
    });

    it('clamps elapsed fraction into [0, 1]', () => {
        const t = transition({ startedAt: 100, duration: 200 });
        expect(transitionProgress(t, 100)).toBe(0);
        expect(transitionProgress(t, 200)).toBe(0.5);
        expect(transitionProgress(t, 300)).toBe(1);
        expect(transitionProgress(t, 50)).toBe(0); // before start → 0
        expect(transitionProgress(t, 500)).toBe(1); // after end → 1
    });
});

// --- changeCarousel ---------------------------------------------------------

describe('changeCarousel', () => {
    it('slides vertical items along the carousel height', () => {
        const state = new EngineState();
        const { scene, carousel, items } = carouselFixture({
            vertical: true,
            height: 100,
            _activeIndex: 0,
        });
        state.carouselTransitions.set('c1', transition({ startedAt: 0, duration: 100 }));
        carousel.setProps({ _activeIndex: 1 });

        advanceCarousels(makeCore(scene), state, 50);

        expect(items[0].props.y).toBe(-50);
        expect(items[1].props.y).toBe(50);
        expect(items[0].props.x).toBe(0);
        expect(items[1].props.x).toBe(0);
    });

    it('starts an eased transition and records the pending state', () => {
        const state = new EngineState();
        state.currentFrameTime = 1000;
        const seen: number[] = [];
        const { core, carousel } = (() => {
            const f = carouselFixture({
                width: 300,
                _activeIndex: 0,
                onChange: (i: number) => seen.push(i),
            });

            return { core: makeCore(f.scene), carousel: f.carousel };
        })();

        changeCarousel(core, state, carousel, 1);

        expect(carousel.props._activeIndex).toBe(1);
        expect(carousel.props._transitionProgress).toBe(0);
        expect(state.carouselTransitions.has('c1')).toBe(true);
        expect(state.carouselFrameTimes.get('c1')).toBe(1000);
        expect(state.carouselSelections.get('c1')).toBe(1);
        expect(seen).toEqual([1]);
    });

    it('applies an instant change when the transition duration is 0', () => {
        const state = new EngineState();
        const seen: number[] = [];
        const { scene, carousel, items } = carouselFixture({
            transitionDuration: 0,
            _activeIndex: 0,
            onChange: (i: number) => seen.push(i),
        });
        carousel.setProps({ visible: true });

        changeCarousel(makeCore(scene), state, carousel, 1);

        expect(carousel.props._activeIndex).toBe(1);
        expect(state.carouselTransitions.has('c1')).toBe(false);
        expect(items[0].props.visible).toBe(false);
        expect(items[1].props.visible).toBe(true);
        expect(seen).toEqual([1]);
    });

    it('is a no-op when the resolved index equals the current one', () => {
        const state = new EngineState();
        const seen: number[] = [];
        const { scene, carousel } = carouselFixture({
            _activeIndex: 1,
            onChange: (i: number) => seen.push(i),
        });

        changeCarousel(makeCore(scene), state, carousel, 1);

        expect(seen).toEqual([]);
        expect(state.carouselTransitions.has('c1')).toBe(false);
    });

    it('is a no-op while a transition for the node is already running', () => {
        const state = new EngineState();
        state.carouselTransitions.set('c1', transition());
        const seen: number[] = [];
        const { scene, carousel } = carouselFixture({
            _activeIndex: 0,
            onChange: (i: number) => seen.push(i),
        });

        changeCarousel(makeCore(scene), state, carousel, 1);

        expect(carousel.props._activeIndex).toBe(0);
        expect(seen).toEqual([]);
    });

    it('is a no-op for an empty carousel', () => {
        const state = new EngineState();
        const seen: number[] = [];
        const { scene, carousel } = carouselFixture({ onChange: (i: number) => seen.push(i) }, 0);

        changeCarousel(makeCore(scene), state, carousel, 1);

        expect(seen).toEqual([]);
    });
});

describe('carousel controller', () => {
    it('forwards previous, next and indexed navigation after it is attached', () => {
        const controller = createCarouselController();
        const previous = vi.fn();
        const next = vi.fn();
        const goTo = vi.fn();
        expect(() => controller.next()).toThrow('not attached');

        bindCarouselController(controller, { owner: 'one', previous, next, goTo });
        controller.previous();
        controller.next();
        controller.goTo(3);

        expect(previous).toHaveBeenCalledOnce();
        expect(next).toHaveBeenCalledOnce();
        expect(goTo).toHaveBeenCalledWith(3);
        expect(() => controller.goTo(1.5)).toThrow('integer');
        unbindCarouselController(controller, 'one');
        expect(() => controller.previous()).toThrow('not attached');
    });
});

describe('carousel drag gestures', () => {
    function setup(
        vertical = false,
        inScrollView = false,
        options: Record<string, unknown> = {},
        rect = { left: 0, top: 0, width: 400, height: 400 },
        pixelRatio = 1,
    ) {
        const onChange = vi.fn();
        const onClick = vi.fn();
        const onButtonClick = vi.fn();
        const bridge: WebInputBridge = {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        };
        const canvas = {
            width: 400,
            height: 400,
            getBoundingClientRect: () => rect,
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine(
            { canvas } as CanvasRenderingContext2D,
            bridge,
            undefined,
            pixelRatio,
        );
        const node = (
            type: VNode['type'],
            props: Record<string, unknown>,
            children: VNode[] = [],
        ): VNode => ({ type, props, children, key: null });
        const carousel = node(
            'carousel',
            {
                x: 20,
                y: 20,
                width: 180,
                height: 120,
                vertical,
                autoplay: false,
                transitionDuration: 0,
                showArrows: false,
                showDots: false,
                onChange,
                ...options,
            },
            [
                node('carouselItem', {}, [
                    node('image', { width: 180, height: 120, onClick }),
                    node('button', {
                        x: 10,
                        y: 10,
                        width: 50,
                        height: 30,
                        text: 'Open',
                        onClick: onButtonClick,
                    }),
                ]),
                node('carouselItem', {}, []),
                node('carouselItem', {}, []),
            ],
        );
        engine.update([
            inScrollView
                ? node('scrollView', { width: 300, height: 200, contentHeight: 500 }, [carousel])
                : carousel,
        ]);
        const target = () =>
            inScrollView ? engine.scene.children[0].children[0] : engine.scene.children[0];
        const event = (x: number, y: number, pointerType = 'touch'): CanvasPointerEvent => ({
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType,
            preventDefault: vi.fn(),
        });
        return { engine, target, event, onChange, onClick, onButtonClick };
    }

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])('%s switches horizontally, wraps, and preserves image taps', (_platform, createTouch) => {
        const { engine, target, event, onChange, onClick } = setup();
        const touch = createTouch(engine);
        touch.down(event(140, 70));
        touch.up(event(140, 70));
        expect(onClick).toHaveBeenCalledOnce();
        touch.down(event(140, 70));
        touch.move(event(100, 70));
        touch.up(event(100, 70));
        expect(target().props._activeIndex).toBe(1);
        expect(onChange).toHaveBeenLastCalledWith(1);
        expect(onClick).toHaveBeenCalledOnce();
        touch.down(event(80, 70));
        touch.move(event(130, 70));
        touch.up(event(130, 70));
        expect(target().props._activeIndex).toBe(0);
        touch.down(event(80, 70));
        touch.move(event(130, 70));
        touch.up(event(130, 70));
        expect(target().props._activeIndex).toBe(2);
    });

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])('%s ignores short, cross-axis, and cancelled drags', (_platform, createTouch) => {
        const { engine, target, event, onChange, onClick } = setup();
        const touch = createTouch(engine);
        for (const [x, y, cancelled] of [
            [130, 70, false],
            [135, 120, false],
            [80, 70, true],
        ] as const) {
            touch.down(event(140, 70));
            touch.move(event(x, y));
            touch.up(event(x, y), cancelled);
        }
        expect(target().props._activeIndex).toBe(0);
        expect(onChange).not.toHaveBeenCalled();
        expect(onClick).not.toHaveBeenCalled();
    });

    it('prioritizes a vertical carousel over its enclosing mini-program scroll view', () => {
        const { engine, target, event } = setup(true, true);
        const touch = createUniTouchScroll(() => engine);
        touch.down(event(100, 120));
        touch.move(event(100, 60));
        touch.up(event(100, 60));
        expect(target().props._activeIndex).toBe(1);
        expect(engine.scene.children[0].props._scrollTop).toBe(0);
        expect(uniScrollRegions(engine.scene)).toHaveLength(2);
        expect(uniScrollRegions(engine.scene, false)).toEqual([]);

        touch.down(event(250, 120));
        touch.move(event(250, 60));
        touch.up(event(250, 60));
        expect(engine.scene.children[0].props._scrollTop).toBe(60);
    });

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])(
        '%s preserves nested buttons and non-looping or controlled behavior',
        (_platform, createTouch) => {
            const { engine, target, event, onChange, onButtonClick } = setup(false, false, {
                loop: false,
                activeIndex: 0,
            });
            const touch = createTouch(engine);
            touch.down(event(40, 40));
            touch.up(event(40, 40));
            expect(onButtonClick).toHaveBeenCalledOnce();
            expect(target().props._activeIndex).toBe(0);

            touch.down(event(80, 70));
            touch.move(event(130, 70));
            touch.up(event(130, 70));
            expect(onChange).not.toHaveBeenCalled();
            touch.down(event(140, 70));
            touch.move(event(90, 70));
            touch.up(event(90, 70));
            expect(onChange).toHaveBeenCalledWith(1);
            expect(target().props._activeIndex).toBe(0);
        },
    );

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])('%s chooses carousel or parent scroll by swipe direction', (_platform, createTouch) => {
        const { engine, target, event } = setup(false, true);
        const touch = createTouch(engine);
        touch.down(event(140, 70));
        touch.move(event(90, 70));
        touch.up(event(90, 70));
        expect(target().props._activeIndex).toBe(1);
        expect(engine.scene.children[0].props._scrollTop).toBe(0);

        touch.down(event(140, 120));
        touch.move(event(140, 70));
        touch.up(event(140, 70));
        expect(target().props._activeIndex).toBe(1);
        expect(engine.scene.children[0].props._scrollTop).toBe(50);
    });

    it('does not enable the uni-app drag gesture in the shared pointer engine', () => {
        const { engine, target, event, onChange } = setup();
        engine.pointerDown(event(140, 70, 'mouse'));
        engine.pointerMove(event(90, 70, 'mouse'));
        engine.pointerUp(event(90, 70, 'mouse'));
        expect(target().props._activeIndex).toBe(0);
        expect(onChange).not.toHaveBeenCalled();
    });

    it('discards a web drag when its carousel is removed', () => {
        const { engine, event, onChange } = setup();
        const touch = createWebTouch(engine);
        touch.down(event(140, 70));
        touch.move(event(90, 70));
        engine.update([]);
        expect(() => touch.up(event(90, 70))).not.toThrow();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('uses canvas bounds and pixel ratio for mini-program touch coordinates', () => {
        const { engine, target, event } = setup(
            false,
            false,
            {},
            { left: 100, top: 200, width: 200, height: 200 },
            2,
        );
        const touch = createUniTouchScroll(() => engine);
        touch.down(event(240, 270));
        touch.move(event(200, 270));
        touch.up(event(200, 270));
        expect(target().props._activeIndex).toBe(1);
    });
});

// --- advanceCarousels -------------------------------------------------------

describe('advanceCarousels', () => {
    it('reuses the carousel list across frames and refreshes it after structural changes', () => {
        const state = new EngineState();
        const scene = new SceneNode('root');
        const traverse = vi.spyOn(scene, 'traverse');
        const core = makeCore(scene);
        advanceCarousels(core, state, 0);
        advanceCarousels(core, state, 10);
        expect(traverse).toHaveBeenCalledTimes(1);
        scene.syncChildren(
            [{ type: 'carousel', key: 'c', props: { _stateKey: 'c' }, children: [] }],
            () => {},
        );
        advanceCarousels(core, state, 20);
        expect(traverse).toHaveBeenCalledTimes(2);
    });
    it('seeds the frame clock then auto-advances past the interval', () => {
        const state = new EngineState();
        const { scene, carousel } = carouselFixture({ interval: 100, _activeIndex: 0 });
        const core = makeCore(scene);

        advanceCarousels(core, state, 0);
        expect(state.carouselFrameTimes.get('c1')).toBe(0);
        expect(carousel.props._activeIndex).toBe(0);

        // interval is floored at 250ms, so 300ms elapsed triggers a change.
        advanceCarousels(core, state, 300);
        expect(state.currentFrameTime).toBe(300);
        expect(carousel.props._activeIndex).toBe(1);
    });

    it('does not advance before the interval elapses', () => {
        const state = new EngineState();
        const { scene, carousel } = carouselFixture({ interval: 1000, _activeIndex: 0 });
        const core = makeCore(scene);
        advanceCarousels(core, state, 0);
        advanceCarousels(core, state, 500);
        expect(carousel.props._activeIndex).toBe(0);
    });

    it('completes an in-flight transition and clears it', () => {
        const state = new EngineState();
        state.carouselTransitions.set(
            'c1',
            transition({ from: 0, to: 1, startedAt: 0, duration: 100 }),
        );
        const { scene, carousel } = carouselFixture({ _activeIndex: 1 });
        carousel.setProps({ _transitionProgress: 0.4 });

        advanceCarousels(makeCore(scene), state, 200);

        expect(state.carouselTransitions.has('c1')).toBe(false);
        expect(carousel.props._transitionProgress).toBe(1);
    });

    it('progresses a transition mid-flight without finishing it', () => {
        const state = new EngineState();
        state.carouselTransitions.set('c1', transition({ startedAt: 0, duration: 200 }));
        const { scene, carousel } = carouselFixture();

        advanceCarousels(makeCore(scene), state, 100);

        expect(state.carouselTransitions.has('c1')).toBe(true);
        expect(carousel.props._transitionProgress).toBeCloseTo(0.5);
    });

    it('stops the clock for non-autoplaying carousels', () => {
        const state = new EngineState();
        state.carouselFrameTimes.set('c1', 0);
        const { scene } = carouselFixture({ autoplay: false });

        advanceCarousels(makeCore(scene), state, 5000);

        expect(state.carouselFrameTimes.has('c1')).toBe(false);
    });

    it('prunes timing bookkeeping for carousels that left the tree', () => {
        const state = new EngineState();
        state.carouselFrameTimes.set('gone', 1);
        state.carouselTransitions.set('gone', transition());
        const { scene } = carouselFixture({ interval: 100 });

        advanceCarousels(makeCore(scene), state, 0);

        expect(state.carouselFrameTimes.has('gone')).toBe(false);
        expect(state.carouselTransitions.has('gone')).toBe(false);
    });
});
