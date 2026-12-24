import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import { SceneNode, sceneNodesByType } from '../scene';
import { toggleSwitch } from '../components/Switch/logic';
import { activateButton, setButtonPressed } from '../components/Button/logic';
import { selectDropdownOption } from '../components/Dropdown/logic';
import { tabKeyAt } from '../components/Tabs/logic';
import type { CanvasFrameContext, WebInputBridge } from '../types';

describe('SceneNode', () => {
    it('initialises with sensible defaults', () => {
        const node = new SceneNode('rect', { x: 1 });
        expect(node.type).toBe('rect');
        expect(node.props.x).toBe(1);
        expect(node.dirty).toBe(true);
        expect(node.children).toEqual([]);
        expect(node.parent).toBeNull();
    });

    it('merges props via setProps and marks itself dirty', () => {
        const node = new SceneNode('rect', { x: 1 });
        node.dirty = false;
        node.setProps({ y: 2 });
        expect(node.props).toEqual({ x: 1, y: 2 });
        expect(node.dirty).toBe(true);
    });

    it('ignores replaceProps when nothing actually changed', () => {
        const node = new SceneNode('rect', { x: 1 });
        node.dirty = false;
        node.replaceProps({ x: 1 });
        expect(node.dirty).toBe(false);
        node.replaceProps({ x: 5 });
        expect(node.dirty).toBe(true);
        expect(node.props.x).toBe(5);
    });

    it('updates event callbacks without dirtying paint or hit geometry', () => {
        const first = vi.fn();
        const second = vi.fn();
        const node = new SceneNode('button', { onClick: first });
        node.dirty = false;
        const revision = node.revision;
        const hitRevision = node.hitRevision;
        node.replaceProps({ onClick: second });
        expect(node.props.onClick).toBe(second);
        expect(node.dirty).toBe(false);
        expect(node.revision).toBe(revision);
        expect(node.hitRevision).toBe(hitRevision);
    });

    it('keeps onColor as a visual prop', () => {
        const node = new SceneNode('switch', { onColor: 'blue' });
        node.dirty = false;
        node.replaceProps({ onColor: 'red' });
        expect(node.dirty).toBe(true);
    });

    it('rebuilds hit geometry when a dropdown opens or a collapse expands', () => {
        const dropdown = new SceneNode('dropdown', { open: false, _hoverOption: -1 });
        dropdown.setProps({ open: true });
        expect(dropdown.hitRevision).toBe(1);
        const collapse = new SceneNode('collapseItem', { _expanded: false });
        collapse.setProps({ _expanded: true });
        expect(collapse.hitRevision).toBe(1);
    });

    it('keeps date picker value and focus changes paint-only', () => {
        const datePicker = new SceneNode('datePicker', { value: '', focused: false });
        datePicker.dirty = false;
        datePicker.replaceProps({ value: '2026-12-09', focused: true });
        expect(datePicker.paintOnlyDirty).toBe(true);
        expect(datePicker.hitRevision).toBe(0);
    });

    it('does not dirty unchanged recreated choice options and values', () => {
        const node = new SceneNode('checkbox', {
            options: [{ label: 'Option', value: 'a', disabled: false }],
            value: ['a'],
        });
        node.dirty = false;
        node.replaceProps({
            options: [{ label: 'Option', value: 'a', disabled: false }],
            value: ['a'],
        });
        expect(node.dirty).toBe(false);
        node.setProps({ options: [{ label: 'Option', value: 'a', disabled: true }] });
        expect(node.dirty).toBe(true);
        expect(node.hitRevision).toBe(1);
    });

    it('invalidates tab rendering when an icon changes', () => {
        const glass = new SceneNode('glassTabs', {
            options: [{ label: 'A', value: 'a', icon: 'home' }],
        });
        glass.dirty = false;
        glass.replaceProps({ options: [{ label: 'A', value: 'a', icon: 'user' }] });
        expect(glass.dirty).toBe(true);
        const tabs = new SceneNode('tabs', { _tabItems: [{ title: 'A', icon: 'home' }] });
        tabs.dirty = false;
        tabs.replaceProps({ _tabItems: [{ title: 'A', icon: 'user' }] });
        expect(tabs.dirty).toBe(true);
    });

    it('propagates dirtiness up to ancestors', () => {
        const parent = new SceneNode('group');
        const child = new SceneNode('rect');
        child.parent = parent;
        parent.dirty = false;
        child.dirty = false;
        child.markDirty();
        expect(child.dirty).toBe(true);
        expect(parent.dirty).toBe(true);
    });

    it('visits every node in the subtree via traverse', () => {
        const root = new SceneNode('root');
        root.syncChildren([{ type: 'rect', key: null, props: {}, children: [] }], () => {});
        const visited: string[] = [];
        root.traverse((node) => visited.push(node.type));
        expect(visited).toEqual(['root', 'rect']);
    });

    it('injects default value/focus state for controlled text inputs', () => {
        const root = new SceneNode('root');
        root.syncChildren([{ type: 'input', key: null, props: {}, children: [] }], () => {});
        const input = root.children[0];
        expect(input.props.value).toBe('');
        expect(input.props.focused).toBe(false);
        expect(input.props.cursorPos).toBe(0);
    });

    it('retains the input scroll position when the scene is reconciled', () => {
        const root = new SceneNode('root');
        const input = { type: 'input' as const, key: null, props: { type: 'email' }, children: [] };
        root.syncChildren([input], () => {});
        root.children[0].setProps({ _scrollLeft: 35 });
        root.syncChildren([input], () => {});
        expect(root.children[0].props._scrollLeft).toBe(35);
    });

    it('retains native caret and selection state when an input is reconciled', () => {
        const root = new SceneNode('root');
        const input = { type: 'input' as const, key: null, props: {}, children: [] };
        root.syncChildren([input], () => {});
        root.children[0].setProps({ _nativeEmailCaret: true, _selectionEnd: 3 });
        root.syncChildren([input], () => {});
        expect(root.children[0].props).toMatchObject({
            _nativeEmailCaret: true,
            _selectionEnd: 3,
        });
    });

    it('retains textarea browser layout and scroll state through controlled updates', () => {
        const root = new SceneNode('root');
        const textarea = (value: string) => ({
            type: 'textarea' as const,
            key: null,
            props: { value },
            children: [],
        });
        root.syncChildren([textarea('abc-def')], () => {});
        const snapshot = { text: 'abc-def', width: 184 };
        root.children[0].setProps({
            _textareaLayout: snapshot,
            _scrollTop: 32,
            _scrollHeight: 128,
            _scrollClientHeight: 96,
            _scrollClientWidth: 185,
        });
        root.syncChildren([textarea('abc-def-ghi')], () => {});
        expect(root.children[0].props).toMatchObject({
            value: 'abc-def-ghi',
            _textareaLayout: snapshot,
            _scrollTop: 32,
            _scrollHeight: 128,
            _scrollClientHeight: 96,
            _scrollClientWidth: 185,
        });
    });

    it('reuses keyed children in order through reordering, duplicates and removal', () => {
        const root = new SceneNode('root');
        const item = (key: string) => ({ type: 'rect' as const, key, props: {}, children: [] });
        root.syncChildren([item('a'), item('a'), item('b')], () => {});
        const [first, second, third] = root.children;
        const removed: SceneNode[] = [];
        root.syncChildren([item('b'), item('a')], (node) => removed.push(node));
        expect(root.children).toEqual([third, first]);
        expect(removed).toEqual([second]);
        expect(second.parent).toBeNull();
    });

    it('does not reuse a keyed child already matched by an unkeyed position', () => {
        const root = new SceneNode('root');
        root.syncChildren([{ type: 'rect', key: 'a', props: {}, children: [] }], () => {});
        const original = root.children[0];
        root.syncChildren(
            [
                { type: 'rect', key: null, props: {}, children: [] },
                { type: 'rect', key: 'a', props: {}, children: [] },
            ],
            () => {},
        );
        expect(root.children[0]).toBe(original);
        expect(root.children[1]).not.toBe(original);
    });

    it('reuses ordered type lists until nodes are added, removed or reordered', () => {
        const root = new SceneNode('root');
        const item = (type: 'button' | 'switch', key: string) => ({
            type,
            key,
            props: {},
            children: [],
        });
        root.syncChildren([item('button', 'a'), item('switch', 'b')], () => {});
        const first = sceneNodesByType(root, 'button', 'switch');
        root.children[0].setProps({ x: 10 });
        expect(sceneNodesByType(root, 'button', 'switch')).toBe(first);
        root.syncChildren([item('switch', 'b'), item('button', 'a')], () => {});
        expect(sceneNodesByType(root, 'button', 'switch')).toEqual([first[1], first[0]]);
        root.syncChildren([item('button', 'a')], () => {});
        expect(sceneNodesByType(root, 'button', 'switch')).toEqual([first[0]]);
    });
});

