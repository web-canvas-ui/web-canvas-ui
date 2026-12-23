import { createRenderer, h, nextTick, ref, type Component } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Canvas } from '../vue/Canvas';
import { Dialog, Grid, GridItem, Input, Pagination, Table, Text } from '../vue/components';
import { compileVueChildren } from '../vue/compile';

const update = vi.hoisted(() => vi.fn());
const setStaticCacheEnabled = vi.hoisted(() => vi.fn());
const setTouchEnabled = vi.hoisted(() => vi.fn());
const engineOptions = vi.hoisted(() => vi.fn());
const resize = vi.hoisted(() => vi.fn());
vi.mock('../worker/client', () => ({
    WorkerCanvasEngine: class {
        constructor(options: unknown) {
            engineOptions(options);
        }
        update = update;
        setStaticCacheEnabled = setStaticCacheEnabled;
        setTouchEnabled = setTouchEnabled;
        resize = resize;
        start() {}
        destroy() {}
    },
}));

interface HostNode {
    parent: HostNode | null;
    parentElement: HostNode | null;
    children: HostNode[];
    getContext(): { scale: () => void };
    addEventListener(): void;
    removeEventListener(): void;
}

function hostNode(): HostNode {
    return {
        parent: null,
        parentElement: null,
        children: [],
        getContext: () => ({ scale: () => {} }),
        addEventListener: () => {},
        removeEventListener: () => {},
    };
}

const renderer = createRenderer<HostNode, HostNode>({
    createElement: hostNode,
    createText: hostNode,
    createComment: hostNode,
    setText: () => {},
    setElementText: () => {},
    patchProp: () => {},
    insert: (child, parent) => {
        child.parent = parent;
        child.parentElement = parent;
        parent.children.push(child);
    },
    remove: (child) => {
        if (child.parent)
            child.parent.children = child.parent.children.filter((item) => item !== child);
    },
    parentNode: (node) => node.parent,
    nextSibling: () => null,
});

afterEach(() => {
    update.mockClear();
    setStaticCacheEnabled.mockClear();
    setTouchEnabled.mockClear();
    engineOptions.mockClear();
    resize.mockClear();
    vi.unstubAllGlobals();
});

