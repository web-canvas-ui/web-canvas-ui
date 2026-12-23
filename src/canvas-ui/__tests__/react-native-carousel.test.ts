import { describe, expect, it, vi } from 'vitest';
import { createCarouselController } from '../components/Carousel/controller';
import { createNativeCarouselBindings, NativeCarouselMotion } from '../react-native/carousel';
import { expandNativeComposites, type CompositeState } from '../react-native/composites';
import { nativeClipScissor } from '../react-native/damage';
import {
    nativeCarouselTouchDelta,
    nativeCarouselTouchDirection,
    startNativeCarouselTouch,
} from '../react-native/touch';
import { expandNativePagination } from '../react-native/pagination';
import {
    createNativeCanvasFrame,
    hitTestNativeButton,
    isInsideNativeInput,
    type NativeCanvasNode,
} from '../react-native/scene';

function fixture(props: Record<string, unknown> = {}) {
    const states = new Map<string, CompositeState>();
    const node: NativeCanvasNode = {
        type: 'carousel',
        key: 'carousel',
        props: { width: 200, height: 100, ...props },
        children: [
            {
                type: 'carouselItem',
                key: 'one',
                props: { visible: false },
                hidden: true,
                children: [{ type: 'text', key: 'first', props: { text: 'first' } }],
            },
            {
                type: 'carouselItem',
                key: 'two',
                props: {},
                children: [{ type: 'text', key: 'second', props: { text: 'second' } }],
            },
        ],
    };
    const render = () =>
        expandNativeComposites([node], states, (key, patch) =>
            states.set(key, { ...states.get(key), ...patch }),
        );
    return { node, render, states };
}