describe('node-driven interaction logic', () => {
    it('toggleSwitch flips checked and notifies onChange', () => {
        const node = new SceneNode('switch', { checked: false });
        let emitted: unknown;
        node.setProps({
            onChange: (value: boolean) => {
                emitted = value;
            },
        });
        toggleSwitch(node);
        expect(node.props.checked).toBe(true);
        expect(emitted).toBe(true);
    });

    it('activateButton fires onClick only when enabled', () => {
        let calls = 0;
        const enabled = new SceneNode('button');
        enabled.setProps({
            onClick: () => {
                calls += 1;
            },
        });
        activateButton(enabled);
        expect(calls).toBe(1);

        const disabled = new SceneNode('button', { disabled: true });
        disabled.setProps({
            onClick: () => {
                calls += 1;
            },
        });
        activateButton(disabled);
        expect(calls).toBe(1);
    });

    it('setButtonPressed records the press state', () => {
        const node = new SceneNode('button');
        setButtonPressed(node, true);
        expect(node.props.pressed).toBe(true);
    });

    it('selectDropdownOption sets the value, closes the list and notifies', () => {
        const node = new SceneNode('dropdown', { open: true });
        let emitted: unknown;
        node.setProps({
            onChange: (value: string) => {
                emitted = value;
            },
        });
        selectDropdownOption(node, { label: 'A', value: 'a' });
        expect(node.props.value).toBe('a');
        expect(node.props.open).toBe(false);
        expect(emitted).toBe('a');
    });

    it('tabKeyAt resolves the header index under the pointer', () => {
        const items = [
            new SceneNode('tabItem', { id: 't1' }),
            new SceneNode('tabItem', { id: 't2' }),
        ];
        expect(tabKeyAt(items, 150, 0, 200, 40)).toBe('t2');
        expect(tabKeyAt(items, 150, 40, 200, 40)).toBeUndefined();
        expect(
            tabKeyAt([new SceneNode('tabItem', { id: 't1', disabled: true })], 10, 0, 200, 40),
        ).toBeUndefined();
    });
});

