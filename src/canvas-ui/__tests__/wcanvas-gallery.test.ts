import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compileScript, parse } from '@vue/compiler-sfc';
import ts from 'typescript';
import * as Vue from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import { registerCanvasImageProvider } from '../image-assets';
import * as uniApis from '../uniapp/apis';
import * as uniComponents from '../uniapp/components';
import * as uniRuntime from '../uniapp/runtime';
import { UniInputBridge } from '../uniapp/runtime';
import type { VNode } from '../types';

class HostNode {
    parent: HostNode | null = null;
    children: HostNode[] = [];
    props: Record<string, unknown> = {};
    constructor(readonly type: string) {}
}

const renderer = Vue.createRenderer<HostNode, HostNode>({
    createElement: (type) => new HostNode(type),
    createText: () => new HostNode('text'),
    createComment: () => new HostNode('comment'),
    setText: () => {},
    setElementText: () => {},
    patchProp: (element, key, _old, value) => {
        element.props[key] = value;
    },
    insert: (child, parent) => {
        child.parent = parent;
        parent.children.push(child);
    },
    remove: (child) => {
        if (child.parent)
            child.parent.children = child.parent.children.filter((node) => node !== child);
    },
    parentNode: (element) => element.parent,
    nextSibling: () => null,
});

afterEach(() => {
    vi.unstubAllGlobals();
});