describe('native carousel', () => {
    it('collects swipe targets only when touch gestures are enabled', () => {
        const { node, states, render } = fixture({ autoplay: false });
        const update = (key: string, patch: CompositeState) =>
            states.set(key, { ...states.get(key), ...patch });
        expect(render().touchCarousels).toHaveLength(0);
        const enabled = expandNativeComposites(
            [node],
            states,
            update,
            undefined,
            undefined,
            undefined,
            true,
        );
        const touch = startNativeCarouselTouch(enabled.touchCarousels, 100, 50, 100, 50, '1');
        if (!touch) throw new Error('Carousel touch target was not found.');
        expect(nativeCarouselTouchDirection(touch, 90, 50)).toBeNull();
        expect(nativeCarouselTouchDirection(touch, 50, 50)).toBe(1);
        expect(nativeCarouselTouchDirection(touch, 50, 0)).toBeNull();
        touch.region.step(1);
        expect(states.get('carousel')?.index).toBe(1);
    });

    it('respects native carousel transforms, clips, and vertical swipes', () => {
        const { node, states } = fixture({ vertical: true, autoplay: false });
        node.transform = [2, 0, 0, 2, 0, 0];
        node.clip = { x: 0, y: 0, width: 250, height: 200 };
        const enabled = expandNativeComposites(
            [node],
            states,
            () => {},
            undefined,
            undefined,
            undefined,
            true,
        );
        expect(
            startNativeCarouselTouch(enabled.touchCarousels, 300, 100, 300, 100, '1'),
        ).toBeNull();
        const touch = startNativeCarouselTouch(enabled.touchCarousels, 100, 100, 100, 100, '1');
        if (!touch) throw new Error('Carousel touch target was not found.');
        expect(nativeCarouselTouchDelta(touch, 100, 20)).toEqual({ primary: -40, cross: 0 });
        expect(nativeCarouselTouchDirection(touch, 100, 20)).toBe(1);
    });

    it('slides vertical items along the carousel height', () => {
        const { node, states } = fixture({ vertical: true, height: 100, autoplay: false });
        node.children![0].hidden = false;
        node.children![0].props.visible = true;
        states.set('carousel', { index: 1 });
        const transition = {
            from: 0,
            to: 1,
            direction: 1 as const,
            startedAt: 0,
            duration: 100,
            progress: 0.5,
        };
        const result = expandNativeComposites(
            [node],
            states,
            (key, patch) => states.set(key, { ...states.get(key), ...patch }),
            undefined,
            new Map([['carousel', transition]]),
        );

        expect(result.nodes.find((item) => item.key === 'first')?.props.y).toBe(-50);
        expect(result.nodes.find((item) => item.key === 'second')?.props.y).toBe(50);
    });

    it('slides both items with shared easing and preserves the requested wrap direction', () => {
        const { node, states } = fixture({ autoplay: false });
        node.children![0].hidden = false;
        node.children![0].props.visible = true;
        const motion = new NativeCarouselMotion();
        const render = () =>
            expandNativeComposites(
                [node],
                states,
                (key, patch) => states.set(key, { ...states.get(key), ...patch }),
                undefined,
                motion.transitions,
                (key, from, to, direction) => motion.request(key, from, to, direction),
            );
        const initial = render();
        motion.sync(initial.carousels, 0);
        const next = initial.nodes.find((item) => item.key.endsWith(':arrow:1'))?.props
            .onClick as () => void;
        next();
        expect(motion.sync(render().carousels, 100)).toBe(true);
        motion.advance(325);
        const halfway = render();
        expect(halfway.nodes.find((item) => item.key === 'first')?.props.x).toBe(-100);
        expect(halfway.nodes.find((item) => item.key === 'second')?.props.x).toBe(100);
        expect(halfway.nodes.find((item) => item.key === 'first')?.hidden).toBe(false);
        expect(halfway.nodes.find((item) => item.key === 'second')?.hidden).toBe(false);
        motion.advance(550);
        expect(motion.transitions.size).toBe(0);
        expect(render().nodes.find((item) => item.key === 'first')?.hidden).toBe(true);

        const wrap = render().nodes.find((item) => item.key.endsWith(':arrow:1'))?.props
            .onClick as () => void;
        wrap();
        motion.sync(render().carousels, 600);
        expect(motion.transitions.get('carousel')?.direction).toBe(1);
    });

    it('switches immediately for zero-duration transitions and drops removed carousels', () => {
        const motion = new NativeCarouselMotion();
        const carousel = { key: 'one', index: 0, count: 2, duration: 0, visible: true };
        motion.sync([carousel], 0);
        motion.sync([{ ...carousel, index: 1 }], 10);
        expect(motion.transitions.size).toBe(0);
        motion.sync([{ ...carousel, index: 0, duration: 100 }], 20);
        expect(motion.transitions.size).toBe(1);
        motion.sync([], 30);
        expect(motion.transitions.size).toBe(0);
    });

    it('respects reduced motion and retains controlled navigation direction across rerenders', () => {
        const motion = new NativeCarouselMotion();
        const carousel = { key: 'one', index: 1, count: 2, duration: 450, visible: true };
        motion.sync([carousel], 0);
        motion.request('one', 1, 0, 1);
        motion.sync([carousel], 10);
        motion.sync([{ ...carousel, index: 0 }], 20);
        expect(motion.transitions.get('one')?.direction).toBe(1);
        expect(motion.sync([{ ...carousel, index: 0 }], 30, true)).toBe(true);
        expect(motion.transitions.size).toBe(0);
        motion.sync([carousel], 40, true);
        expect(motion.transitions.size).toBe(0);
    });

    it('ends an active transition when the carousel becomes hidden or loses a slide', () => {
        const motion = new NativeCarouselMotion();
        const carousel = { key: 'one', index: 0, count: 2, duration: 450, visible: true };
        motion.sync([carousel], 0);
        motion.sync([{ ...carousel, index: 1 }], 10);
        motion.sync([{ ...carousel, index: 1, visible: false }], 20);
        expect(motion.transitions.size).toBe(0);
        motion.sync([{ ...carousel, index: 0 }], 30);
        motion.sync([{ ...carousel, index: 0, count: 1 }], 40);
        expect(motion.transitions.size).toBe(0);
    });

    it('clips slide graphics, native overlays and hit regions to the viewport', () => {
        const { node, render } = fixture({ activeIndex: 1, autoplay: false });
        node.children![1].children = [
            { type: 'button', key: 'button', props: { x: 190, width: 40, height: 20 } },
            { type: 'input', key: 'input', props: { x: 190, y: 30, width: 40 } },
        ];
        const frame = createNativeCanvasFrame(render().nodes, 300, 150);
        const clip = { x: 0, y: 0, width: 200, height: 100 };
        expect(frame.batches.some((batch) => batch.clip === frame.buttons[0].clip)).toBe(true);
        expect(frame.buttons[0].clip).toEqual(clip);
        expect(frame.inputs[0].clip).toEqual(clip);
        expect(hitTestNativeButton(frame.buttons, 195, 10)?.key).toBe('button');
        expect(hitTestNativeButton(frame.buttons, 210, 10)).toBeNull();
        expect(isInsideNativeInput(frame.inputs, 195, 40)).toBe(true);
        expect(isInsideNativeInput(frame.inputs, 210, 40)).toBe(false);
        expect(
            nativeClipScissor(clip, 300, 150, 600, 300, {
                x: 350,
                y: 0,
                width: 200,
                height: 300,
            }),
        ).toEqual({ x: 350, y: 0, width: 50, height: 200 });
        expect(
            nativeClipScissor({ x: -0.5, y: 10.25, width: 2, height: 3 }, 300, 150, 600, 300, {
                x: 0,
                y: 0,
                width: 600,
                height: 300,
            }),
        ).toEqual({ x: 0, y: 20, width: 3, height: 7 });
        expect(
            nativeClipScissor({ x: 300, y: 0, width: 1, height: 1 }, 300, 150, 600, 300, {
                x: 0,
                y: 0,
                width: 600,
                height: 300,
            }),
        ).toBeNull();
    });

    it('preserves the intersection of nested carousel clips through pagination expansion', () => {
        const { node, render } = fixture({ activeIndex: 1, autoplay: false });
        node.children![1].children = [
            {
                type: 'carousel',
                key: 'nested',
                props: { x: 150, y: 20, width: 100, height: 100, autoplay: false },
                children: [
                    {
                        type: 'carouselItem',
                        key: 'nested-item',
                        props: {},
                        children: [
                            {
                                type: 'pagination',
                                key: 'pagination',
                                props: { total: 20, pageSize: 10 },
                            },
                        ],
                    },
                ],
            },
        ];
        const result = render();
        const pagination = result.nodes.find((item) => item.key === 'pagination');
        expect(pagination?.clip).toEqual({ x: 150, y: 20, width: 50, height: 80 });
        const children = expandNativePagination(result.nodes, new Map(), () => {});
        const pages = children.filter((item) => item.key.includes('pagination'));
        expect(pages.length).toBeGreaterThan(0);
        expect(pages.every((item) => item.clip === pagination?.clip)).toBe(true);
    });

    it('counts hidden items without showing their content and clamps initial selection', () => {
        const { render } = fixture({ activeIndex: 5, autoplay: false });
        const result = render();
        expect(result.nodes.find((node) => node.key === 'first')?.hidden).toBe(true);
        expect(result.nodes.find((node) => node.key === 'second')?.hidden).not.toBe(true);
        expect(result.nodes.filter((node) => node.key.includes(':dot:'))).toHaveLength(2);
    });

    it('autoplays by default, wraps on changes and respects controlled selection', () => {
        const onChange = vi.fn();
        const { render } = fixture({ activeIndex: 1, interval: 10, onChange });
        const result = render();
        expect(result.autoplay[0].interval).toBe(250);
        result.autoplay[0].next();
        expect(onChange).toHaveBeenCalledWith(0);
        expect(render().nodes.find((node) => node.key === 'second')?.hidden).not.toBe(true);
    });

    it('updates uncontrolled selection and keeps non-item children', () => {
        const { node, render } = fixture({ defaultActiveIndex: -1, autoplay: false });
        node.children?.push({ type: 'text', key: 'overlay', props: { text: 'overlay' } });
        const initial = render();
        expect(initial.autoplay).toHaveLength(0);
        expect(initial.nodes.find((item) => item.key === 'overlay')).toBeDefined();
        const click = initial.nodes.find((item) => item.key.endsWith(':arrow:1'))?.props.onClick as
            (() => void) | undefined;
        click?.();
        expect(render().nodes.find((item) => item.key === 'second')?.hidden).not.toBe(true);
    });

    it('binds shared controllers after commit and cleans up on removal', () => {
        const controller = createCarouselController();
        const { render } = fixture({ controller, autoplay: false });
        const bindings = createNativeCarouselBindings();
        expect(() => controller.next()).toThrow('not attached');
        bindings.sync(render().carouselBindings);
        controller.next();
        expect(render().nodes.find((node) => node.key === 'second')?.hidden).not.toBe(true);
        bindings.sync(render().carouselBindings);
        controller.next();
        expect(render().nodes.find((node) => node.key === 'second')?.hidden).toBe(true);
        expect(() => controller.goTo(0.5)).toThrow(TypeError);
        bindings.sync([]);
        expect(() => controller.next()).toThrow('not attached');
        bindings.dispose();
    });

    it('rejects a controller shared by two mounted carousels', () => {
        const controller = createCarouselController();
        const first = createNativeCarouselBindings();
        const second = createNativeCarouselBindings();
        first.sync(fixture({ controller }).render().carouselBindings);
        expect(() => second.sync(fixture({ controller }).render().carouselBindings)).toThrow(
            'only be attached to one Carousel',
        );
        first.dispose();
        second.dispose();
    });

    it('requests controlled changes without changing the displayed slide', () => {
        const controller = createCarouselController();
        const onChange = vi.fn();
        const { node, render } = fixture({ controller, activeIndex: 1, autoplay: false, onChange });
        const bindings = createNativeCarouselBindings();
        bindings.sync(render().carouselBindings);
        controller.previous();
        expect(onChange).toHaveBeenCalledWith(0);
        expect(render().nodes.find((item) => item.key === 'second')?.hidden).not.toBe(true);
        node.props.activeIndex = 0;
        bindings.sync(render().carouselBindings);
        controller.next();
        expect(onChange).toHaveBeenLastCalledWith(1);
        bindings.dispose();
        expect(() => controller.next()).toThrow('not attached');
    });
});