describe('Vue Canvas', () => {
    it('supports enabling and disabling web touch gestures reactively', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 1 });
        const enabled = ref(false);
        const app = renderer.createApp({
            setup: () => () => h(Canvas, { width: 400, height: 300, touchEnabled: enabled.value }),
        });
        app.mount(hostNode());
        expect(engineOptions).toHaveBeenCalledWith(
            expect.objectContaining({ touchEnabled: false }),
        );
        enabled.value = true;
        await nextTick();
        expect(setTouchEnabled).toHaveBeenLastCalledWith(true);
        enabled.value = false;
        await nextTick();
        expect(setTouchEnabled).toHaveBeenLastCalledWith(false);
        app.unmount();
    });

    it('reuses virtual grids until a reactive grid child changes', () => {
        const label = ref('first');
        const slot = vi.fn(() => h(GridItem, {}, () => h(Text, { text: label.value })));
        const grid = h(Grid as Component, { virtual: true, height: 100 }, slot);
        const first = compileVueChildren(grid)[0];
        expect(compileVueChildren(grid)[0]).toBe(first);
        expect(slot).toHaveBeenCalledTimes(1);

        label.value = 'second';
        const second = compileVueChildren(grid)[0];
        expect(second).not.toBe(first);
        expect(second.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(second.children[0].children[0].props.text).toBe('second');
        expect(first.children[0].children[0].props.text).toBe('first');
        expect(slot).toHaveBeenCalledTimes(2);
    });

    it('updates a stable virtual grid when a slot dependency changes', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 1 });
        const label = ref('first');
        const grid = h(Grid as Component, { virtual: true, height: 100 }, () =>
            h(GridItem, {}, () => h(Text, { text: label.value })),
        );
        const app = renderer.createApp({
            setup: () => () => h(Canvas, { width: 400, height: 300 }, () => grid),
        });
        app.mount(hostNode());
        const first = update.mock.lastCall?.[0][0];
        label.value = 'second';
        await nextTick();
        const second = update.mock.lastCall?.[0][0];
        expect(second.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(second.children[0].children[0].props.text).toBe('second');
        app.unmount();
    });

    it('reuses recreated virtual grids after unrelated updates', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 1 });
        const label = ref('first');
        const counter = ref(0);
        const app = renderer.createApp({
            setup: () => () =>
                h(Canvas, { width: 400, height: 300 }, () => [
                    h(Grid as Component, { virtual: true, height: 100 }, () =>
                        h(GridItem, {}, () => h(Text, { text: label.value })),
                    ),
                    h(Text, { text: String(counter.value) }),
                ]),
        });
        app.mount(hostNode());
        const first = update.mock.lastCall?.[0][0];
        counter.value++;
        await nextTick();
        expect(update.mock.lastCall?.[0][0]).toBe(first);
        label.value = 'second';
        await nextTick();
        const changed = update.mock.lastCall?.[0][0];
        expect(changed.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(changed.children[0].children[0].props.text).toBe('second');
        app.unmount();
    });

    it('normalizes table and pagination attributes and retains event handlers', () => {
        const selectionChange = vi.fn();
        const pageChange = vi.fn();
        const sizeChange = vi.fn();
        const [table, pagination] = compileVueChildren([
            h(Table, {
                width: 200,
                height: 100,
                columns: [],
                rows: [],
                'selected-row-keys': ['a'],
                compact: true,
                'border-color': '#123456',
                'border-width': 3,
                'show-row-border': true,
                'show-vertical-border': false,
                onSelectionChange: selectionChange,
            }),
            h(Pagination, {
                total: 100,
                'page-size': 20,
                'page-size-options': [10, 20],
                onChange: pageChange,
                onPageSizeChange: sizeChange,
            }),
        ]);
        expect(table.props).toMatchObject({
            selectedRowKeys: ['a'],
            compact: true,
            borderColor: '#123456',
            borderWidth: 3,
            showRowBorder: true,
            showVerticalBorder: false,
        });
        expect(pagination.props).toMatchObject({
            pageSize: 20,
            pageSizeOptions: [10, 20],
        });
        expect(table.props.onSelectionChange).toBe(selectionChange);
        expect(pagination.props.onChange).toBe(pageChange);
        expect(pagination.props.onPageSizeChange).toBe(sizeChange);
    });

    it('updates the scene when reactive values are read only inside its slot', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 1 });
        const open = ref(false);
        const placeholder = ref('Before');
        const app = renderer.createApp({
            setup: () => () =>
                h(Canvas, { width: 400, height: 300 }, () =>
                    h(Dialog, { open: open.value }, () =>
                        h(Input, { placeholder: placeholder.value }),
                    ),
                ),
        });
        app.mount(hostNode());
        expect(update.mock.lastCall?.[0][0].props.open).toBe(false);
        open.value = true;
        placeholder.value = 'After';
        await nextTick();
        const scene = update.mock.lastCall?.[0];
        expect(scene[0].props.open).toBe(true);
        expect(scene[0].children[0].props.placeholder).toBe('After');
        app.unmount();
    });

    it('updates static caching without recreating the canvas', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 1 });
        const enabled = ref(false);
        const app = renderer.createApp({
            setup: () => () => h(Canvas, { width: 400, height: 300, staticCache: enabled.value }),
        });
        app.mount(hostNode());
        expect(setStaticCacheEnabled).toHaveBeenLastCalledWith(false);
        enabled.value = true;
        await nextTick();
        expect(setStaticCacheEnabled).toHaveBeenLastCalledWith(true);
        app.unmount();
    });

    it('resizes the transferred canvas without recreating the worker', async () => {
        vi.stubGlobal('window', { devicePixelRatio: 2 });
        const width = ref(400);
        const app = renderer.createApp({
            setup: () => () => h(Canvas, { width: width.value, height: 300 }),
        });
        app.mount(hostNode());
        width.value = 500;
        await nextTick();
        expect(resize).toHaveBeenCalledWith(500, 300, 2);
        app.unmount();
    });
});