function galleryComponent(): Vue.Component {
    const filename = resolve('src/demos/wcanvas.uvue');
    const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
    expect(errors).toEqual([]);
    const script = compileScript(descriptor, { id: 'gallery-test', inlineTemplate: true });
    const js = ts.transpileModule(script.content, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const wcanvas = Vue.defineComponent({
        props: ['width', 'height', 'nodes', 'touchEnabled'],
        setup: (props) => () => Vue.h('gallery-canvas', { ...props }),
    });
    const componentModule = { exports: {} as { default?: Vue.Component } };
    new Function('require', 'module', 'exports', js)(
        (name: string) => {
            if (name === 'vue') return Vue;
            if (name === '../canvas-ui/uniapp/WCanvas.uvue') return wcanvas;
            if (name === '../canvas-ui/uniapp/runtime') return uniRuntime;
            if (name === '../canvas-ui/uniapp/apis') return uniApis;
            if (name === '../canvas-ui/uniapp/components') return uniComponents;
            throw new Error(`Unexpected dependency: ${name}`);
        },
        componentModule,
        componentModule.exports,
    );
    if (!componentModule.exports.default) throw new Error('Gallery component was not compiled');
    return componentModule.exports.default;
}

function findSections(parent: HostNode): HostNode[] {
    return parent.children.flatMap((child) =>
        child.type === 'gallery-canvas' ? [child] : findSections(child),
    );
}

describe('WCanvas example gallery', () => {
    it('updates a scene without adding its VNodes to the parent render block', async () => {
        const root = new HostNode('root');
        const count = Vue.ref(0);
        let blockChildCount = -1;
        const canvas = Vue.defineComponent({
            props: ['nodes'],
            setup: (props) => () => Vue.h('gallery-canvas', { nodes: props.nodes }),
        });
        const app = renderer.createApp({
            setup() {
                const scene = uniApis.defineCanvasScene(() =>
                    Vue.createVNode(uniComponents.Group, null, {
                        default: () => [
                            Vue.createVNode(uniComponents.Text, { text: `Count: ${count.value}` }),
                            Vue.createVNode(uniComponents.Button, {
                                text: 'Add',
                                onClick: () => count.value++,
                            }),
                        ],
                    }),
                );
                return () => {
                    Vue.openBlock();
                    const block = Vue.createElementBlock('div', null, [
                        Vue.createVNode(canvas, { nodes: scene.value }, null, 8, ['nodes']),
                    ]);
                    const dynamicChildren: unknown = Reflect.get(block, 'dynamicChildren');
                    blockChildCount = Array.isArray(dynamicChildren) ? dynamicChildren.length : -1;
                    return block;
                };
            },
        });
        app.mount(root);
        expect(blockChildCount).toBe(1);

        const section = findSections(root)[0];
        const scene = section.props.nodes as VNode[];
        (scene[0].children[1].props.onClick as () => void)();
        await Vue.nextTick();

        expect((section.props.nodes as VNode[])[0].children[0].props.text).toBe('Count: 1');
        app.unmount();
    });

    it('renders the example scenes and dispatches a button click', async () => {
        const root = new HostNode('root');
        const app = renderer.createApp(galleryComponent());
        app.component('picker', {
            setup:
                (_props, { slots }) =>
                () =>
                    Vue.h('picker-control', slots.default?.()),
        });
        app.component(
            'scroll-view',
            Vue.defineComponent({
                setup:
                    (_props, { slots }) =>
                    () =>
                        Vue.h('scroll-view-host', slots.default?.()),
            }),
        );
        app.mount(root);
        const [sceneSection, ...sections] = findSections(root);
        const scene = sceneSection.props.nodes as VNode[];
        expect(scene).toHaveLength(1);
        expect(scene[0].type).toBe('group');
        expect(scene[0].children.map((node) => node.type)).toEqual(['rect', 'group']);
        const content = scene[0].children[1];
        expect(content.children.map((node) => node.type)).toEqual(['text', 'button']);
        (content.children[1].props.onClick as () => void)();
        await Vue.nextTick();
        expect((sceneSection.props.nodes as VNode[])[0].children[1].children[0].props.text).toBe(
            'defineCanvasScene：1',
        );
        expect(sections).toHaveLength(5);
        expect(sections[0].props.touchEnabled).toBe(true);
        expect(sections[4].props.touchEnabled).toBe(true);
        expect(
            (sections[4].props.nodes as VNode[]).some(
                (item) => item.props.text === '当前环境缺少离屏画布，',
            ),
        ).toBe(true);

        vi.stubGlobal('uni', {
            createVideoContext: () => null,
            chooseVideo: (options: { success(result: { tempFilePath: string }): void }) =>
                options.success({ tempFilePath: 'selected.mp4' }),
        });
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const engines: CanvasEngine[] = [];
        const bridges: UniInputBridge[] = [];
        const unregisterProviders: Array<() => void> = [];
        const fillText = vi.fn();
        for (const section of sections) {
            const canvas = {
                width: section.props.width as number,
                height: section.props.height as number,
                getBoundingClientRect: () => ({
                    left: 0,
                    top: 0,
                    width: section.props.width as number,
                    height: section.props.height as number,
                }),
                setPointerCapture() {},
                hasPointerCapture: () => true,
                releasePointerCapture() {},
            };
            const context = new Proxy(
                { canvas },
                {
                    get(target, key) {
                        if (key in target) return Reflect.get(target, key);
                        if (key === 'measureText')
                            return (text: string) => ({ width: text.length * 8 });
                        if (key === 'fillText') return fillText;
                        if (key === 'getTransform')
                            return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
                        if (key === 'createLinearGradient' || key === 'createRadialGradient')
                            return () => ({ addColorStop() {} });
                        return () => {};
                    },
                },
            ) as unknown as CanvasRenderingContext2D;
            unregisterProviders.push(
                registerCanvasImageProvider(context, {
                    get: () => ({ width: 72, height: 72 }) as HTMLCanvasElement,
                    subscribe: () => () => {},
                }),
            );
            const bridge = new UniInputBridge();
            bridges.push(bridge);
            const engine = new CanvasEngine(context, bridge);
            engines.push(engine);
            engine.update(section.props.nodes as VNode[]);
            engine.render();
        }
        expect(log).not.toHaveBeenCalled();
        const grid = engines[1].scene.children.find((child) => child.type === 'grid');
        expect(grid).toBeDefined();
        const gridNode = (sections[1].props.nodes as VNode[]).find((item) => item.type === 'grid');
        expect(gridNode?.children).toHaveLength(1002);
        expect(gridNode?.children[2].children[1].props.text).toBe('Item 0');
        expect(gridNode?.children[1001].children[1].props.text).toBe('Item 999');
        expect(grid?.children.length).toBeLessThan(20);
        expect(grid?.children[0].props._gridItemWidth).toBeCloseTo(189.33, 2);
        expect(grid?.children[2].props.y).toBe(158);
        expect(fillText).toHaveBeenCalledWith(
            '跨两列的内容组',
            expect.any(Number),
            expect.any(Number),
        );
        expect(fillText).toHaveBeenCalledWith('User 1', expect.any(Number), expect.any(Number));
        expect(fillText).toHaveBeenCalledWith('轮播一', expect.any(Number), expect.any(Number));
        const dataNodes = sections[1].props.nodes as VNode[];
        const dropdown = dataNodes.find((item) => item.type === 'dropdown');
        expect(dropdown?.props.options).toEqual([
            'Apple',
            'Banana',
            'Cherry',
            'Date',
            'Elderberry',
            'Fig',
            'Grape',
            'Honeydew',
            'Indian Fig',
            'Jackfruit',
            'Kiwi',
            'Lemon',
            'Mango',
            'Nectarine',
            'Orange',
            'Papaya',
            'Quince',
            'Raspberry',
            'Strawberry',
            'Tangerine',
            'Ugli Fruit',
            'Vanilla Bean',
            'Watermelon',
            'Xigua',
            'Yellow Passion Fruit',
            'Zucchini',
        ]);
        const tableNodes = sections[2].props.nodes as VNode[];
        const table = tableNodes.find((item) => item.type === 'table');
        const rows = table?.props.rows as Array<Record<string, unknown>>;
        expect(rows).toHaveLength(500);
        expect(rows[0]).toMatchObject({
            name: 'User 1',
            email: 'user1@example.com',
            role: 'Admin',
            status: 'Active',
        });
        expect(rows[499]).toMatchObject({
            name: 'User 500',
            email: 'user500@example.com',
            role: 'Moderator',
            status: 'Banned',
        });
        expect(
            (table?.props.columns as Array<{ key: string }>).map((column) => column.key),
        ).toEqual(['id', 'name', 'email', 'role', 'status']);
        expect(tableNodes.find((item) => item.type === 'pagination')?.props).toMatchObject({
            total: 500,
            current: 1,
            pageSize: 10,
        });

        const dragTarget = (width: number, height: number) => ({
            width,
            height,
            getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
            setPointerCapture: vi.fn(),
            hasPointerCapture: () => true,
            releasePointerCapture: vi.fn(),
        });
        const gridTouch = {
            currentTarget: dragTarget(sections[1].props.width as number, 860),
            clientX: 301,
            clientY: 666,
            pointerId: 7,
            pointerType: 'touch',
            preventDefault: vi.fn(),
        };
        engines[1].pointerDown(gridTouch);
        engines[1].pointerMove({ ...gridTouch, clientY: 825 });
        engines[1].pointerUp({ ...gridTouch, clientY: 825 });
        expect(grid?.children.some((item) => item.children[1]?.props.text === 'Item 999')).toBe(
            true,
        );

        const tableTouch = {
            ...gridTouch,
            currentTarget: dragTarget(726, 330),
            clientX: 723,
            clientY: 45,
        };
        engines[2].pointerDown(tableTouch);
        engines[2].pointerMove({ ...tableTouch, clientY: 255 });
        engines[2].pointerUp({ ...tableTouch, clientY: 255 });
        const tableBody = engines[2].scene.children.find((child) => child.type === 'table')
            ?.children[1];
        expect(tableBody?.children.some((row) => row.props._rawKey === '500')).toBe(true);

        const pointer = {
            currentTarget: {
                width: sections[0].props.width as number,
                height: 1380,
                getBoundingClientRect: () => ({
                    left: 0,
                    top: 0,
                    width: sections[0].props.width as number,
                    height: 1380,
                }),
                setPointerCapture() {},
                hasPointerCapture: () => true,
                releasePointerCapture() {},
            },
            clientX: 40,
            clientY: 90,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault() {},
        };
        engines[0].pointerDown(pointer);
        engines[0].pointerUp(pointer);
        await Vue.nextTick();
        const nodes = sections[0].props.nodes as VNode[];
        expect(nodes.some((item) => item.props.text === '点击次数：1')).toBe(true);
        const canvasInput = bridges[0].entries().find((entry) => entry.id.startsWith('input:'));
        if (!canvasInput) throw new Error('Canvas input was not mounted');
        expect(canvasInput.layout.transform.slice(4)).toEqual([16, 668]);
        bridges[0].input(canvasInput.id, '画布输入', 4);
        await Vue.nextTick();
        expect(
            (sections[0].props.nodes as VNode[]).find((item) => item.type === 'input')?.props.value,
        ).toBe('画布输入');
        const date = bridges[0].entries().find((entry) => entry.id.startsWith('datePicker:'));
        const textarea = bridges[0].entries().find((entry) => entry.id.startsWith('textarea:'));
        const number = bridges[0].entries().find((entry) => entry.id.startsWith('inputNumber:'));
        if (!date || !textarea || !number) throw new Error('Canvas form controls were not mounted');
        bridges[0].input(date.id, '2026-12-20', 10);
        bridges[0].input(textarea.id, '多行内容', 4);
        bridges[0].input(number.id, '4.5', 3);
        await Vue.nextTick();
        const formNodes = sections[0].props.nodes as VNode[];
        expect(formNodes.find((item) => item.type === 'datePicker')?.props.value).toBe(
            '2026-12-20',
        );
        expect(formNodes.find((item) => item.type === 'textarea')?.props.value).toBe('多行内容');
        expect(formNodes.find((item) => item.type === 'input')?.props.value).toBe('多行内容');
        expect(formNodes.find((item) => item.type === 'radio')?.props.options).toEqual([
            'Small',
            'Medium',
            'Large',
            'Large2',
            'Large3',
        ]);
        expect(formNodes.find((item) => item.type === 'checkbox')?.props.options).toEqual([
            'Email',
            'SMS',
            'SMS2',
            'SMS3',
        ]);
        expect(formNodes.find((item) => item.type === 'inputNumber')?.props.value).toBe(4.5);
        expect(formNodes.some((item) => item.type === 'upload')).toBe(true);

        const morePointer = {
            ...pointer,
            currentTarget: {
                ...pointer.currentTarget,
                height: 1940,
                getBoundingClientRect: () => ({
                    left: 0,
                    top: 0,
                    width: sections[3].props.width as number,
                    height: 1940,
                }),
            },
            clientY: 820,
        };
        const menuPointer = { ...morePointer, clientX: 60, clientY: 250 };
        engines[3].pointerDown(menuPointer);
        engines[3].pointerUp(menuPointer);
        await Vue.nextTick();
        expect(
            (sections[3].props.nodes as VNode[]).find((item) => item.type === 'menu')?.props
                .selectedKey,
        ).toBe('intro');

        engines[3].update(sections[3].props.nodes as VNode[]);
        const carouselPointer = { ...morePointer, clientX: 160, clientY: 712 };
        engines[3].pointerDown(carouselPointer);
        engines[3].pointerUp(carouselPointer);
        await Vue.nextTick();
        expect(
            (sections[3].props.nodes as VNode[]).find((item) => item.type === 'carousel')?.props
                .activeIndex,
        ).toBe(1);

        engines[3].update(sections[3].props.nodes as VNode[]);
        engines[3].pointerDown(morePointer);
        engines[3].pointerUp(morePointer);
        await Vue.nextTick();
        const moreNodes = sections[3].props.nodes as VNode[];
        expect(moreNodes.find((item) => item.type === 'dialog')?.props.open).toBe(true);

        const dialog = moreNodes.find((item) => item.type === 'dialog');
        (dialog?.props.onCancel as () => void)();
        await Vue.nextTick();
        engines[3].update(sections[3].props.nodes as VNode[]);
        const videoPointer = { ...morePointer, clientX: 40, clientY: 1505 };
        engines[3].pointerDown(videoPointer);
        engines[3].pointerUp(videoPointer);
        await Vue.nextTick();
        engines[3].update(sections[3].props.nodes as VNode[]);
        expect(bridges[3].videoEntries()).toHaveLength(2);
        expect(bridges[3].videoEntries()[0].src).toBe('selected.mp4');

        engines.forEach((engine) => engine.destroy());
        unregisterProviders.forEach((unregister) => unregister());
        app.unmount();
        log.mockRestore();
        vi.unstubAllGlobals();
    });

    it('shows all glass controls and updates their values on supported WeChat mini-programs', async () => {
        vi.stubGlobal('OffscreenCanvas', undefined);
        vi.stubGlobal('document', undefined);
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'ios' }),
            createOffscreenCanvas: vi.fn(),
        });
        const root = new HostNode('root');
        const app = renderer.createApp(galleryComponent());
        app.component(
            'scroll-view',
            Vue.defineComponent({
                setup:
                    (_props, { slots }) =>
                    () =>
                        Vue.h('scroll-view-host', slots.default?.()),
            }),
        );
        app.mount(root);
        const section = findSections(root)[5];
        const glassNodes = () => section.props.nodes as VNode[];
        const glass = (kind: string) => {
            const node = glassNodes().find((item) => item.type === kind);
            if (!node) throw new Error(`Missing ${kind} in WeChat gallery`);
            return node;
        };
        expect(
            glassNodes()
                .filter((node) => node.type.startsWith('glass'))
                .map((node) => node.type),
        ).toEqual([
            'glassButton',
            'glassSlider',
            'glassSwitch',
            'glassTabs',
            'glassRadio',
            'glassCheckbox',
            'glassCard',
            'glassInput',
        ]);
        (glass('glassButton').props.onClick as () => void)();
        (glass('glassSlider').props.onChange as (value: number) => void)(70);
        (glass('glassSwitch').props.onChange as (value: boolean) => void)(true);
        (glass('glassTabs').props.onChange as (value: string) => void)('month');
        await Vue.nextTick();
        expect(glassNodes().some((node) => node.props.text === '点击次数：1')).toBe(true);
        expect(glass('glassSlider').props.value).toBe(70);
        expect(glass('glassSwitch').props.checked).toBe(true);
        expect(glass('glassTabs').props.value).toBe('month');

        const canvas = {
            width: 344,
            height: 680,
            getBoundingClientRect: () => ({ left: 24, top: -150, width: 344, height: 680 }),
            setPointerCapture() {},
            hasPointerCapture: () => true,
            releasePointerCapture() {},
        };
        const context = new Proxy(
            { canvas },
            {
                get(target, key) {
                    if (key in target) return Reflect.get(target, key);
                    if (key === 'measureText')
                        return (text: string) => ({ width: text.length * 8 });
                    return () => {};
                },
            },
        ) as unknown as CanvasRenderingContext2D;
        const bridge = new UniInputBridge();
        const engine = new CanvasEngine(context, bridge);
        engine.update(glassNodes());
        const touch = (x: number, y: number) => {
            const event = {
                currentTarget: canvas,
                clientX: x + 24,
                clientY: y - 150,
                pointerId: 1,
                pointerType: 'touch',
                preventDefault() {},
            };
            engine.pointerDown(event);
            engine.pointerUp(event);
        };
        touch(100, 394);
        await Vue.nextTick();
        expect(glass('glassRadio').props.value).toBe('单选二');
        expect(glass('glassCheckbox').props.value).toEqual(['多选一']);
        engine.update(glassNodes());
        touch(100, 444);
        await Vue.nextTick();
        expect(glass('glassRadio').props.value).toBe('单选二');
        expect(glass('glassCheckbox').props.value).toEqual(['多选一', '多选二']);
        const input = bridge.entries().find((entry) => entry.id.startsWith('glassInput:'));
        if (!input) throw new Error('Glass input was not mounted');
        expect(input.layout.transform.slice(4)).toEqual([16, 605]);
        bridge.input(input.id, '文本', 2);
        await Vue.nextTick();
        expect(glass('glassInput').props.value).toBe('文本');
        engine.destroy();
        app.unmount();
    });
});
