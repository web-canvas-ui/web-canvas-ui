import { createRenderer, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Canvas } from '../vue/Canvas';
import { Dialog, Input } from '../vue/components';

const update = vi.hoisted(() => vi.fn());
vi.mock('../engine', () => ({
    CanvasEngine: class {
        update = update;
        start() {}
        destroy() {}
    },
}));
vi.mock('../input-bridge', () => ({ WebInputBridge: class {} }));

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
    vi.unstubAllGlobals();
});

describe('Vue Canvas', () => {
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
});