function createMockEngine(
    onFrame?: (time: number, context: CanvasFrameContext) => void,
    syncAccessibility?: WebInputBridge['syncAccessibility'],
) {
    const bridge: WebInputBridge = {
        mount: () => () => {},
        update: vi.fn(),
        syncAccessibility,
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        destroy: vi.fn(),
    };
    const ownerDocument = {
        defaultView: {
            MutationObserver: class MutationObserver {
                constructor() {}
                observe() {}
                disconnect() {}
            },
        },
    };
    const canvas = {
        width: 400,
        height: 300,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
        ownerDocument,
    } as unknown as HTMLCanvasElement;
    const context = {
        canvas,
        save: vi.fn(),
        restore: vi.fn(),
        clearRect: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        scale: vi.fn(),
        setTransform: vi.fn(),
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        rect: vi.fn(),
        fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    return new CanvasEngine(context, bridge, onFrame);
}

describe('CanvasEngine frame context and keyed node transforms', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('does not create accessibility controls by default and supports enabling them', () => {
        const syncAccessibility = vi.fn();
        const engine = createMockEngine(undefined, syncAccessibility);
        engine.update([]);
        expect(syncAccessibility).not.toHaveBeenCalled();

        engine.setAccessibilityEnabled(true);
        expect(syncAccessibility).toHaveBeenCalledOnce();

        engine.setAccessibilityEnabled(false);
        expect(syncAccessibility).toHaveBeenLastCalledWith({ controls: [], order: [] });
    });

    it('looks up keyed nodes in O(1) and preserves transform overrides across updates', () => {
        const engine = createMockEngine();
        engine.update([
            {
                type: 'rect',
                key: 'box1',
                props: { x: 10, y: 20, width: 50, height: 50 },
                children: [],
            },
            { type: 'circle', key: 'ball', props: { x: 80, y: 90, radius: 20 }, children: [] },
        ]);

        expect(engine.getNode('missing')).toBeUndefined();
        expect(engine.getNode('box1')?.props.x).toBe(10);

        engine.setNodeTransforms({
            box1: { x: 120, y: 240, rotation: 0.5 },
            ball: { x: 300 },
        });
        expect(engine.getNode('box1')?.props.x).toBe(120);
        expect(engine.getNode('box1')?.props.y).toBe(240);
        expect(engine.getNode('box1')?.props.rotation).toBe(0.5);
        expect(engine.getNode('ball')?.props.x).toBe(300);

        // Reconciling a declarative update with initial coordinates keeps runtime overrides.
        engine.update([
            {
                type: 'rect',
                key: 'box1',
                props: { x: 10, y: 20, width: 60, height: 50 },
                children: [],
            },
            { type: 'circle', key: 'ball', props: { x: 80, y: 90, radius: 20 }, children: [] },
        ]);
        expect(engine.getNode('box1')?.props.width).toBe(60);
        expect(engine.getNode('box1')?.props.x).toBe(120);
        expect(engine.getNode('box1')?.props.rotation).toBe(0.5);

        // Clearing restores declared props; removing unmounts key from index.
        expect(engine.clearNodeTransform('box1')).toBe(true);
        expect(engine.getNode('box1')?.props.x).toBe(10);
        expect(engine.getNode('box1')?.props.rotation).toBeUndefined();

        engine.update([
            { type: 'circle', key: 'ball', props: { x: 80, y: 90, radius: 20 }, children: [] },
        ]);
        expect(engine.getNode('box1')).toBeUndefined();
    });

    it('passes deltaTime and runs onFrame before rendering the dirty scene', () => {
        const callbacks: Array<(time: number) => void> = [];
        vi.stubGlobal('requestAnimationFrame', (cb: (time: number) => void) => {
            callbacks.push(cb);
            return callbacks.length;
        });
        vi.stubGlobal('cancelAnimationFrame', vi.fn());

        const deltas: number[] = [];
        const events: string[] = [];
        const engine = createMockEngine((_time, ctx) => {
            deltas.push(ctx.deltaTime);
            events.push('onFrame');
            ctx.setNodeTransform('box', { x: 50 });
        });
        const originalRender = engine.render.bind(engine);
        vi.spyOn(engine, 'render').mockImplementation(() => {
            events.push('render');
            originalRender();
        });

        engine.update([
            {
                type: 'rect',
                key: 'box',
                props: { x: 0, y: 0, width: 20, height: 20 },
                children: [],
            },
        ]);
        engine.start();

        callbacks[0](1000);
        callbacks[1](1016);
        callbacks[2](1500);

        expect(deltas).toEqual([0, 16, 100]);
        expect(events.slice(0, 2)).toEqual(['onFrame', 'render']);
        expect(engine.getNode('box')?.props.x).toBe(50);

        engine.destroy();
    });
});
