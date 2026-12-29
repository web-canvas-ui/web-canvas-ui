import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { compileChildren } from '../react-native/components/shared';
import { reuseNativeVirtualGrids } from '../react-native/forms';
import { expandNativeComposites, type CompositeState } from '../react-native/composites';
import {
    glassRegions,
    nativeDamage,
    nativeFrameDamage,
    nativeVertexUpdates,
} from '../react-native/damage';
import { advanceLenses, type LensSprings } from '../react-native/lens-motion';
import {
    nativeGlassTabsDragPoint,
    nativeGlassTabsDragPosition,
    nativeGlassTabsDropIndex,
    startNativeGlassTabsDrag,
} from '../react-native/glass-tabs';
import {
    Alert,
    Button,
    Carousel,
    CarouselItem,
    Collapse,
    CollapseItem,
    Circle,
    Dialog,
    DatePicker,
    Dropdown,
    Form,
    FormItem,
    Flex,
    GlassButton,
    GlassCard,
    GlassCheckbox,
    GlassInput,
    GlassRadio,
    GlassSlider,
    GlassSwitch,
    GlassTabs,
    Group,
    Grid,
    GridItem,
    Image,
    Input,
    InputNumber,
    Menu,
    Pagination,
    Popover,
    PopoverContent,
    ScrollView,
    Slider,
    Stack,
    Switch,
    Rect,
    Tabs,
    TabItem,
    Text,
    Tooltip,
} from '../react-native/components';
import { popupPosition } from '../components/Popup/placement';
import { nativeTooltips } from '../react-native/tooltip';
import { nativePopovers } from '../react-native/popover';
import {
    nativeContentHeight,
    nativeGridViewportBounds,
    nativeScrollbarPaint,
} from '../react-native/scroll-view';
import { nativeImageBounds } from '../react-native/image';
import { nativeGuideBounds } from '../react-native/guide-geometry';
import {
    nativeAlphabeticTextTranslation,
    nativeWebTextBaselineOffset,
} from '../react-native/text-baseline';
import { measureTextBox } from '../components/Text/text';
import { nativeSolidIcon } from '../react-native/icon';
import { ICON_NAMES } from '../components/Icon/icon';
import { activeNativeDialog, cancelNativeDialog } from '../react-native/dialog';
import {
    calendarDays,
    calendarMonth,
    dateInBounds,
    moveCalendarMonth,
} from '../react-native/date-picker';
import { applyNativeTheme, nativePalette, nativeThemeFromClassName } from '../react-native/theme';
import {
    expandNativePagination,
    reconcileNativePagination,
    type NativePaginationState,
} from '../react-native/pagination';
import {
    editNativeNumber,
    nativeNumberState,
    normalizeNativeNumber,
    stepNativeNumber,
} from '../react-native/number-input';
import {
    createNativeCanvasFrame,
    FLOATS_PER_VERTEX,
    hitTestNativeButton,
    hitTestNativeChoice,
    hitTestNativeSlider,
    hitTestNativeSwitch,
    isInsideNativeInput,
    nativeSliderValueAt,
    nativeTextLayersEqual,
    type NativeCanvasNode,
    type NativeTextLayer,
} from '../react-native/scene';

describe('React Native WebGPU scene', () => {
    it('reports visible component guide dimensions and preserves clipping and transforms', () => {
        const clip = { x: 10, y: 20, width: 40, height: 30 };
        const transform = [1, 0, 0, 1, 5, 6] as const;
        const guides = nativeGuideBounds([
            { type: 'rect', key: 'rect', props: { x: 12, y: 25, width: 80, height: 30 }, clip },
            { type: 'circle', key: 'circle', props: { x: 50, y: 60, radius: 5 }, transform },
            { type: 'rect', key: 'hidden', hidden: true, props: { width: 30, height: 30 } },
            { type: 'group', key: 'nested', transformedGroup: true, props: {} },
        ]);
        expect(guides).toMatchObject([
            { key: 'rect', x: 12, y: 25, width: 80, height: 30, clip },
            { key: 'circle', x: 45, y: 55, width: 10, height: 10, transform },
        ]);
    });

    it('uses the rendered native text and measured media dimensions for guides', () => {
        const nodes = [
            { type: 'text' as const, key: 'text', props: { x: 10, y: 20, text: 'Hello' } },
            { type: 'video' as const, key: 'video', props: { x: 0, y: 0 } },
        ];
        const frame = {
            textLayers: [
                {
                    key: 'text',
                    text: 'Hello',
                    x: 10,
                    y: 20,
                    width: 100,
                    height: 40,
                    fontSize: 16,
                    fontFamily: 'sans-serif',
                    color: '#000',
                    textAlign: 'left' as const,
                    fontWeight: 'normal' as const,
                    button: false,
                },
            ],
            images: [],
        };
        expect(
            nativeGuideBounds(nodes, frame, { video: { width: 240, height: 135 } }),
        ).toMatchObject([
            { key: 'text', width: 100, height: 40 },
            { key: 'video', width: 240, height: 135 },
        ]);
    });

    it('applies frosted to glass backgrounds rather than slider, switch and tabs thumbs', () => {
        const options = { frosted: true, gradient: { from: '#ff000080', to: '#0000ff80' } };
        const controls = [
            React.createElement(GlassButton, { ...options, rotation: 0.3 }),
            React.createElement(GlassCard, options),
            React.createElement(GlassInput, options),
            React.createElement(GlassSwitch, options),
            React.createElement(GlassSlider, options),
            React.createElement(GlassRadio, { ...options, options: ['A'] }),
            React.createElement(GlassCheckbox, { ...options, options: ['A'] }),
            React.createElement(GlassTabs, { ...options, options: ['A', 'B'], value: 'A' }),
        ];
        controls.forEach((control, index) => {
            const nodes = expandNativeComposites(
                compileChildren(control),
                new Map(),
                vi.fn(),
            ).nodes;
            const vertices = createNativeCanvasFrame(nodes, 500, 300).vertices;
            const glass = Array.from(
                { length: vertices.length / FLOATS_PER_VERTEX },
                (_, vertex) => vertex * FLOATS_PER_VERTEX,
            ).filter((offset) => vertices[offset + 11] > 0.5);
            expect(glass.length).toBeGreaterThan(0);
            if (index === 3 || index === 4 || index === 7) {
                expect(glass.some((offset) => vertices[offset + 11] === 3)).toBe(true);
                expect(glass.some((offset) => vertices[offset + 11] === 5)).toBe(true);
                expect(glass.every((offset) => [3, 5].includes(vertices[offset + 11]))).toBe(true);
            } else {
                expect(
                    glass.every((offset) => vertices[offset + 11] === (index === 0 ? 8 : 7)),
                ).toBe(true);
                expect(vertices[glass[0] + 2]).not.toBe(vertices[glass[2] + 2]);
            }
        });
        const invalid: NativeCanvasNode = {
            type: 'glassCard',
            key: 'invalid',
            props: { gradient: { from: 'red', to: '#ffffff' } },
        };
        expect(() => createNativeCanvasFrame([invalid], 100, 100)).toThrow(/gradient colors/);
    });

    it('reuses unchanged text layers but detects visible, transform and clip changes', () => {
        const layer: NativeTextLayer = {
            key: 'text',
            text: 'Hello',
            x: 10,
            y: 20,
            width: 100,
            height: 30,
            fontSize: 14,
            fontFamily: 'sans-serif',
            color: '#000',
            textAlign: 'left',
            fontWeight: 'normal',
            button: false,
            transform: [1, 0, 0, 1, 0, 0],
            clip: { x: 0, y: 0, width: 100, height: 50 },
        };
        expect(
            nativeTextLayersEqual(layer, {
                ...layer,
                transform: [1, 0, 0, 1, 0, 0],
                clip: { x: 0, y: 0, width: 100, height: 50 },
            }),
        ).toBe(true);
        const changes: NativeTextLayer[] = [
            { ...layer, text: 'Changed' },
            { ...layer, x: 11 },
            { ...layer, fontSize: 16 },
            { ...layer, accessibilityHidden: true },
            { ...layer, transform: [1, 0, 0, 1, 1, 0] },
            { ...layer, clip: { x: 0, y: 0, width: 90, height: 50 } },
            { ...layer, clip: undefined },
        ];
        for (const changed of changes) {
            expect(nativeTextLayersEqual(layer, changed)).toBe(false);
        }
    });

    it('converts scrollbar colors and gradient stops for native rendering', () => {
        expect(nativeScrollbarPaint(undefined, '#aaa', 10, 100)).toEqual({ color: '#aaa' });
        expect(nativeScrollbarPaint('#123456', '#aaa', 10, 100)).toEqual({ color: '#123456' });
        expect(
            nativeScrollbarPaint(
                {
                    type: 'linear',
                    direction: 'horizontal',
                    stops: [
                        { offset: 1, color: '#fff' },
                        { offset: 0, color: '#000' },
                    ],
                },
                '#aaa',
                10,
                100,
            ),
        ).toEqual({ gradient: 'linear-gradient(90deg, #000 0%, #fff 100%)' });
        expect(
            nativeScrollbarPaint(
                {
                    type: 'linear',
                    from: { x: 0.25, y: 0.5 },
                    to: { x: 0.75, y: 0.5 },
                    stops: [
                        { offset: 0, color: '#000' },
                        { offset: 1, color: '#fff' },
                    ],
                },
                '#aaa',
                100,
                40,
            ),
        ).toEqual({ gradient: 'linear-gradient(90deg, #000 25%, #fff 75%)' });
        expect(() =>
            nativeScrollbarPaint(
                { type: 'linear', stops: [{ offset: 1.1, color: '#000' }] },
                '#aaa',
                10,
                100,
            ),
        ).toThrow(/offset/);
        for (const point of [{ from: { x: 0, y: 0 } }, { to: { x: 1, y: 1 } }]) {
            expect(() =>
                nativeScrollbarPaint(
                    { type: 'linear', ...point, stops: [{ offset: 0, color: '#000' }] },
                    '#aaa',
                    10,
                    100,
                ),
            ).toThrow(/from and to points/);
        }
    });

    it('renders Rect gradients between custom normalized points', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'rect',
                    key: 'gradient',
                    props: {
                        x: 10,
                        y: 20,
                        width: 80,
                        height: 60,
                        color: {
                            type: 'linear',
                            from: { x: 0.25, y: 0.25 },
                            to: { x: 0.75, y: 0.75 },
                            stops: [
                                { offset: 0, color: '#ff0000' },
                                { offset: 1, color: '#0000ff' },
                            ],
                        },
                    },
                },
            ],
            120,
            100,
        );
        const vertexColor = (vertex: number) =>
            Array.from(
                frame.vertices.slice(
                    vertex * FLOATS_PER_VERTEX + 2,
                    vertex * FLOATS_PER_VERTEX + 6,
                ),
            );

        expect(vertexColor(0)).toEqual([1, 0, 0, 1]);
        expect(vertexColor(1)[0]).toBeCloseTo(0.22, 5);
        expect(vertexColor(1)[2]).toBeCloseTo(0.78, 5);
        expect(vertexColor(2)).toEqual([0, 0, 1, 1]);
        expect(vertexColor(5)[0]).toBeCloseTo(0.78, 5);
        expect(vertexColor(5)[2]).toBeCloseTo(0.22, 5);
    });

    it('renders Circle conic gradients around the fixed center', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'circle',
                    key: 'gradient',
                    props: {
                        x: 50,
                        y: 50,
                        radius: 20,
                        color: {
                            type: 'conic',
                            stops: [
                                { offset: 0, color: '#ff0000' },
                                { offset: 1, color: '#0000ff' },
                            ],
                        },
                    },
                },
            ],
            100,
            100,
        );
        const vertexColor = (vertex: number) =>
            Array.from(
                frame.vertices.slice(
                    vertex * FLOATS_PER_VERTEX + 2,
                    vertex * FLOATS_PER_VERTEX + 6,
                ),
            );

        expect(vertexColor(1)).toEqual([1, 0, 0, 1]);
        expect(vertexColor(64 * 3)).toEqual([
            expect.closeTo(0.75, 2),
            0,
            expect.closeTo(0.25, 2),
            1,
        ]);
        expect(frame.vertices.length).toBeGreaterThan(6 * FLOATS_PER_VERTEX);
    });

    it('renders Circle radial gradients from the center to the edge', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'circle',
                    key: 'radial',
                    props: {
                        x: 50,
                        y: 50,
                        radius: 20,
                        color: {
                            type: 'radial',
                            stops: [
                                { offset: 0, color: '#ff0000' },
                                { offset: 1, color: '#0000ff' },
                            ],
                        },
                    },
                },
            ],
            100,
            100,
        );
        const vertexColor = (vertex: number) =>
            Array.from(
                frame.vertices.slice(
                    vertex * FLOATS_PER_VERTEX + 2,
                    vertex * FLOATS_PER_VERTEX + 6,
                ),
            );

        expect(vertexColor(0)).toEqual([1, 0, 0, 1]);
        expect(vertexColor(1)).toEqual([0, 0, 1, 1]);
        expect(frame.vertices.length).toBeGreaterThan(6 * FLOATS_PER_VERTEX);
    });

    it('keeps ScrollView children in a clipped, independently positioned viewport', () => {
        const nodes = compileChildren(
            React.createElement(
                ScrollView,
                { x: 10, y: 20, width: 120, height: 60 },
                React.createElement(Button, { x: 5, y: 100, width: 80, text: 'Inside' }),
            ),
        );
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({
            type: 'scrollView',
            props: { x: 10, y: 20, width: 120, height: 60 },
        });
        const children = compileChildren(nodes[0].scrollChildren);
        expect(nativeContentHeight(children)).toBe(140);
        expect(createNativeCanvasFrame(nodes, 300, 300).buttons).toEqual([]);
        expect(createNativeCanvasFrame(children, 120, 140).buttons[0]).toMatchObject({
            x: 5,
            y: 100,
            label: 'Inside',
        });
    });

    it('measures visible content and nested scroll view viewport bounds', () => {
        const nodes = compileChildren([
            React.createElement(Rect, { key: 'visible', y: 30, width: 20, height: 15 }),
            React.createElement(Rect, {
                key: 'hidden',
                y: 500,
                width: 20,
                height: 15,
                visible: false,
            }),
            React.createElement(
                ScrollView,
                { key: 'nested', y: 60, width: 100, height: 40 },
                React.createElement(Rect, { y: 300, width: 20, height: 20 }),
            ),
        ]);
        expect(nativeContentHeight(nodes)).toBe(100);
    });

    it('measures a rotated nested ScrollView for automatic content height', () => {
        const nodes = compileChildren(
            React.createElement(
                ScrollView,
                { y: 20, width: 100, height: 50, rotation: Math.PI / 2 },
                React.createElement(Text, { text: 'Inside' }),
            ),
        );
        expect(nativeContentHeight(nodes)).toBeCloseTo(120);
    });

    it('rejects invalid ScrollView dimensions and callbacks', () => {
        expect(() =>
            compileChildren(React.createElement(ScrollView, { width: 0, height: 60 })),
        ).toThrow(/positive finite/);
        expect(() =>
            compileChildren(
                React.createElement(ScrollView, { width: 100, height: 60, contentHeight: -1 }),
            ),
        ).toThrow(/contentHeight/);
        expect(() =>
            compileChildren(
                React.createElement(ScrollView, { width: 100, height: 60, scrollTop: -1 }),
            ),
        ).toThrow(/scrollTop/);
        expect(
            compileChildren(
                React.createElement(ScrollView, { width: 100, height: 60, scrollTop: 40 }),
            )[0].props.scrollTop,
        ).toBe(40);
        expect(() =>
            compileChildren(
                React.createElement(Grid, {
                    columns: 1,
                    width: 100,
                    height: 60,
                    scrollTop: Infinity,
                }),
            ),
        ).toThrow(/scrollTop/);
        expect(() =>
            compileChildren(
                React.createElement(ScrollView, { width: 100, height: 60, scrollDuration: -1 }),
            ),
        ).toThrow(/scrollDuration/);
        expect(
            compileChildren(
                React.createElement(Grid, {
                    columns: 1,
                    width: 100,
                    height: 60,
                    scrollTop: 40,
                    scrollDuration: 300,
                }),
            )[0].props.scrollDuration,
        ).toBe(300);
        for (const root of [
            { type: 'menu' as const, key: 'menu', props: { items: [], scrollDuration: NaN } },
            {
                type: 'table' as const,
                key: 'table',
                props: { width: 100, height: 80, columns: [], rows: [], scrollDuration: -1 },
            },
        ]) {
            expect(() => expandNativeComposites([root], new Map(), vi.fn())).toThrow(
                /scrollDuration/,
            );
        }
    });

    it('scrolls native Menu rows and preserves selection and expansion callbacks', () => {
        const selected = vi.fn();
        const update = vi.fn();
        const items = Array.from({ length: 10 }, (_, index) => ({
            key: String(index),
            label: `Item ${index}`,
        }));
        const { nodes } = expandNativeComposites(
            [
                {
                    type: 'menu',
                    key: 'menu',
                    props: {
                        width: 160,
                        height: 72,
                        items,
                        scrollTop: 72,
                        scrollDuration: 300,
                        showScrollbar: false,
                        onSelect: selected,
                    },
                },
            ],
            new Map(),
            update,
        );
        const viewport = nodes.find((node) => node.type === 'scrollView');
        expect(viewport?.props).toMatchObject({
            width: 160,
            height: 72,
            contentHeight: 360,
            scrollTop: 72,
            scrollDuration: 300,
            showScrollbar: false,
        });
        if (!viewport?.scrollChildrenAt) throw new Error('Missing Menu viewport.');
        const visible = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(72)),
            new Map(),
            vi.fn(),
        ).nodes;
        const frame = createNativeCanvasFrame(visible, 160, 72);
        expect(frame.buttons.map((button) => button.label)).toEqual(['Item 2', 'Item 3']);
        hitTestNativeButton(frame.buttons, 20, 10)?.onClick?.();
        expect(selected).toHaveBeenCalledWith('2', items[2]);
        expect(update).toHaveBeenCalledWith('menu', { selected: '2' });
        const partial = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(90)),
            new Map(),
            vi.fn(),
        ).nodes;
        const partialFrame = createNativeCanvasFrame(partial, 160, 72);
        expect(partialFrame.buttons.map((button) => button.label)).toEqual([
            'Item 2',
            'Item 3',
            'Item 4',
        ]);
        expect(hitTestNativeButton(partialFrame.buttons, 20, 5)?.label).toBe('Item 2');
        expect(hitTestNativeButton(partialFrame.buttons, 20, 70)?.label).toBe('Item 4');
        const last = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(288)),
            new Map(),
            vi.fn(),
        ).nodes;
        expect(
            createNativeCanvasFrame(last, 160, 72).buttons.map((button) => button.label),
        ).toEqual(['Item 8', 'Item 9']);
    });

    it('updates the native Menu scroll range when an item expands', () => {
        const change = vi.fn();
        const states = new Map<string, CompositeState>();
        const update = (key: string, patch: CompositeState) =>
            states.set(key, { ...states.get(key), ...patch });
        const root: NativeCanvasNode = {
            type: 'menu',
            key: 'menu',
            props: {
                width: 160,
                height: 72,
                items: [
                    {
                        key: 'parent',
                        label: 'Parent',
                        children: [{ key: 'child', label: 'Child' }],
                    },
                    { key: 'other', label: 'Other' },
                    { key: 'last', label: 'Last' },
                ],
                onExpandedChange: change,
            },
        };
        const viewport = expandNativeComposites([root], states, update).nodes.find(
            (node) => node.type === 'scrollView',
        );
        if (!viewport?.scrollChildrenAt) throw new Error('Missing Menu viewport.');
        expect(viewport.props.contentHeight).toBe(108);
        const visible = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(0)),
            new Map(),
            vi.fn(),
        ).nodes;
        hitTestNativeButton(createNativeCanvasFrame(visible, 160, 72).buttons, 20, 10)?.onClick?.();
        expect(change).toHaveBeenCalledWith(['parent']);
        expect(
            expandNativeComposites([root], states, update).nodes.find(
                (node) => node.type === 'scrollView',
            )?.props.contentHeight,
        ).toBe(144);
    });

    it('keeps native Table headers fixed and virtualizes a scrollable body', () => {
        const update = vi.fn();
        const changed = vi.fn();
        const { nodes } = expandNativeComposites(
            [
                {
                    type: 'table',
                    key: 'table',
                    props: {
                        width: 200,
                        height: 120,
                        selectable: true,
                        columns: [{ key: 'name', title: 'Name', width: 120 }],
                        rows: Array.from({ length: 100 }, (_, index) => ({
                            key: String(index),
                            name: `Row ${index}`,
                        })),
                        scrollTop: 120,
                        scrollDuration: 300,
                        onSelectionChange: changed,
                    },
                },
            ],
            new Map(),
            update,
        );
        expect(nodes.find((node) => node.key.endsWith(':table:header:background'))?.props.y).toBe(
            0,
        );
        const viewport = nodes.find((node) => node.type === 'scrollView');
        expect(viewport?.props).toMatchObject({
            y: 40,
            height: 80,
            contentHeight: 4000,
            scrollTop: 120,
            scrollDuration: 300,
        });
        if (!viewport?.scrollChildrenAt) throw new Error('Missing Table viewport.');
        const visible = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(120)),
            new Map(),
            vi.fn(),
        ).nodes;
        const frame = createNativeCanvasFrame(visible, 200, 80);
        expect(frame.textLayers.some((layer) => layer.text === 'Row 3')).toBe(true);
        expect(frame.textLayers.some((layer) => layer.text === 'Row 0')).toBe(false);
        expect(visible.length).toBeLessThan(30);
        const row = frame.choices.find((choice) => choice.label.includes('Select row 3'));
        if (row?.kind !== 'checkbox') throw new Error('Missing row checkbox.');
        row.onChange?.(['3']);
        expect(changed).toHaveBeenCalledWith(['3']);
        expect(update).toHaveBeenCalledWith('table', { keys: ['3'] });
        const last = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(3920)),
            new Map(),
            vi.fn(),
        ).nodes;
        expect(
            createNativeCanvasFrame(last, 200, 80).textLayers.some(
                (layer) => layer.text === 'Row 99',
            ),
        ).toBe(true);
        const selectAll = createNativeCanvasFrame(nodes, 200, 120).choices.find(
            (choice) => choice.option.value === '__select_all__',
        );
        if (selectAll?.kind !== 'checkbox') throw new Error('Missing header select-all checkbox.');
        selectAll.onChange?.(['__select_all__']);
        expect(changed).toHaveBeenLastCalledWith(
            Array.from({ length: 100 }, (_, index) => String(index)),
        );
    });

    it('compiles a tooltip around its original trigger and calculates its bounds', () => {
        const nodes = compileChildren(
            React.createElement(
                Tooltip,
                { x: 10, y: 20, text: 'Helpful text' },
                React.createElement(Button, { x: 5, y: 7, width: 80, height: 30, text: 'Help' }),
            ),
        );
        const tooltips = nativeTooltips(nodes);
        expect(tooltips).toHaveLength(1);
        expect(tooltips[0]).toMatchObject({
            text: 'Helpful text',
            trigger: 'hover',
            bounds: { left: 15, top: 27, right: 95, bottom: 57 },
        });
        const frame = createNativeCanvasFrame(nodes, 200, 100);
        expect(frame.buttons.map((button) => button.label)).toEqual(['Help']);
        expect(nodes.find((node) => node.type === 'button')?.tooltipKeys).toContain(
            tooltips[0].key,
        );
    });

    it('preserves click trigger mode for native tooltips', () => {
        const nodes = compileChildren(
            React.createElement(
                Tooltip,
                { text: 'Helpful text', trigger: 'click' },
                React.createElement(Button, { width: 80, height: 30, text: 'Help' }),
            ),
        );
        expect(nativeTooltips(nodes)[0].trigger).toBe('click');
    });

    it('ignores hidden children when calculating tooltip bounds', () => {
        const nodes = compileChildren(
            React.createElement(
                Tooltip,
                { text: 'Items' },
                React.createElement(
                    Group,
                    null,
                    React.createElement(Button, {
                        x: 10,
                        y: 10,
                        width: 40,
                        height: 20,
                        text: 'One',
                    }),
                    React.createElement(Button, {
                        x: 100,
                        y: 100,
                        width: 40,
                        height: 20,
                        text: 'Hidden',
                        visible: false,
                    }),
                ),
            ),
        );
        const expanded = expandNativeComposites(nodes, new Map(), vi.fn()).nodes;
        const [tooltip] = nativeTooltips(expanded);
        expect(tooltip.bounds).toEqual({ left: 10, top: 10, right: 50, bottom: 30 });
        expect(expanded.find((node) => node.type === 'button')?.tooltipKeys).toContain(tooltip.key);
    });

    it('preserves tooltip ownership on controls generated by composites', () => {
        const nodes = compileChildren(
            React.createElement(
                Tooltip,
                { text: 'Tabs' },
                React.createElement(
                    Tabs,
                    { width: 200, height: 100 },
                    React.createElement(TabItem, { id: 'a', title: 'First' }),
                    React.createElement(TabItem, { id: 'b', title: 'Second' }),
                ),
            ),
        );
        const expanded = expandNativeComposites(nodes, new Map(), vi.fn()).nodes;
        const [tooltip] = nativeTooltips(expanded);
        const buttons = expanded.filter((node) => node.type === 'button');
        expect(buttons).toHaveLength(2);
        expect(buttons.every((button) => button.tooltipKeys?.includes(tooltip.key))).toBe(true);
        expect(tooltip.bounds).toBeDefined();
    });

    it('rejects invalid tooltip children and properties', () => {
        expect(() => compileChildren(React.createElement(Tooltip, { text: 'Help' }))).toThrow(
            /exactly one trigger/,
        );
        expect(() =>
            compileChildren(
                React.createElement(
                    Tooltip,
                    { text: 'Help' },
                    React.createElement(Button, { text: 'One' }),
                    React.createElement(Button, { text: 'Two' }),
                ),
            ),
        ).toThrow(/exactly one trigger/);
        expect(() =>
            nativeTooltips([
                { type: 'tooltip', key: 'bad', props: { text: 'Help', placement: 'up' } },
            ]),
        ).toThrow(/placement/);
        expect(() =>
            nativeTooltips([
                { type: 'tooltip', key: 'bad', props: { text: 'Help', trigger: 'focus' } },
            ]),
        ).toThrow(/trigger/);
    });

    it('flips and constrains tooltip positions at canvas edges', () => {
        expect(
            popupPosition({ left: 5, top: 2, right: 25, bottom: 12 }, 30, 20, 100, 100, 'top'),
        ).toEqual({ x: 0, y: 18 });
        expect(
            popupPosition({ left: 90, top: 40, right: 98, bottom: 60 }, 30, 20, 100, 100, 'right'),
        ).toEqual({ x: 54, y: 40 });
        expect(
            popupPosition({ left: 2, top: 2, right: 8, bottom: 8 }, 200, 200, 50, 50, 'left'),
        ).toEqual({ x: 0, y: 0 });
    });

    it('draws centered rounded rectangle and circle strokes without treating them as glass', () => {
        const nodes = compileChildren([
            React.createElement(Rect, {
                key: 'rectangle',
                x: 10,
                y: 20,
                width: 40,
                height: 20,
                radius: 5,
                color: 'transparent',
                stroke: '#ff0000',
                strokeWidth: 4,
            }),
            React.createElement(Circle, {
                key: 'circle',
                x: 70,
                y: 50,
                radius: 10,
                stroke: '#0000ff',
                strokeWidth: 2,
            }),
        ]);
        const frame = createNativeCanvasFrame(nodes, 100, 100);
        expect(frame.vertexCount).toBe(24);
        const rectStroke = frame.vertices.slice(72, 84);
        expect(rectStroke[0]).toBeCloseTo(-0.84);
        expect(rectStroke[1]).toBeCloseTo(0.64);
        expect(Array.from(rectStroke.slice(2, 6))).toEqual([1, 0, 0, 1]);
        expect(Array.from(rectStroke.slice(8, 12))).toEqual([44, 24, 7, -4]);
        const circleStroke = frame.vertices.slice(216, 228);
        expect(Array.from(circleStroke.slice(8, 12))).toEqual([22, 22, 11, -2]);
        expect(
            glassRegions(frame.vertices, 100, 100, { x: 0, y: 0, width: 100, height: 100 }),
        ).toEqual([]);
    });

    it('draws a single fill when no stroke is specified', () => {
        const frame = createNativeCanvasFrame(
            compileChildren(React.createElement(Rect, { width: 40, height: 20, color: '#ffffff' })),
            100,
            100,
        );
        expect(frame.vertexCount).toBe(6);
        expect(frame.vertices[11]).toBe(0);
    });

    it('rejects invalid stroke widths', () => {
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'rect', key: 'invalid', props: { stroke: '#000000', strokeWidth: 0 } }],
                100,
                100,
            ),
        ).toThrow(/positive finite/);
    });

    it('grows and shrinks Flex controls while keeping input and hit bounds in sync', () => {
        const tree = (width: number) =>
            React.createElement(
                Flex,
                { x: 10, y: 20, width, gap: 10, align: 'center', height: 50 },
                React.createElement(Input, {
                    key: 'input',
                    width: 100,
                    flexGrow: 1,
                    flexShrink: 1,
                    placeholder: 'Search',
                }),
                React.createElement(Button, { key: 'button', width: 80, height: 30, text: 'Go' }),
            );
        const grown = createNativeCanvasFrame(compileChildren(tree(300)), 400, 200);
        expect(grown.inputs[0]).toMatchObject({ x: 10, width: 210 });
        expect(grown.buttons[0]).toMatchObject({ x: 230, y: 30, width: 80 });
        const shrunk = createNativeCanvasFrame(compileChildren(tree(150)), 400, 200);
        expect(shrunk.inputs[0]).toMatchObject({ x: 10, width: 60 });
        expect(shrunk.buttons[0]).toMatchObject({ x: 80, width: 80 });
    });

    it('resizes number inputs and slider hit regions in Flex', () => {
        const tree = (width: number) =>
            React.createElement(
                Flex,
                { width, gap: 10 },
                React.createElement(InputNumber, { width: 100, flexGrow: 1, flexShrink: 1 }),
                React.createElement(Slider, { width: 100, flexGrow: 1, flexShrink: 1 }),
            );
        const grown = createNativeCanvasFrame(compileChildren(tree(300)), 400, 200);
        expect(grown.inputs[0].width).toBe(145);
        expect(grown.sliders[0]).toMatchObject({ x: 155, width: 145 });
        const shrunk = createNativeCanvasFrame(compileChildren(tree(100)), 400, 200);
        expect(shrunk.inputs[0].width).toBe(45);
        expect(shrunk.sliders[0]).toMatchObject({ x: 55, width: 45 });
        const vertical = createNativeCanvasFrame(
            compileChildren(
                React.createElement(
                    Flex,
                    { direction: 'vertical', height: 100, gap: 10 },
                    React.createElement(GlassSlider, { width: 80, height: 20, flexGrow: 1 }),
                    React.createElement(Rect, { width: 20, height: 30 }),
                ),
            ),
            200,
            200,
        );
        expect(vertical.sliders[0]).toMatchObject({ y: 0, height: 60 });
    });

    it('accounts for rectangle strokes when resizing Flex children', () => {
        const nodes = compileChildren(
            React.createElement(
                Flex,
                { width: 100, gap: 5 },
                React.createElement(Rect, {
                    width: 20,
                    height: 10,
                    stroke: '#000',
                    strokeWidth: 4,
                    flexGrow: 1,
                }),
                React.createElement(Rect, { width: 50, height: 10 }),
            ),
        );
        expect(nodes[0].props).toMatchObject({ x: 2, width: 41 });
        expect(nodes[1].props.x).toBe(50);
    });

    it('wraps Flex children before distributing remaining space', () => {
        const nodes = compileChildren(
            React.createElement(
                Flex,
                { x: 5, y: 8, width: 150, gap: 10, wrap: true },
                React.createElement(Rect, { width: 80, height: 20 }),
                React.createElement(Rect, { width: 80, height: 30, flexGrow: 1 }),
                React.createElement(Rect, { width: 40, height: 10 }),
            ),
        );
        expect(nodes.map((node) => [node.props.x, node.props.y, node.props.width])).toEqual([
            [5, 8, 80],
            [5, 38, 100],
            [115, 38, 40],
        ]);
    });

    it('lays out vertical Flex children with offsets and resized heights', () => {
        const nodes = compileChildren(
            React.createElement(
                Flex,
                {
                    x: 10,
                    y: 20,
                    direction: 'vertical',
                    height: 100,
                    width: 80,
                    gap: 5,
                    align: 'end',
                },
                React.createElement(Rect, { width: 20, height: 20, flexGrow: 1, x: 2, y: 3 }),
                React.createElement(Button, { width: 40, height: 25, text: 'Go' }),
            ),
        );
        expect(nodes[0].props).toMatchObject({ x: 72, y: 23, height: 70 });
        expect(nodes[1].props).toMatchObject({ x: 50, y: 95, height: 25 });
        expect(createNativeCanvasFrame(nodes, 200, 200).buttons[0]).toMatchObject({ x: 50, y: 95 });
    });

    it('reserves the size of nested and empty Flex containers but skips hidden children', () => {
        const nodes = compileChildren(
            React.createElement(
                Flex,
                { width: 300, gap: 5 },
                React.createElement(
                    Flex,
                    { width: 100 },
                    React.createElement(Rect, { width: 20, height: 20 }),
                ),
                React.createElement(Rect, { width: 30, height: 20, visible: false }),
                React.createElement(Flex, { width: 40 }),
                React.createElement(Button, { width: 30, text: 'Go' }),
            ),
        );
        expect(nodes.find((node) => node.type === 'button')?.props.x).toBe(150);
    });

    it('retains keyed Flex child identities and rejects unsupported resizing', () => {
        const tree = (keys: string[]) =>
            React.createElement(
                Flex,
                { width: 200 },
                keys.map((key) => React.createElement(Input, { key, placeholder: key })),
            );
        const before = compileChildren(tree(['a', 'b']));
        const after = compileChildren(tree(['b', 'a']));
        expect(before.find((node) => node.props.placeholder === 'a')?.key).toBe(
            after.find((node) => node.props.placeholder === 'a')?.key,
        );
        expect(() =>
            compileChildren(
                React.createElement(
                    Flex,
                    { width: 200 },
                    React.createElement(Text, { text: 'Fixed', flexGrow: 1 }),
                ),
            ),
        ).toThrow(/cannot resize text/);
        expect(() => compileChildren(React.createElement(Flex, { width: 0 }))).toThrow(/width/);
    });

    it('automatically stacks visible children and preserves explicit offsets', () => {
        const nodes = compileChildren(
            React.createElement(
                Stack,
                { x: 10, y: 20, direction: 'horizontal', gap: 5, height: 50, align: 'center' },
                React.createElement(Rect, { width: 30, height: 20 }),
                React.createElement(Rect, { width: 40, height: 10, visible: false }),
                React.createElement(Button, { x: 3, y: 2, width: 40, height: 30, text: 'Next' }),
            ),
        );
        expect(nodes[0].props).toMatchObject({ x: 10, y: 35 });
        expect(nodes[2].props).toMatchObject({ x: 48, y: 32 });
        expect(createNativeCanvasFrame(nodes, 200, 100).buttons[0]).toMatchObject({ x: 48, y: 32 });
    });

    it('measures grouped and nested stacks without losing keyed state', () => {
        const tree = (keys: string[]) =>
            React.createElement(
                Stack,
                { x: 5, y: 10, gap: 10 },
                keys.map((key) =>
                    React.createElement(
                        Group,
                        { key },
                        React.createElement(
                            Stack,
                            { direction: 'horizontal', gap: 4 },
                            React.createElement(Rect, { width: 20, height: 10 }),
                            React.createElement(Button, { width: 30, height: 20, text: key }),
                        ),
                    ),
                ),
            );
        const first = compileChildren(tree(['a', 'b']));
        const reordered = compileChildren(tree(['b', 'a']));
        expect(first.find((node) => node.props.text === 'a')?.props).toMatchObject({
            x: 29,
            y: 10,
        });
        expect(first.find((node) => node.props.text === 'b')?.props).toMatchObject({
            x: 29,
            y: 40,
        });
        expect(first.find((node) => node.props.text === 'a')?.key).toBe(
            reordered.find((node) => node.props.text === 'a')?.key,
        );
    });

    it('keeps equal child keys independent across keyed groups and stable on reorder', () => {
        const tree = (groups: string[]) =>
            groups.map((group) =>
                React.createElement(
                    Group,
                    { key: group },
                    React.createElement(Switch, { key: 'same', defaultChecked: false }),
                ),
            );
        const first = compileChildren(tree(['a', 'b']));
        const reordered = compileChildren(tree(['b', 'a']));
        expect(first[0].key).not.toBe(first[1].key);
        expect(reordered.map((node) => node.key)).toEqual([first[1].key, first[0].key]);
        const frame = createNativeCanvasFrame(first, 200, 200, null, { [first[0].key]: true });
        expect(frame.switches.map((toggle) => toggle.checked)).toEqual([true, false]);
    });

    it('keeps transformed group children local and measures nested transforms', () => {
        const onClick = vi.fn();
        const [node] = compileChildren(
            React.createElement(
                Group,
                { x: 100, y: 50, rotation: Math.PI / 2 },
                React.createElement(Rect, { x: 10, y: 20, width: 30, height: 10 }),
                React.createElement(
                    Group,
                    { x: 30, y: 40, scaleX: 2, scaleY: -1 },
                    React.createElement(Button, { x: 5, y: 7, width: 10, height: 4, onClick }),
                ),
            ),
        );
        expect(node).toMatchObject({
            transformedGroup: true,
            props: { x: 100, y: 50, rotation: Math.PI / 2 },
        });
        expect(node.children?.[0].props).toMatchObject({ x: 10, y: 20 });
        expect(nativeContentHeight([node])).toBeCloseTo(110);
        const inner = compileChildren(node.scrollChildren)[1];
        expect(inner).toMatchObject({ transformedGroup: true, props: { x: 30, y: 40 } });
        const button = createNativeCanvasFrame(compileChildren(inner.scrollChildren), 100, 100)
            .buttons[0];
        button.onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('applies common transforms to controls without changing their local behavior', () => {
        const onClick = vi.fn();
        const [node] = compileChildren(
            React.createElement(Button, {
                x: 25,
                y: 30,
                width: 80,
                height: 20,
                text: 'Rotate',
                rotation: Math.PI / 2,
                scaleX: 2,
                onClick,
            }),
        );
        expect(node).toMatchObject({
            transformedGroup: true,
            props: { x: 25, y: 30, rotation: Math.PI / 2, scaleX: 2 },
        });
        expect(nativeContentHeight([node])).toBeCloseTo(190);
        const local = compileChildren(node.scrollChildren);
        expect(local[0].props).toMatchObject({ x: 0, y: 0, text: 'Rotate' });
        const frame = createNativeCanvasFrame(local, 200, 200);
        frame.buttons[0].onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('allows flex resizing with an explicitly neutral transform', () => {
        const [node] = compileChildren(
            React.createElement(
                Flex,
                { width: 200 },
                React.createElement(Button, { width: 80, flexGrow: 1, rotation: 0, text: 'Grow' }),
            ),
        );
        expect(node.props.width).toBe(200);
        expect(node.transformedGroup).toBeUndefined();
    });

    it('rotates glass geometry and maps pointer input into local coordinates', () => {
        const transform = { x: 100, y: 100, rotation: Math.PI / 2, scaleX: 2, scaleY: 1 };
        const render = (child: React.ReactNode) =>
            createNativeCanvasFrame(
                expandNativeComposites(compileChildren(child), new Map(), vi.fn()).nodes,
                500,
                500,
            );
        const button = render(
            React.createElement(GlassButton, { ...transform, width: 80, height: 40 }),
        );
        expect(button.vertices[0]).toBeCloseTo((112 / 500) * 2 - 1);
        expect(button.vertices[1]).toBeCloseTo(1 - (76 / 500) * 2);
        expect(button.vertices[11]).toBe(2);
        expect(hitTestNativeButton(button.buttons, 80, 180)).toBe(button.buttons[0]);
        expect(hitTestNativeButton(button.buttons, 180, 120)).toBeNull();

        const toggle = render(React.createElement(GlassSwitch, transform));
        expect(hitTestNativeSwitch(toggle.switches, 90, 120)).toBe(toggle.switches[0]);
        expect(toggle.lenses?.[0].stepY).not.toBe(0);

        const slider = render(React.createElement(GlassSlider, { ...transform, width: 100 }));
        expect(hitTestNativeSlider(slider.sliders, 90, 200)).toBe(slider.sliders[0]);
        expect(nativeSliderValueAt(slider.sliders[0], 90, 200)).toBe(50);
        const input = render(React.createElement(GlassInput, { ...transform, width: 100 }));
        expect(isInsideNativeInput(input.inputs, 90, 200)).toBe(true);

        for (const component of [GlassRadio, GlassCheckbox]) {
            const choice = render(React.createElement(component, { ...transform, options: ['A'] }));
            expect(hitTestNativeChoice(choice.choices, 90, 120)).toBe(choice.choices[0]);
        }
        const tabs = render(
            React.createElement(GlassTabs, {
                ...transform,
                width: 100,
                options: [
                    { label: 'A', value: 'a' },
                    { label: 'B', value: 'b' },
                ],
            }),
        );
        expect(hitTestNativeButton(tabs.buttons, 90, 250)).toBe(tabs.buttons[1]);
        const collapsed = render(React.createElement(GlassButton, { ...transform, scaleX: 0 }));
        expect(hitTestNativeButton(collapsed.buttons, 90, 100)).toBeNull();
    });

    it('composes glass card and child transforms, and rejects unsupported native overlays', () => {
        const nodes = compileChildren(
            React.createElement(
                GlassCard,
                { x: 100, y: 100, rotation: Math.PI / 2 },
                React.createElement(GlassButton, {
                    x: 20,
                    y: 10,
                    width: 40,
                    height: 20,
                    scaleX: 2,
                    text: 'Child',
                }),
            ),
        );
        const frame = createNativeCanvasFrame(nodes, 500, 500);
        expect(hitTestNativeButton(frame.buttons, 80, 160)).toBe(frame.buttons[0]);
        expect(frame.textLayers[0].transform).toEqual(frame.buttons[0].transform);
        expect(() =>
            compileChildren(
                React.createElement(
                    GlassCard,
                    { rotation: 1 },
                    React.createElement(ScrollView, { width: 100, height: 100 }),
                ),
            ),
        ).toThrow(/scrollView cannot be nested inside a transformed GlassCard/);
    });

    it('keeps glass transforms anchored after flex layout and measures transformed content', () => {
        const nodes = compileChildren(
            React.createElement(
                Flex,
                { x: 40, y: 30, width: 200, gap: 10 },
                React.createElement(Rect, { width: 20, height: 20 }),
                React.createElement(GlassButton, {
                    width: 60,
                    height: 20,
                    rotation: Math.PI / 2,
                    text: 'Positioned',
                }),
            ),
        );
        const button = nodes.find((node) => node.type === 'glassButton')!;
        const x = Number(button.props.x);
        const y = Number(button.props.y);
        const frame = createNativeCanvasFrame(nodes, 500, 500);
        expect(hitTestNativeButton(frame.buttons, x - 10, y + 30)).toBe(frame.buttons[0]);
        expect(nativeContentHeight([button])).toBeCloseTo(y + 60);
    });

    it('preserves glass drawing and overlay data for neutral transforms', () => {
        const cases = (neutral: boolean) => [
            React.createElement(GlassButton, {
                key: 'button',
                text: 'Glass',
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassCard, {
                key: 'card',
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassInput, {
                key: 'input',
                placeholder: 'Glass',
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassSwitch, {
                key: 'switch',
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassSlider, {
                key: 'slider',
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassRadio, {
                key: 'radio',
                options: ['A'],
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassCheckbox, {
                key: 'checkbox',
                options: ['B'],
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
            React.createElement(GlassTabs, {
                key: 'tabs',
                width: 200,
                options: [{ label: 'A', value: 'a' }],
                ...(neutral && { rotation: 0, scaleX: 1, scaleY: 1 }),
            }),
        ];
        const frame = (neutral: boolean) =>
            createNativeCanvasFrame(
                expandNativeComposites(compileChildren(cases(neutral)), new Map(), vi.fn()).nodes,
                500,
                500,
            );
        const baseline = frame(false);
        const neutral = frame(true);
        expect(neutral.vertices).toEqual(baseline.vertices);
        expect(neutral.textLayers).toEqual(baseline.textLayers);
        expect(neutral.inputs).toEqual(baseline.inputs);
        expect(neutral.buttons.map(({ x, y, width, height }) => ({ x, y, width, height }))).toEqual(
            baseline.buttons.map(({ x, y, width, height }) => ({ x, y, width, height })),
        );
    });

    it('keeps GridItem cell dimensions when its contents are transformed', () => {
        const [node] = compileChildren(
            React.createElement(
                Grid,
                { columns: 1, width: 80, cellHeight: 40 },
                React.createElement(
                    GridItem,
                    { rotation: 0.1, backgroundColor: '#dddddd' },
                    React.createElement(Text, { text: 'Cell' }),
                ),
            ),
        );
        expect(node.transformedGroup).toBe(true);
        const children = compileChildren(node.scrollChildren);
        expect(children[0].props).toMatchObject({ width: 80, height: 40 });
        expect(children[1].props).toMatchObject({
            _availableWidth: 80,
            _availableHeight: 40,
        });
    });

    it('applies item offsets and transforms to active tab contents', () => {
        const nodes = compileChildren(
            React.createElement(
                Tabs,
                { x: 20, y: 10, width: 200, height: 100 },
                React.createElement(
                    TabItem,
                    { id: 'one', title: 'One', x: 5, y: 6, rotation: Math.PI / 2 },
                    React.createElement(Button, { x: 10, y: 15, text: 'Inside' }),
                ),
            ),
        );
        const expanded = expandNativeComposites(nodes, new Map(), vi.fn()).nodes;
        const layer = expanded.find((node) => node.transformedGroup);
        expect(layer?.props).toMatchObject({ x: 25, y: 56, rotation: Math.PI / 2 });
        expect(layer?.children?.[0].props).toMatchObject({ x: 10, y: 15 });
        expect(compileChildren(layer?.scrollChildren)[0].props.text).toBe('Inside');
    });

    it('applies item transforms to expanded collapse and active carousel contents', () => {
        const content = React.createElement(Button, { x: 10, y: 15, text: 'Inside' });
        const cases = [
            React.createElement(
                Collapse,
                { x: 20, y: 10, width: 200, defaultActiveKeys: ['one'] },
                React.createElement(
                    CollapseItem,
                    { id: 'one', title: 'One', x: 5, y: 6, scaleX: 2 },
                    content,
                ),
            ),
            React.createElement(
                Carousel,
                { x: 20, y: 10, width: 200, height: 100 },
                React.createElement(CarouselItem, { x: 5, y: 6, scaleX: 2 }, content),
            ),
        ];
        const expectedY = [56, 16];
        cases.forEach((element, index) => {
            const nodes = expandNativeComposites(
                compileChildren(element),
                new Map(),
                vi.fn(),
            ).nodes;
            const layer = nodes.find((node) => node.transformedGroup);
            expect(layer?.props).toMatchObject({ x: 25, y: expectedY[index], scaleX: 2 });
            expect(layer?.children?.[0].props).toMatchObject({ x: 10, y: 15 });
        });
    });

    it('reserves transformed Group bounds in Stack and keeps identity for neutral transforms', () => {
        const tree = (rotation: number) =>
            React.createElement(
                Stack,
                { x: 5, y: 10, gap: 5 },
                React.createElement(
                    Group,
                    { key: 'group', rotation },
                    React.createElement(Rect, { x: 10, y: 20, width: 30, height: 10 }),
                ),
                React.createElement(Button, { width: 30, height: 10, text: 'Next' }),
            );
        const [group, button] = compileChildren(tree(Math.PI / 2));
        expect(group).toMatchObject({ transformedGroup: true, props: { x: 35 } });
        expect(group.props.y).toBeCloseTo(0);
        expect(group.children?.[0].props).toMatchObject({ x: 10, y: 20 });
        expect(button.props.y).toBeCloseTo(45);
        expect(compileChildren(tree(0))[0].key).toBe(group.key);
    });

    it('reports unsupported transformed Group popup triggers', () => {
        const trigger = React.createElement(
            Group,
            { rotation: 0 },
            React.createElement(Button, { text: 'Trigger' }),
        );
        expect(() =>
            compileChildren(React.createElement(Tooltip, { text: 'Tip' }, trigger)),
        ).toThrow(/Tooltip cannot use a transformed component/);
        expect(() =>
            compileChildren(
                React.createElement(
                    Popover,
                    null,
                    trigger,
                    React.createElement(PopoverContent, { width: 100, height: 50 }),
                ),
            ),
        ).toThrow(/Popover cannot use a transformed component/);
    });

    it('rejects dialogs inside transformed layers rather than losing modality', () => {
        expect(() =>
            compileChildren(
                React.createElement(
                    Group,
                    { rotation: 0.1 },
                    React.createElement(Dialog, { open: true }),
                ),
            ),
        ).toThrow(/Dialog cannot be nested inside a transformed canvas layer/);
    });

    it('validates Stack layout properties using the shared rules', () => {
        expect(() => compileChildren(React.createElement(Stack, { gap: -1 }))).toThrow(/Stack gap/);
        expect(() =>
            compileChildren(React.createElement(Stack, { direction: 'diagonal' } as never)),
        ).toThrow(/Stack direction/);
    });

    it('uses the default grid cell height for native children', () => {
        const nodes = compileChildren(
            React.createElement(
                Grid,
                { columns: 1, width: 100 },
                React.createElement(Text, { key: 'first', text: 'First' }),
                React.createElement(Text, { key: 'second', text: 'Second' }),
            ),
        );
        expect(nodes).toMatchObject([
            { type: 'text', props: { y: 0, _availableHeight: 50 } },
            { type: 'text', props: { y: 50, _availableHeight: 50 } },
        ]);
    });

    it('lays out grid spans, backgrounds and child offsets using shared grid metrics', () => {
        const nodes = compileChildren(
            React.createElement(
                Grid,
                { x: 10, y: 20, columns: 3, width: 320, cellHeight: 30, gap: 10 },
                React.createElement(
                    GridItem,
                    { key: 'wide', columnSpan: 2, rowSpan: 2, backgroundColor: '#dddddd' },
                    React.createElement(Text, { x: 5, y: 3, text: 'Wide' }),
                ),
                React.createElement(Button, { key: 'top', x: 2, text: 'Top' }),
                React.createElement(Button, { key: 'bottom', text: 'Bottom' }),
                React.createElement(Text, { key: 'next', text: 'Next' }),
            ),
        );
        expect(nodes).toMatchObject([
            { type: 'rect', props: { x: 10, y: 20, width: 210, height: 70, color: '#dddddd' } },
            { type: 'text', props: { x: 15, y: 23, _availableWidth: 210, _availableHeight: 70 } },
            { type: 'button', props: { x: 232, y: 20 } },
            { type: 'button', props: { x: 230, y: 60 } },
            { type: 'text', props: { x: 10, y: 100, _availableWidth: 100, _availableHeight: 30 } },
        ]);
        const frame = createNativeCanvasFrame(nodes, 400, 200);
        expect(frame.textLayers.find((layer) => layer.text === 'Wide')).toMatchObject({
            width: 210,
            height: 70,
        });
        expect(frame.buttons.find((button) => button.label === 'Bottom')).toMatchObject({
            x: 230,
            y: 60,
        });
    });

    it('uses the GridItem height as the default text line budget without overriding maxLines', () => {
        const nodes = compileChildren(
            React.createElement(
                Grid,
                { columns: 1, width: 120, cellHeight: 40 },
                React.createElement(
                    GridItem,
                    null,
                    React.createElement(Text, { text: 'Default', y: 6 }),
                    React.createElement(Text, { text: 'Explicit', y: 24, maxLines: 5 }),
                    React.createElement(Text, { text: 'Unlimited', maxLines: 0 }),
                ),
            ),
        );
        const layers = createNativeCanvasFrame(nodes, 120, 80).textLayers;
        const normal = layers.find((layer) => layer.text === 'Default');
        expect(normal).toMatchObject({ y: 6, numberOfLines: 2 });
        expect(normal?.lineHeight).toBeCloseTo(19.2);
        expect(normal?.textOffsetY).toBeCloseTo(-1.6);
        expect(layers.find((layer) => layer.text === 'Explicit')?.numberOfLines).toBe(5);
        expect(layers.find((layer) => layer.text === 'Unlimited')?.numberOfLines).toBeUndefined();
        const standalone = createNativeCanvasFrame(
            compileChildren(React.createElement(Text, { text: 'Standalone' })),
            120,
            80,
        );
        expect(standalone.textLayers[0].numberOfLines).toBeUndefined();
    });

    it('keeps keyed grid children stable across reorder and propagates visibility', () => {
        const tree = (keys: string[], visible = true) =>
            React.createElement(
                Grid,
                { columns: 2, cellWidth: 80, cellHeight: 30, visible },
                keys.map((key) =>
                    React.createElement(
                        GridItem,
                        { key, backgroundColor: '#ffffff' },
                        React.createElement(Button, { text: key }),
                    ),
                ),
            );
        const first = compileChildren(tree(['a', 'b']));
        const reordered = compileChildren(tree(['b', 'a']));
        expect(first.find((node) => node.props.text === 'a')?.stateKey).toBe(
            reordered.find((node) => node.props.text === 'a')?.stateKey,
        );
        expect(first.find((node) => node.props.text === 'a')?.key).toBe(
            reordered.find((node) => node.props.text === 'a')?.key,
        );
        expect(reordered.find((node) => node.props.text === 'a')?.props.x).toBe(80);
        expect(
            createNativeCanvasFrame(compileChildren(tree(['a'], false)), 200, 100).buttons,
        ).toEqual([]);
    });

    it('lays out fragment children and nested grids relative to their cells', () => {
        const nodes = compileChildren(
            React.createElement(
                Grid,
                { x: 10, y: 20, columns: 2, cellWidth: 100, cellHeight: 40 },
                React.createElement(
                    React.Fragment,
                    null,
                    React.createElement(Text, { text: 'First' }),
                    React.createElement(
                        Grid,
                        { columns: 2, cellWidth: 40, cellHeight: 20 },
                        React.createElement(Text, { text: 'Nested A' }),
                        React.createElement(Text, { text: 'Nested B' }),
                    ),
                ),
            ),
        );
        expect(nodes.map((node) => [node.props.text, node.props.x, node.props.y])).toEqual([
            ['First', 10, 20],
            ['Nested A', 110, 20],
            ['Nested B', 150, 20],
        ]);
    });

    it('scrolls fixed-height grids using the shared grid layout and preserves child coordinates', () => {
        const onScroll = vi.fn();
        const nodes = compileChildren(
            React.createElement(
                Group,
                { x: 10, y: 20 },
                React.createElement(
                    Grid,
                    {
                        x: 5,
                        y: 7,
                        columns: 2,
                        cellWidth: 50,
                        cellHeight: 30,
                        gap: 5,
                        height: 40,
                        onScroll,
                    },
                    React.createElement(
                        GridItem,
                        { key: 'a', rowSpan: 2 },
                        React.createElement(Text, { text: 'A' }),
                    ),
                    React.createElement(Button, { key: 'b', text: 'B' }),
                    React.createElement(Button, { key: 'c', text: 'C' }),
                ),
            ),
        );
        expect(nodes).toMatchObject([
            {
                type: 'scrollView',
                props: { x: 15, y: 27, width: 105, height: 40, contentHeight: 65, onScroll },
            },
        ]);
        const children = compileChildren(nodes[0].scrollChildren);
        expect(children.map((node) => [node.props.text, node.props.x, node.props.y])).toEqual([
            ['A', 0, 0],
            ['B', 55, 0],
            ['C', 55, 35],
        ]);
        expect(createNativeCanvasFrame(nodes, 200, 200).buttons).toEqual([]);
    });

    it('windows virtual grid children while retaining full scroll height and spanning items', () => {
        const nodes = compileChildren(
            React.createElement(
                Grid,
                { columns: 2, width: 100, height: 40, cellHeight: 20, virtual: true },
                React.createElement(
                    GridItem,
                    { key: 'tall', rowSpan: 4, backgroundColor: '#dddddd' },
                    React.createElement(Text, { text: 'Tall' }),
                ),
                Array.from({ length: 100 }, (_, index) =>
                    React.createElement(
                        GridItem,
                        { key: `item-${index}` },
                        React.createElement(Text, { text: `Item ${index}` }),
                    ),
                ),
            ),
        );
        expect(nodes[0].props.contentHeight).toBeGreaterThan(1000);
        const renderAt = nodes[0].scrollChildrenAt;
        expect(renderAt).toBeDefined();
        if (!renderAt) throw new Error('Virtual grid did not create a scroll window.');
        const first = compileChildren(renderAt(0));
        const next = compileChildren(renderAt(60));
        const end = compileChildren(renderAt(Number(nodes[0].props.contentHeight) - 40));
        expect(first.find((node) => node.props.text === 'Tall')).toBeDefined();
        expect(next.find((node) => node.props.text === 'Tall')).toMatchObject({
            props: { y: -60 },
        });
        expect(first.length).toBeLessThan(20);
        expect(end.length).toBeLessThan(20);
        expect(end.some((node) => node.props.text === 'Item 99')).toBe(true);
    });

    it('uses the default cell height for native virtual grid overscan', () => {
        const [grid] = compileChildren(
            React.createElement(
                Grid,
                { columns: 1, width: 100, height: 100, virtual: true },
                Array.from({ length: 20 }, (_, index) =>
                    React.createElement(Text, { key: String(index), text: String(index) }),
                ),
            ),
        );
        expect(grid.props.contentHeight).toBe(1000);
        if (!grid.scrollChildrenAt) throw new Error('Virtual grid did not create a scroll window.');
        expect(compileChildren(grid.scrollChildrenAt(250)).map((node) => node.props.text)).toEqual([
            '3',
            '4',
            '5',
            '6',
            '7',
            '8',
        ]);
    });

    it('reuses virtual grid layout only while its children, props and location are unchanged', () => {
        const children = [
            React.createElement(GridItem, { key: 'a' }, React.createElement(Text, { text: 'A' })),
            React.createElement(GridItem, { key: 'b' }, React.createElement(Text, { text: 'B' })),
        ];
        const grid = (width: number, items = children) =>
            React.createElement(Grid, {
                columns: 2,
                width,
                height: 40,
                cellHeight: 20,
                virtual: true,
                children: items,
            });
        const layout = (tree: React.ReactNode) => {
            const [node] = compileChildren(tree);
            if (!node.scrollChildrenAt) throw new Error('Virtual grid did not create a window.');
            const window = node.scrollChildrenAt(0);
            if (!React.isValidElement<{ _nativeVirtualWindow: { layout: object } }>(window))
                throw new Error('Virtual grid window is not an element.');
            return window.props._nativeVirtualWindow.layout;
        };
        const first = layout(grid(100));
        expect(layout(grid(100))).toBe(first);
        expect(layout(grid(200))).not.toBe(first);
        expect(layout(grid(100, [...children]))).not.toBe(first);
        const nested = React.createElement(Group, { key: 'different' }, grid(100));
        expect(layout(nested)).not.toBe(first);
    });

    it('reuses native virtual grid layout for recreated children without hiding changes', () => {
        const click = () => {};
        const grid = (text: string, onClick: () => void) =>
            React.createElement(
                Grid,
                { columns: 1, width: 100, height: 40, cellHeight: 20, virtual: true },
                [
                    React.createElement(
                        GridItem,
                        { key: 'item' },
                        React.createElement(Text, { text, onClick }),
                    ),
                ],
            );
        const layout = (tree: React.ReactNode) => {
            const [node] = compileChildren(tree);
            if (!node.scrollChildrenAt) throw new Error('Virtual grid did not create a window.');
            const window = node.scrollChildrenAt(0);
            if (!React.isValidElement<{ _nativeVirtualWindow: { layout: object } }>(window))
                throw new Error('Virtual grid window is not an element.');
            return window.props._nativeVirtualWindow.layout;
        };
        const first = grid('first', click);
        const original = layout(first);
        const repeated = reuseNativeVirtualGrids(grid('first', click), first);
        expect(layout(repeated)).toBe(original);
        expect(layout(reuseNativeVirtualGrids(grid('second', click), repeated))).not.toBe(original);
        expect(
            layout(
                reuseNativeVirtualGrids(
                    grid('first', () => {}),
                    repeated,
                ),
            ),
        ).not.toBe(original);
    });

    it('does not reuse native grid children with mutable object props', () => {
        const rules = [{ required: true }];
        const grid = () =>
            React.createElement(
                Grid,
                { columns: 1, width: 100, height: 40, cellHeight: 20, virtual: true },
                React.createElement(GridItem, null, React.createElement(Input, { rules })),
            );
        const first = grid();
        rules[0].required = false;
        const next = grid();
        const result = reuseNativeVirtualGrids(next, first);
        expect(React.isValidElement<{ children: React.ReactNode }>(result)).toBe(true);
        if (!React.isValidElement<{ children: React.ReactNode }>(result))
            throw new Error('Expected a grid element.');
        expect(result.props.children).toBe(next.props.children);
    });

    it('passes fixed-height grid transforms to the viewport without reapplying them to children', () => {
        const [node] = compileChildren(
            React.createElement(
                Grid,
                {
                    columns: 1,
                    width: 100,
                    height: 40,
                    cellHeight: 40,
                    rotation: 0.5,
                    scaleX: 2,
                    scaleY: 0.5,
                },
                React.createElement(Button, { text: 'Transformed' }),
            ),
        );
        expect(node).toMatchObject({
            gridViewport: true,
            props: { rotation: 0.5, scaleX: 2, scaleY: 0.5 },
        });
        const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            expect(compileChildren(node.scrollChildren)[0].props.text).toBe('Transformed');
            expect(errors).not.toHaveBeenCalled();
        } finally {
            errors.mockRestore();
        }
    });

    it('passes text line limits through virtual grid windows', () => {
        const [node] = compileChildren(
            React.createElement(
                Grid,
                { columns: 1, width: 100, height: 40, cellHeight: 40, virtual: true },
                React.createElement(Text, { text: 'Wrapped text', maxLines: 2 }),
            ),
        );
        if (!node.scrollChildrenAt) throw new Error('Virtual grid did not create a scroll window.');
        const frame = createNativeCanvasFrame(compileChildren(node.scrollChildrenAt(0)), 100, 40);
        expect(frame.textLayers[0]).toMatchObject({ text: 'Wrapped text', numberOfLines: 2 });
    });

    it('creates an unclipped transformed grid layer without requiring height', () => {
        const [node] = compileChildren(
            React.createElement(
                Grid,
                { x: 30, y: 40, columns: 1, width: 100, cellHeight: 40, rotation: Math.PI / 2 },
                React.createElement(Button, { x: -20, y: 60, text: 'Overflow' }),
            ),
        );
        expect(node).toMatchObject({
            unboundedGrid: true,
            props: { x: 30, y: 40, height: 100, rotation: Math.PI / 2 },
        });
        expect(nativeContentHeight([node])).toBe(140);
        expect(compileChildren(node.scrollChildren)[0].props).toMatchObject({
            x: -20,
            y: 60,
            text: 'Overflow',
        });
        const bounds = nativeGridViewportBounds(200, 100, 30, 40, Math.PI / 2, 1, 1);
        expect(bounds?.x).toBeCloseTo(-40);
        expect(bounds?.y).toBeCloseTo(-170);
        expect(bounds?.width).toBeCloseTo(100);
        expect(bounds?.height).toBeCloseTo(200);
        expect(nativeGridViewportBounds(200, 100, 30, 40, 0, -2, 0.5)).toEqual({
            x: -85,
            y: -80,
            width: 100,
            height: 200,
        });
        expect(nativeGridViewportBounds(200, 100, 0, 0, 0, 0, 1)).toBeNull();
    });

    it('rejects invalid grid metrics and a virtual grid without height', () => {
        expect(() =>
            compileChildren(React.createElement(Grid, { columns: 0, width: 100, cellHeight: 30 })),
        ).toThrow(/columns/);
        expect(() =>
            compileChildren(
                React.createElement(
                    Grid,
                    { columns: 2, width: 100, cellHeight: 30 },
                    React.createElement(GridItem, { columnSpan: 3 }),
                ),
            ),
        ).toThrow(/columnSpan/);
        expect(() =>
            compileChildren(
                React.createElement(Grid, {
                    columns: 1,
                    width: 100,
                    cellHeight: 30,
                    virtual: true,
                }),
            ),
        ).toThrow(/requires.*height/);
        expect(() =>
            compileChildren(
                React.createElement(Grid, { columns: 1, width: 100, height: 0, cellHeight: 30 }),
            ),
        ).toThrow(/height/);
    });

    it('creates themed date picker overlays with shared bounds and callbacks', () => {
        const onChange = vi.fn();
        const onFocus = vi.fn();
        const onBlur = vi.fn();
        const nodes = applyNativeTheme(
            compileChildren(
                React.createElement(DatePicker, {
                    x: 10,
                    y: 20,
                    value: '2024-02-29',
                    minDate: '2024-02-01',
                    maxDate: '2024-03-01',
                    onChange,
                    onFocus,
                    onBlur,
                }),
            ),
            { mode: 'dark', color: 'green' },
        );
        const frame = createNativeCanvasFrame(nodes, 300, 200);
        expect(frame.datePickers).toMatchObject([
            {
                x: 10,
                y: 20,
                value: '2024-02-29',
                minDate: '2024-02-01',
                maxDate: '2024-03-01',
                backgroundColor: nativePalette({ mode: 'dark', color: 'green' })[
                    '--canvas-ui-input-background'
                ],
                onChange,
                onFocus,
                onBlur,
            },
        ]);
        expect(frame.textLayers).toEqual([]);
        expect(frame.vertexCount).toBe(0);
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'datePicker', key: 'date', props: { minDate: '2023-02-29' } }],
                300,
                200,
            ),
        ).toThrow(/minDate/);
        expect(() =>
            createNativeCanvasFrame(
                [
                    {
                        type: 'datePicker',
                        key: 'date',
                        props: { minDate: '2024-03-01', maxDate: '2024-02-01' },
                    },
                ],
                300,
                200,
            ),
        ).toThrow(/minDate/);
    });

    it('generates leap-year calendar days and enforces inclusive bounds', () => {
        const days = calendarDays({ year: 2024, month: 2 });
        expect(days).toHaveLength(42);
        expect(days[4]).toBe('2024-02-01');
        expect(days).toContain('2024-02-29');
        expect(calendarDays({ year: 2023, month: 2 })).not.toContain('2023-02-29');
        expect(dateInBounds('2024-02-29', '2024-02-01', '2024-02-29')).toBe(true);
        expect(dateInBounds('2024-03-01', '2024-02-01', '2024-02-29')).toBe(false);
        expect(calendarMonth('invalid', new Date(2024, 1, 1))).toEqual({ year: 2024, month: 2 });
        expect(moveCalendarMonth({ year: 2024, month: 1 }, -1)).toEqual({ year: 2023, month: 12 });
        expect(moveCalendarMonth({ year: 1, month: 1 }, -1)).toEqual({ year: 1, month: 1 });
        expect(calendarDays({ year: 1, month: 1 })).toContain('0001-01-01');
    });

    it('creates visible image layers and click targets without drawing placeholders', () => {
        const onClick = vi.fn();
        const onError = vi.fn();
        const nodes = compileChildren(
            React.createElement(
                Group,
                { x: 10, y: 20 },
                React.createElement(Image, {
                    x: 5,
                    y: 6,
                    src: 'https://example.com/image.png',
                    width: 100,
                    height: 50,
                    objectFit: 'cover',
                    objectPosition: { x: 25, y: 37 },
                    onClick,
                    onError,
                }),
            ),
        );
        const frame = createNativeCanvasFrame(nodes, 300, 200);
        expect(frame.images).toMatchObject([
            {
                x: 15,
                y: 26,
                width: 100,
                height: 50,
                objectFit: 'cover',
                objectPosition: { x: 25, y: 37 },
                onError,
            },
        ]);
        expect(frame.vertexCount).toBe(0);
        expect(frame.textLayers).toEqual([]);
        hitTestNativeButton(frame.buttons, 20, 30)?.onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
        expect(createNativeCanvasFrame([{ ...nodes[0], hidden: true }], 300, 200).images).toEqual(
            [],
        );
    });

    it.each([
        ['contain', { left: 0, top: 25, width: 100, height: 50 }],
        ['cover', { left: -50, top: 0, width: 200, height: 100 }],
        ['fill', { left: 0, top: 0, width: 100, height: 100 }],
        ['none', { left: -50, top: 0, width: 200, height: 100 }],
        ['scale-down', { left: 0, top: 25, width: 100, height: 50 }],
    ] as const)('positions image with %s fit', (fit, expected) => {
        expect(nativeImageBounds(100, 100, 200, 100, fit)).toEqual(expected);
    });

    it('positions an image crop using source-pixel objectPosition coordinates', () => {
        expect(nativeImageBounds(100, 100, 256, 256, 'none', { x: 78, y: 78 })).toEqual({
            left: -78,
            top: -78,
            width: 256,
            height: 256,
        });
    });

    it('does not enlarge images with scale-down fit', () => {
        expect(nativeImageBounds(100, 100, 20, 10, 'scale-down')).toEqual({
            left: 40,
            top: 45,
            width: 20,
            height: 10,
        });
    });

    it('only exposes the active carousel image', () => {
        const nodes = compileChildren(
            React.createElement(
                Carousel,
                { width: 100, height: 100, activeIndex: 1 },
                React.createElement(
                    CarouselItem,
                    null,
                    React.createElement(Image, { src: 'first', width: 100, height: 100 }),
                ),
                React.createElement(
                    CarouselItem,
                    null,
                    React.createElement(Image, { src: 'second', width: 100, height: 100 }),
                ),
            ),
        );
        const { nodes: expanded } = expandNativeComposites(nodes, new Map(), vi.fn());
        expect(
            createNativeCanvasFrame(expanded, 300, 200).images.map((image) => image.src),
        ).toEqual(['second']);
    });

    it('compiles Form containers and preserves inherited child offsets', () => {
        const nodes = compileChildren(
            React.createElement(
                Form,
                { x: 10, y: 20 },
                React.createElement(
                    FormItem,
                    { name: 'email', x: 5, y: 6 },
                    React.createElement(Input, { x: 2, y: 3, placeholder: 'Email' }),
                ),
            ),
        );

        expect(nodes).toMatchObject([
            {
                type: 'input',
                props: { x: 17, y: 29, placeholder: 'Email' },
            },
        ]);
    });

    it('updates Pagination through the same local damage path', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'pagination', key: 'pager', props: { x: 40, y: 40, total: 100 } },
            { type: 'rect', key: 'distant', props: { x: 1000, y: 700, width: 40, height: 40 } },
        ];
        const frame = (current: number) =>
            createNativeCanvasFrame(
                expandNativePagination(
                    nodes,
                    new Map([['pager', { current, pageSize: 10 }]]),
                    vi.fn(),
                ),
                1200,
                900,
            );
        const damage = nativeFrameDamage(frame(1), frame(2), 1200, 900, 1200, 900);
        expect(damage).not.toBeNull();
        expect(damage!.x + damage!.width).toBeLessThan(600);
        expect(damage!.y + damage!.height).toBeLessThan(150);
    });

    it('updates Table selection overlays without repainting unchanged cell graphics', () => {
        const frame = (selectedRowKeys: string[]) =>
            createNativeCanvasFrame(
                expandNativeComposites(
                    [
                        {
                            type: 'table',
                            key: 'table',
                            props: {
                                width: 220,
                                height: 100,
                                selectable: true,
                                columns: [{ key: 'name', title: 'Name', width: 120 }],
                                rows: [{ key: 'alice', name: 'Alice' }],
                                selectedRowKeys,
                            },
                        },
                    ],
                    new Map(),
                    vi.fn(),
                ).nodes,
                600,
                400,
            );
        const before = frame([]);
        const after = frame(['alice']);
        expect(after.textLayers.filter((layer) => layer.text === '✓')).toHaveLength(2);
        expect(nativeFrameDamage(before, after, 600, 400, 600, 400)).toBeNull();
    });

    it('keeps popover content separate from its trigger', () => {
        const nodes = compileChildren(
            React.createElement(
                Popover,
                { x: 10, y: 20 },
                React.createElement(Button, { text: 'Open', width: 100 }),
                React.createElement(
                    PopoverContent,
                    {
                        width: 100,
                        height: 50,
                        backgroundColor: '#f0f0f0',
                        borderColor: '#123456',
                    },
                    React.createElement(Text, { x: 2, y: 3, text: 'Details' }),
                ),
            ),
        );
        expect(nodes.find((node) => node.type === 'text')).toBeUndefined();
        const marker = nodes.find((node) => node.type === 'popover');
        expect(marker?.props).toMatchObject({
            contentWidth: 100,
            contentHeight: 50,
            contentBackgroundColor: '#f0f0f0',
            contentBorderColor: '#123456',
        });
        expect(marker?.popoverChildren).toBeDefined();
        expect(nodes.find((node) => node.type === 'button')?.popoverKeys).toContain(
            marker?.stateKey,
        );
        expect(nativePopovers(nodes)).toMatchObject([
            {
                bounds: { left: 10, top: 20, right: 110, bottom: 60 },
                placement: 'bottom',
                trigger: 'click',
                width: 100,
                height: 50,
                backgroundColor: '#f0f0f0',
                borderColor: '#123456',
            },
        ]);
    });

    it('validates popover content and keeps composite triggers associated', () => {
        expect(() =>
            compileChildren(
                React.createElement(
                    Popover,
                    null,
                    React.createElement(Button, { text: 'Open' }),
                    React.createElement(PopoverContent, { width: 0, height: 50 }),
                ),
            ),
        ).toThrow(/positive finite/);
        const nodes = compileChildren(
            React.createElement(
                Popover,
                { trigger: 'hover', defaultOpen: true, placement: 'right' },
                React.createElement(
                    Tabs,
                    { width: 200, height: 100 },
                    React.createElement(TabItem, { id: 'a', title: 'First' }),
                ),
                React.createElement(PopoverContent, { width: 80, height: 60 }),
            ),
        );
        const expanded = expandNativeComposites(nodes, new Map(), vi.fn()).nodes;
        const [popover] = nativePopovers(expanded);
        expect(popover).toMatchObject({
            trigger: 'hover',
            defaultOpen: true,
            placement: 'right',
        });
        expect(expanded.find((node) => node.type === 'button')?.popoverKeys).toContain(popover.key);
    });

    it('does not render a closed dialog or its children', () => {
        expect(
            compileChildren(
                React.createElement(
                    Dialog,
                    { open: false },
                    React.createElement(Text, { text: 'Hidden' }),
                ),
            ),
        ).toEqual([]);
    });

    it('selects the top visible dialog and retains its content and callbacks', () => {
        const cancel = vi.fn();
        const confirm = vi.fn();
        const content = React.createElement(Input, { placeholder: 'Name' });
        const nodes = compileChildren([
            React.createElement(Dialog, { key: 'first', open: true }, content),
            React.createElement(
                Dialog,
                {
                    key: 'top',
                    open: true,
                    width: 200,
                    height: 160,
                    title: null,
                    footer: null,
                    onCancel: cancel,
                    onConfirm: confirm,
                },
                content,
            ),
            React.createElement(Dialog, { key: 'hidden', open: true, visible: false }),
            React.createElement(Dialog, { key: 'closed', open: false }),
        ]);
        expect(nodes).toHaveLength(3);
        const dialog = activeNativeDialog(nodes, 600, 400);
        expect(dialog).toMatchObject({
            x: 200,
            y: 120,
            width: 200,
            height: 160,
            bodyWidth: 176,
            bodyHeight: 160,
            node: {
                key: nodes[1].key,
                dialogChildren: content,
                props: { onCancel: cancel, onConfirm: confirm },
            },
        });
        expect(
            createNativeCanvasFrame(
                nodes.filter((node) => node.type !== 'dialog'),
                600,
                400,
            ).inputs,
        ).toEqual([]);
        expect(
            activeNativeDialog(
                nodes.filter((node) => node.hidden),
                600,
                400,
            ),
        ).toBeNull();
    });

    it('centers a default dialog and rejects invalid dimensions', () => {
        const nodes = compileChildren(React.createElement(Dialog, { open: true }));
        expect(activeNativeDialog(nodes, 600, 400)).toMatchObject({
            x: 90,
            y: 80,
            width: 420,
            height: 240,
            bodyHeight: 184,
        });
        nodes[0].props.width = -1;
        expect(() => activeNativeDialog(nodes, 600, 400)).toThrow(/positive finite/);
        nodes[0].props.width = Infinity;
        expect(() => activeNativeDialog(nodes, 600, 400)).toThrow(/positive finite/);
    });

    it('keeps dialog transforms independent of ancestor offsets', () => {
        const [node] = compileChildren(
            React.createElement(
                Group,
                { x: 100, y: 200 },
                React.createElement(Dialog, {
                    open: true,
                    x: 12,
                    y: 16,
                    rotation: 0.1,
                    scaleX: 1.2,
                }),
            ),
        );
        expect(node.props).toMatchObject({ x: 12, y: 16, rotation: 0.1, scaleX: 1.2 });
        expect(activeNativeDialog([node], 600, 400)).toMatchObject({ x: 90, y: 80 });
    });

    it('honors closeOnBackdrop without disabling explicit cancellation', () => {
        const onCancel = vi.fn();
        cancelNativeDialog({ onCancel, closeOnBackdrop: false }, true);
        expect(onCancel).not.toHaveBeenCalled();
        cancelNativeDialog({ onCancel, closeOnBackdrop: false }, false);
        cancelNativeDialog({ onCancel }, true);
        expect(onCancel).toHaveBeenCalledTimes(2);
    });

    it('hides nested content without discarding native input layers', () => {
        const nodes = compileChildren(
            React.createElement(
                Group,
                { visible: false, x: 10 },
                React.createElement(Button, { text: 'Hidden button' }),
                React.createElement(Input, { placeholder: 'Hidden input' }),
                React.createElement(InputNumber, { defaultValue: 4 }),
                React.createElement(Dropdown, { options: ['Apple'] }),
            ),
        );
        const frame = createNativeCanvasFrame(nodes, 300, 200);
        expect(frame.buttons).toEqual([]);
        expect(frame.textLayers).toEqual([]);
        expect(frame.inputs.map((input) => input.hidden)).toEqual([true, true]);
        expect(frame.dropdowns[0].hidden).toBe(true);
        expect(isInsideNativeInput(frame.inputs, 11, 1)).toBe(false);
    });

    it('hides an individual control without hiding its siblings', () => {
        const nodes = compileChildren([
            React.createElement(Button, { key: 'hidden', visible: false, text: 'Hidden' }),
            React.createElement(Button, { key: 'shown', text: 'Shown' }),
        ]);
        const frame = createNativeCanvasFrame(nodes, 300, 200);
        expect(frame.buttons.map((button) => button.key)).toEqual([nodes[1].key]);
        expect(frame.textLayers.map((layer) => layer.text)).toEqual(['Shown']);
    });

    it('renders progress using its range and clips the fill to the rounded track', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'progress',
                    key: 'progress',
                    props: {
                        x: 10,
                        value: 25,
                        min: 20,
                        max: 40,
                        width: 100,
                        height: 20,
                        borderRadius: 3,
                        showText: true,
                    },
                },
            ],
            200,
            100,
        );
        expect(frame.vertexCount).toBe(12);
        expect(frame.vertices[10]).toBe(3);
        expect(frame.vertices[72 + 8]).toBe(100);
        expect(frame.vertices[72 + 10]).toBe(3);
        expect(frame.vertices[72 + 12]).toBeCloseTo(-0.65);
        expect(frame.textLayers[0]).toMatchObject({ text: '25%', fontSize: 20 });
    });

    it.each([
        { value: -5, min: 10, max: 20, vertices: 6, text: '0%' },
        { value: 30, min: 10, max: 20, vertices: 12, text: '100%' },
        { value: 10, min: 20, max: 10, vertices: 6, text: '0%' },
    ])('clamps progress ranges: $text', ({ value, min, max, vertices, text }) => {
        const frame = createNativeCanvasFrame(
            [{ type: 'progress', key: 'p', props: { value, min, max, showText: true } }],
            200,
            100,
        );
        expect(frame.vertexCount).toBe(vertices);
        expect(frame.textLayers[0].text).toBe(text);
    });

    it.each([
        { value: 0, vertices: 6, effect: undefined, text: '0%' },
        { value: 30, vertices: 12, effect: -1000.5, text: '50%' },
        { value: 100, vertices: 12, effect: -1001, text: '100%' },
    ])('renders circular progress at $text', ({ value, vertices, effect, text }) => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'progress',
                    key: 'p',
                    props: {
                        type: 'circle',
                        x: 10,
                        y: 20,
                        width: 100,
                        height: 140,
                        strokeWidth: 10,
                        value,
                        min: 20,
                        max: 40,
                        showText: true,
                    },
                },
            ],
            300,
            300,
        );
        expect(frame.vertexCount).toBe(vertices);
        expect(frame.vertices[9]).toBe(5);
        expect(frame.vertices[10]).toBe(10);
        expect(frame.vertices[11]).toBe(-1001);
        if (effect !== undefined) expect(frame.vertices[72 + 11]).toBe(effect);
        expect(frame.textLayers[0]).toMatchObject({
            text,
            x: 10,
            y: 82,
            width: 100,
            height: 16,
            textAlign: 'center',
        });
    });

    it.each([0, 2, 20])('uses circle borderRadius %i in native progress', (borderRadius) => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'progress',
                    key: 'p',
                    props: { type: 'circle', width: 100, strokeWidth: 10, borderRadius, value: 50 },
                },
            ],
            200,
            200,
        );
        expect(frame.vertices[72 + 9]).toBe(Math.min(borderRadius, 5));
    });

    it('renders themed alerts with descriptions and a close hit target', () => {
        const onClose = vi.fn();
        const closed = new Set<string>();
        const nodes = compileChildren(
            React.createElement(Alert, {
                key: 'saved',
                x: 10,
                y: 20,
                title: 'Saved',
                description: 'Changes saved.',
                type: 'success',
                closable: true,
                closeLabel: 'Dismiss',
                onClose,
            }),
        );
        const themed = applyNativeTheme(nodes, { mode: 'dark' });
        const close = (key: string, callback?: () => void) => {
            closed.add(key);
            callback?.();
        };
        const frame = createNativeCanvasFrame(
            themed,
            500,
            300,
            null,
            {},
            {},
            {},
            {},
            closed,
            close,
        );
        expect(themed[0].props).toMatchObject({
            backgroundColor: '#162312',
            _alertBorder: '#274916',
            _alertIcon: '#95de64',
        });
        expect(frame.alerts).toMatchObject([{ text: 'Saved. Changes saved.', assertive: false }]);
        expect(frame.textLayers).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ text: 'Saved', numberOfLines: 1 }),
                expect.objectContaining({ text: 'Changes saved.', numberOfLines: 2 }),
            ]),
        );
        expect(frame.buttons[0]).toMatchObject({
            label: 'Dismiss',
            x: 298,
            y: 20,
            width: 32,
            height: 32,
        });
        expect(hitTestNativeButton(frame.buttons, 300, 22)).toBe(frame.buttons[0]);
        frame.buttons[0].onClick?.();
        expect(onClose).toHaveBeenCalledOnce();
        const hidden = createNativeCanvasFrame(
            themed,
            500,
            300,
            null,
            {},
            {},
            {},
            {},
            closed,
            close,
        );
        expect(hidden.vertexCount).toBe(0);
        expect(hidden.buttons).toEqual([]);
        expect(hidden.alerts).toEqual([]);
    });

    it('preserves independent alert identities across keyed reordering', () => {
        const tree = (keys: string[]) =>
            keys.map((key) => React.createElement(Alert, { key, title: key }));
        const initial = compileChildren(tree(['first', 'second']));
        const reordered = compileChildren(tree(['second', 'first']));
        expect(initial[0].stateKey).toBe(reordered[1].stateKey);
        expect(initial[1].stateKey).toBe(reordered[0].stateKey);
        expect(initial[0].stateKey).not.toBe(initial[1].stateKey);
        const nested = compileChildren(
            ['left', 'right'].map((key) =>
                React.createElement(
                    Group,
                    { key },
                    React.createElement(Alert, { key: 'same', title: key }),
                ),
            ),
        );
        expect(nested[0].stateKey).not.toBe(nested[1].stateKey);
    });

    it('validates alert props and identifies urgent alerts', () => {
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'alert', key: 'bad', props: { title: 'Bad', width: 0 } }],
                300,
                200,
            ),
        ).toThrow('Alert width must be a positive finite number.');
        const frame = createNativeCanvasFrame(
            [{ type: 'alert', key: 'warning', props: { title: 'Warning', type: 'warning' } }],
            300,
            200,
        );
        expect(frame.alerts[0]).toMatchObject({ text: 'Warning', assertive: true });
        expect(frame.buttons).toEqual([]);
    });

    it('navigates and resets an uncontrolled pagination using the shared controls', () => {
        const events: Array<[string, number, number?]> = [];
        const nodes = compileChildren(
            React.createElement(Pagination, {
                key: 'pager',
                x: 10,
                y: 20,
                total: 100,
                onChange: (page, size) => events.push(['page', page, size]),
                onPageSizeChange: (size) => events.push(['size', size]),
            }),
        );
        let states: ReadonlyMap<string, NativePaginationState> = new Map();
        const update = (key: string, value: NativePaginationState) => {
            states = new Map(states).set(key, value);
        };
        const frame = () =>
            createNativeCanvasFrame(expandNativePagination(nodes, states, update), 600, 200);
        const initial = frame();
        const next = initial.buttons.find((button) => button.label === 'Next page');
        expect(next?.y).toBe(20);
        next?.onClick?.();
        expect(events).toEqual([['page', 2, 10]]);
        const second = frame();
        expect(
            second.buttons.find((button) => button.label === 'Current page, page 2')?.disabled,
        ).toBe(true);
        second.dropdowns[0].onChange?.('20');
        expect(events).toEqual([
            ['page', 2, 10],
            ['size', 20],
            ['page', 1, 20],
        ]);
        expect(frame().dropdowns[0].value).toBe('20');
        expect(
            frame().buttons.find((button) => button.label === 'Current page, page 1')?.disabled,
        ).toBe(true);
    });

    it('uses neutral page buttons and a themed current page in native pagination', () => {
        const nodes = compileChildren(React.createElement(Pagination, { total: 100, current: 2 }));
        const expanded = expandNativePagination(nodes, new Map(), vi.fn());
        const neutral = expanded.find((node) => node.props.ariaLabel === 'Page 1');
        const current = expanded.find((node) => node.props.ariaLabel === 'Current page, page 2');
        expect(neutral?.props._paginationSelected).toBe(false);
        expect(current?.props._paginationSelected).toBe(true);
        const theme = { mode: 'dark', color: 'green' } as const;
        const palette = nativePalette(theme);
        const themed = applyNativeTheme(expanded, theme);
        expect(themed.find((node) => node.props.ariaLabel === 'Page 1')?.props).toMatchObject({
            backgroundColor: palette['--canvas-ui-dropdown-background'],
            borderColor: palette['--canvas-ui-dropdown-border'],
            fontColor: palette['--canvas-ui-text-color'],
        });
        expect(
            themed.find((node) => node.props.ariaLabel === 'Current page, page 2')?.props,
        ).toMatchObject({
            backgroundColor: palette['--canvas-ui-button-background'],
            fontColor: palette['--canvas-ui-button-color'],
        });
        const frame = createNativeCanvasFrame(expanded, 600, 200);
        expect(frame.textLayers.find((layer) => layer.text === '1')?.color).toBe(
            nativePalette()['--canvas-ui-text-color'],
        );
    });

    it('keeps controlled pagination values until the owner updates them', () => {
        const onChange = vi.fn();
        const onPageSizeChange = vi.fn();
        const update = vi.fn();
        const nodes = compileChildren(
            React.createElement(Pagination, {
                total: 100,
                current: 3,
                pageSize: 10,
                onChange,
                onPageSizeChange,
            }),
        );
        const frame = createNativeCanvasFrame(
            expandNativePagination(nodes, new Map(), update),
            600,
            100,
        );
        frame.dropdowns[0].onChange?.('20');
        expect(update).not.toHaveBeenCalled();
        expect(onPageSizeChange).toHaveBeenCalledWith(20);
        expect(onChange).toHaveBeenCalledWith(1, 20);
        expect(frame.dropdowns[0].value).toBe('10');
    });

    it.each([
        { current: 3, pageSize: undefined, expected: { current: 3, pageSize: 20 } },
        { current: undefined, pageSize: 10, expected: { current: 1, pageSize: 10 } },
    ])('updates only uncontrolled pagination values', ({ current, pageSize, expected }) => {
        const update = vi.fn();
        const nodes = compileChildren(
            React.createElement(Pagination, {
                total: 100,
                current,
                pageSize,
                defaultCurrent: 3,
            }),
        );
        const frame = createNativeCanvasFrame(
            expandNativePagination(nodes, new Map(), update),
            600,
            100,
        );
        frame.dropdowns[0].onChange?.('20');
        expect(update).toHaveBeenCalledWith(nodes[0].stateKey, expected);
    });

    it('clamps, removes, and restores pagination state with its mounted identity', () => {
        const compile = (total: number) =>
            compileChildren(
                React.createElement(Pagination, { key: 'p', total, defaultCurrent: 4 }),
            );
        const initial = compile(100);
        const first = reconcileNativePagination(initial, new Map());
        expect([...first.values()][0].current).toBe(4);
        const clamped = reconcileNativePagination(compile(15), first);
        expect([...clamped.values()][0].current).toBe(2);
        expect([...reconcileNativePagination(compile(100), clamped).values()][0].current).toBe(2);
        const unmounted = reconcileNativePagination([], clamped);
        expect([...reconcileNativePagination(initial, unmounted).values()][0].current).toBe(4);
    });

    it('hides pagination controls and rejects invalid totals', () => {
        const nodes = compileChildren(
            React.createElement(
                Group,
                { visible: false },
                React.createElement(Pagination, { total: 0 }),
            ),
        );
        const frame = createNativeCanvasFrame(
            expandNativePagination(nodes, new Map(), () => {}),
            600,
            100,
        );
        expect(frame.buttons).toEqual([]);
        expect(frame.dropdowns[0].hidden).toBe(true);
        expect(() =>
            expandNativePagination(
                [{ type: 'pagination', key: 'bad', props: { total: -1 } }],
                new Map(),
                () => {},
            ),
        ).toThrow('Pagination total must be a safe integer');
    });

    it('disables empty pagination and includes the current size in custom options', () => {
        const nodes = compileChildren(
            React.createElement(Pagination, {
                total: 0,
                pageSize: 7,
                pageSizeOptions: [20, 10, 20],
            }),
        );
        const frame = createNativeCanvasFrame(
            expandNativePagination(nodes, new Map(), () => {}),
            600,
            100,
        );
        expect(frame.buttons.every((button) => button.disabled)).toBe(true);
        expect(frame.dropdowns[0].options.map((option) => option.value)).toEqual(['7', '10', '20']);
    });

    it('uses the shared theme classes while retaining explicit component colors', () => {
        const theme = nativeThemeFromClassName('dark theme-green');
        expect(theme).toEqual({ mode: 'dark', color: 'green' });
        expect(nativeThemeFromClassName('unrelated')).toBeUndefined();
        const nodes: NativeCanvasNode[] = [
            { type: 'button', key: 'button', props: { backgroundColor: '#123456' } },
            { type: 'slider', key: 'slider', props: {} },
            { type: 'input', key: 'input', props: {} },
        ];
        if (!theme) throw new Error('Expected theme classes to resolve.');
        const frame = createNativeCanvasFrame(applyNativeTheme(nodes, theme), 300, 200);
        expect(frame.vertices[2]).toBeCloseTo(0x12 / 255);
        expect(frame.inputs[0]).toMatchObject({
            color: '#e6e6e6',
            backgroundColor: '#141414',
            focusBorderColor: '#4edd12',
        });
        const light = applyNativeTheme(nodes, { mode: 'light', color: 'green' });
        expect(light[1].props.activeColor).toBe('#389e0d');
        expect(light[0].props.backgroundColor).toBe('#123456');
    });

    it('derives pressed button colors from explicit and theme backgrounds', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'button', key: 'custom', props: { backgroundColor: '#ff800080' } },
            { type: 'button', key: 'default', props: {} },
        ];
        const themed = applyNativeTheme(nodes, { color: 'green' });
        const custom = createNativeCanvasFrame(themed.slice(0, 1), 200, 100, 'custom');
        expect(Array.from(custom.vertices.slice(2, 6))).toEqual([
            expect.closeTo(0.82),
            expect.closeTo((128 / 255) * 0.82),
            0,
            expect.closeTo(128 / 255),
        ]);
        const standard = createNativeCanvasFrame(themed.slice(1), 200, 100, 'default');
        expect(Array.from(standard.vertices.slice(2, 5))).toEqual([
            expect.closeTo((0x38 / 255) * 0.82),
            expect.closeTo((0x9e / 255) * 0.82),
            expect.closeTo((0x0d / 255) * 0.82),
        ]);
        const purple = applyNativeTheme(nodes.slice(1), { color: 'purple' });
        const purplePressed = createNativeCanvasFrame(purple, 200, 100, 'default');
        expect(Array.from(purplePressed.vertices.slice(2, 5))).toEqual([
            expect.closeTo((0x72 / 255) * 0.82),
            expect.closeTo((0x2e / 255) * 0.82),
            expect.closeTo((0xd1 / 255) * 0.82),
        ]);
        const disabled = createNativeCanvasFrame(
            [
                {
                    type: 'button',
                    key: 'disabled',
                    props: { backgroundColor: '#ff0000', disabled: true },
                },
            ],
            200,
            100,
            'disabled',
        );
        expect(Array.from(disabled.vertices.slice(2, 5))).toEqual([1, 0, 0]);
    });

    it('uses GlassInput highlight borders while retaining explicit colors', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'glassInput', key: 'default', props: {} },
            {
                type: 'glassInput',
                key: 'custom',
                props: { focusBorderColor: '#abcdef' },
            },
        ];
        const themed = applyNativeTheme(nodes, { mode: 'dark', color: 'green' });

        expect(themed[0].props.focusBorderColor).toBe('#ffffffcc');
        expect(themed[1].props.focusBorderColor).toBe('#abcdef');

        const frame = createNativeCanvasFrame(
            [
                { type: 'glassInput', key: 'default', props: { width: 200, height: 36 } },
                {
                    type: 'glassInput',
                    key: 'custom',
                    props: { width: 200, height: 36, borderRadius: 12 },
                },
            ],
            500,
            100,
        );
        expect(frame.inputs[0].borderRadius).toBe(4);
        expect(frame.inputs[1].borderRadius).toBe(12);
    });

    it('uses button theme colors for uploads while preserving explicit styles', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'upload', key: 'default', props: {} },
            {
                type: 'upload',
                key: 'custom',
                props: { backgroundColor: '#123456', textColor: '#abcdef' },
            },
        ];
        for (const mode of ['light', 'dark'] as const) {
            const theme = { mode, color: 'green' as const };
            const palette = nativePalette(theme);
            const themed = applyNativeTheme(nodes, theme);
            expect(themed[0].props).toMatchObject({
                backgroundColor: palette['--canvas-ui-button-background'],
                textColor: palette['--canvas-ui-button-color'],
                _uploadFileColor: palette['--canvas-ui-input-color'],
            });
            expect(themed[1].props).toMatchObject({
                backgroundColor: '#123456',
                textColor: '#abcdef',
            });
        }
    });

    it('creates a themed dropdown layer with shared options and controlled values', () => {
        const onChange = vi.fn();
        const nodes: NativeCanvasNode[] = [
            {
                type: 'dropdown',
                key: 'fruit',
                props: {
                    x: 12,
                    y: 34,
                    options: ['Apple', { label: 'Pear', value: 'p', disabled: true }],
                    value: 'p',
                    defaultValue: 'Apple',
                    searchable: true,
                    clearable: true,
                    maxVisibleOptions: 2,
                    bgColor: '#123456',
                    onChange,
                },
            },
        ];
        const frame = createNativeCanvasFrame(
            applyNativeTheme(nodes, { mode: 'dark', color: 'green' }),
            300,
            200,
        );
        expect(frame.dropdowns[0]).toMatchObject({
            x: 12,
            y: 34,
            width: 200,
            height: 36,
            options: [
                { label: 'Apple', value: 'Apple' },
                { label: 'Pear', value: 'p', disabled: true },
            ],
            value: 'p',
            defaultValue: 'Apple',
            searchable: true,
            clearable: true,
            maxVisibleOptions: 2,
            backgroundColor: '#123456',
            focusBorderColor: '#4edd12',
            onChange,
        });
        expect(frame.textLayers).toHaveLength(0);
    });

    it('rejects invalid dropdown list limits using the shared validation', () => {
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'dropdown', key: 'fruit', props: { maxVisibleOptions: 0 } }],
                300,
                200,
            ),
        ).toThrow('Dropdown maxVisibleOptions must be a positive integer.');
    });

    it('retains accessible names for interactive scene controls', () => {
        const frame = createNativeCanvasFrame(
            [
                { type: 'button', key: 'button', props: { text: 'Save' } },
                { type: 'switch', key: 'switch', props: { ariaLabel: 'Notifications' } },
                { type: 'slider', key: 'slider', props: { ariaLabel: 'Volume' } },
                {
                    type: 'radio',
                    key: 'radio',
                    props: { ariaLabel: 'Size', options: ['Small', 'Large'] },
                },
                { type: 'input', key: 'input', props: { ariaLabel: 'Name' } },
                {
                    type: 'dropdown',
                    key: 'dropdown',
                    props: { ariaLabel: 'Fruit', options: ['Apple'] },
                },
            ],
            300,
            200,
        );
        expect(frame.buttons[0].label).toBe('Save');
        expect(frame.switches[0].label).toBe('Notifications');
        expect(frame.sliders[0].label).toBe('Volume');
        expect(frame.choices.map((choice) => choice.label)).toEqual(['Size: Small', 'Size: Large']);
        expect(frame.inputs[0].ariaLabel).toBe('Name');
        expect(frame.dropdowns[0].ariaLabel).toBe('Fruit');
    });

    it('preserves scene order across input and interactive overlay types', () => {
        const frame = createNativeCanvasFrame(
            [
                { type: 'input', key: 'name', props: {} },
                { type: 'button', key: 'save', props: {} },
                { type: 'radio', key: 'size', props: { options: ['Small', 'Large'] } },
                { type: 'dropdown', key: 'fruit', props: { options: ['Apple'] } },
                { type: 'switch', key: 'enabled', props: {} },
            ],
            300,
            200,
        );
        const overlays = [
            ...frame.buttons,
            ...frame.switches,
            ...frame.choices,
            ...frame.inputs,
            ...frame.dropdowns,
        ].sort((a, b) => a.order - b.order);
        expect(overlays.map((overlay) => overlay.key)).toEqual([
            'name',
            'save',
            'size',
            'size',
            'fruit',
            'enabled',
        ]);
    });

    it('themes native table headers and default borders while respecting custom borders', () => {
        const props = {
            width: 220,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [{ key: 'alice', name: 'Alice' }],
        };
        const dark = nativePalette({ mode: 'dark' });
        const render = (borderColor?: string) =>
            expandNativeComposites(
                [{ type: 'table', key: 'table', props: { ...props, borderColor } }],
                new Map(),
                vi.fn(),
                dark,
            ).nodes;
        const themed = render();
        const header = themed.find((node) => node.key.endsWith(':table:header:background'));
        const border = themed.find((node) => node.key.endsWith(':table:header:v-border:name'));
        expect(header?.props.color).toBe(dark['--canvas-ui-table-header-background']);
        expect(border?.props.color).toBe(dark['--canvas-ui-table-border']);
        const custom = render('#123456');
        expect(
            custom.find((node) => node.key.endsWith(':table:header:v-border:name'))?.props.color,
        ).toBe('#123456');
    });

    it('lays out table cells and glass tabs as individually interactive controls', () => {
        const update = vi.fn();
        const { nodes } = expandNativeComposites(
            [
                { type: 'icon', key: 'icon', props: { x: 0, y: 0, name: 'heart' } },
                {
                    type: 'table',
                    key: 'table',
                    props: {
                        x: 0,
                        y: 190,
                        width: 220,
                        height: 100,
                        selectable: true,
                        columns: [{ key: 'name', title: 'Name', width: 120 }],
                        rows: [{ key: 'alice', name: 'Alice' }],
                    },
                },
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: { x: 0, y: 300, width: 180, options: ['A', 'B'] },
                },
            ],
            new Map(),
            update,
        );
        const frame = createNativeCanvasFrame(nodes, 300, 380);

        expect(frame.textLayers.map((layer) => layer.text)).toEqual(
            expect.arrayContaining(['Name', 'Alice', 'A', 'B']),
        );
        expect(frame.textLayers.find((layer) => layer.text === 'Alice')).toMatchObject({
            x: 64,
            width: 104,
        });
        const selectAll = frame.choices[0];
        if (selectAll.kind === 'checkbox') selectAll.onChange?.(['__select_all__']);
        expect(update).toHaveBeenCalledWith('table', { keys: ['alice'] });
        hitTestNativeButton(frame.buttons, 130, 310)?.onClick?.();
        expect(update).toHaveBeenCalledWith('tabs', { selected: 'B' });
    });

    it('applies table header alignment without changing native body alignment', () => {
        const { nodes } = expandNativeComposites(
            [
                {
                    type: 'table',
                    key: 'table',
                    props: {
                        width: 300,
                        height: 100,
                        columns: [
                            { key: 'name', title: 'Name', width: 100, headerAlign: 'center' },
                            { key: 'score', title: 'Score', width: 100, headerAlign: 'right' },
                        ],
                        rows: [{ key: 'a', name: 'Alice', score: 95 }],
                    },
                },
            ],
            new Map(),
            vi.fn(),
        );
        const frame = createNativeCanvasFrame(nodes, 300, 100);
        expect(frame.textLayers.find((layer) => layer.text === 'Name')?.textAlign).toBe('center');
        expect(frame.textLayers.find((layer) => layer.text === 'Score')?.textAlign).toBe('right');
        expect(frame.textLayers.find((layer) => layer.text === 'Alice')?.textAlign).toBe('left');
    });

    it('uses compact table heights for native headers and rows', () => {
        const { nodes } = expandNativeComposites(
            [
                {
                    type: 'table',
                    key: 'table',
                    props: {
                        width: 200,
                        height: 100,
                        compact: true,
                        columns: [{ key: 'name', title: 'Name', width: 120 }],
                        rows: [
                            { key: 'a', name: 'Alice' },
                            { key: 'b', name: 'Bob' },
                        ],
                    },
                },
            ],
            new Map(),
            vi.fn(),
        );
        const header = nodes.find((node) => node.key.endsWith(':table:header:background'));
        const alice = nodes.find((node) => node.props.text === 'Alice');
        const bob = nodes.find((node) => node.props.text === 'Bob');
        expect(header?.props.height).toBe(32);
        expect(Number(bob?.props.y) - Number(alice?.props.y)).toBeCloseTo(32);
    });

    it('uses the shared GlassCard defaults and keeps explicit dimensions', () => {
        const defaults = createNativeCanvasFrame(
            [{ type: 'glassCard', key: 'card', props: {} }],
            500,
            500,
        );
        expect(Array.from(defaults.vertices.slice(8, 11))).toEqual([300, 180, 18]);
        const custom = createNativeCanvasFrame(
            [
                {
                    type: 'glassCard',
                    key: 'card',
                    props: { width: 240, height: 100, borderRadius: 30 },
                },
            ],
            500,
            500,
        );
        expect(Array.from(custom.vertices.slice(8, 11))).toEqual([240, 100, 30]);
    });

    it('forwards Text clicks and renders Button borderColor', () => {
        const click = vi.fn();
        const frame = createNativeCanvasFrame(
            [
                { type: 'text', key: 'text', props: { text: 'Open', onClick: click } },
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 120, text: 'Save', borderColor: '#ff0000' },
                },
            ],
            300,
            100,
        );
        hitTestNativeButton(frame.buttons, 10, 10)?.onClick?.();
        expect(click).toHaveBeenCalledOnce();
        expect(frame.buttons[0].label).toBe('Open');
        expect(frame.vertexCount).toBe(12);
        expect(Array.from(frame.vertices.slice(74, 78))).toEqual([1, 0, 0, 1]);
    });

    it('uses the shared text height as a line limit unless maxLines is set', () => {
        const props = { text: 'one two three four five', width: 35, fontSize: 16, height: 40 };
        expect(measureTextBox(props).lines).toHaveLength(2);
        const frame = createNativeCanvasFrame([{ type: 'text', key: 'text', props }], 100, 100);
        expect(frame.textLayers[0].numberOfLines).toBe(2);
        expect(measureTextBox({ ...props, maxLines: 1 }).lines).toHaveLength(1);
        expect(
            createNativeCanvasFrame(
                [{ type: 'text', key: 'text', props: { ...props, maxLines: 1 } }],
                100,
                100,
            ).textLayers[0].numberOfLines,
        ).toBe(1);
    });

    it('propagates text baselines and measures the web offset using the selected font', () => {
        const frame = createNativeCanvasFrame(
            [{ type: 'text', key: 'text', props: { text: 'Example', baseline: 'alphabetic' } }],
            100,
            100,
        );
        expect(frame.textLayers[0].baseline).toBe('alphabetic');
        const metrics = { top: -3, alphabetic: 12 };
        const context = {
            font: '',
            textBaseline: 'top' as CanvasTextBaseline,
            save: vi.fn(),
            restore: vi.fn(),
            measureText: vi.fn(() => ({
                actualBoundingBoxAscent: metrics[context.textBaseline as keyof typeof metrics],
            })),
        } as CanvasRenderingContext2D;
        const layer = {
            baseline: 'alphabetic' as CanvasTextBaseline,
            fontSize: 20,
            fontFamily: 'serif',
            fontWeight: 'bold' as const,
        };
        expect(nativeWebTextBaselineOffset(context, layer)).toBe(-15);
        expect(context.font).toBe('bold 20px serif');
        expect(context.restore).toHaveBeenCalledOnce();
        expect(nativeWebTextBaselineOffset(context, { ...layer, baseline: 'top' })).toBe(0);
        expect(() =>
            nativeWebTextBaselineOffset(context, { ...layer, baseline: 'middle' }),
        ).toThrow('Canvas text baseline measurements are unavailable');
        expect(context.restore).toHaveBeenCalledTimes(2);
    });

    it('aligns the native alphabetic baseline using the first line layout metrics', () => {
        expect(nativeAlphabeticTextTranslation({ y: 2, ascender: 17 })).toBe(-19);
        expect(() => nativeAlphabeticTextTranslation({ y: 0, ascender: NaN })).toThrow(
            'baseline measurement is invalid',
        );
    });

    it('honors GlassTabs defaults, disabled state, font size and accessible selection', () => {
        const update = vi.fn();
        const onChange = vi.fn();
        const options = ['Day', { label: 'Week', value: 'week', disabled: true }, 'Month'];
        const render = (props: Record<string, unknown> = {}) =>
            expandNativeComposites(
                [{ type: 'glassTabs', key: 'tabs', props: { options, onChange, ...props } }],
                new Map(),
                update,
            ).nodes;
        const nodes = render({ fontSize: 20, ariaLabel: 'Period' });
        expect(nodes.find((node) => node.key.endsWith(':track'))?.props.width).toBe(288);
        expect(nodes.find((node) => node.key.endsWith(':track'))?.props.height).toBe(44);
        expect(
            render({ height: 60 }).find((node) => node.key.endsWith(':track'))?.props.height,
        ).toBe(60);
        expect(nodes.some((node) => node.key.endsWith(':lens'))).toBe(false);
        const frame = createNativeCanvasFrame(nodes, 400, 100);
        expect(frame.textLayers.map((layer) => layer.fontSize)).toEqual([20, 20, 20]);
        expect(createNativeCanvasFrame(render(), 400, 100).textLayers[0]).toMatchObject({
            fontSize: 12,
            fontWeight: 'normal',
        });
        expect(
            createNativeCanvasFrame(render({ fontWeight: 'bold' }), 400, 100).textLayers[0]
                .fontWeight,
        ).toBe('bold');
        expect(frame.buttons).toMatchObject([
            { label: 'Period: Day', radio: true, checked: false, disabled: false },
            { label: 'Period: Week', radio: true, checked: false, disabled: true },
            { label: 'Period: Month', radio: true, checked: false, disabled: false },
        ]);
        frame.buttons[1].onClick?.();
        expect(update).not.toHaveBeenCalled();
        frame.buttons[2].onClick?.();
        expect(update).toHaveBeenCalledWith('tabs', { selected: 'Month' });
        expect(onChange).toHaveBeenCalledWith('Month');

        update.mockClear();
        onChange.mockClear();
        const disabled = createNativeCanvasFrame(render({ disabled: true }), 400, 100);
        expect(disabled.buttons.every((button) => button.disabled)).toBe(true);
        expect(
            disabled.textLayers.every((layer) => layer.color === frame.textLayers[1].color),
        ).toBe(true);
        disabled.buttons[2].onClick?.();
        expect(update).not.toHaveBeenCalled();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('uses the themed or custom active color for selected GlassTabs labels', () => {
        const options = ['A', 'B', { label: 'C', value: 'C', disabled: true }];
        const palette = nativePalette({ mode: 'dark', color: 'green' });
        const colors = (value: string, activeColor?: string) =>
            createNativeCanvasFrame(
                expandNativeComposites(
                    [
                        {
                            type: 'glassTabs',
                            key: 'tabs',
                            props: { options, value, activeColor },
                        },
                    ],
                    new Map(),
                    vi.fn(),
                    palette,
                ).nodes,
                400,
                100,
            ).textLayers.map((layer) => layer.color);
        const foreground = palette['--canvas-ui-text-color'];
        const disabled = palette['--canvas-ui-tabs-disabled-color'];
        expect(colors('A')).toEqual([
            palette['--canvas-ui-tabs-active-color'],
            foreground,
            disabled,
        ]);
        expect(colors('B', '#abcdef')).toEqual([foreground, '#abcdef', disabled]);
        expect(colors('C', '#abcdef')).toEqual([foreground, foreground, disabled]);
    });

    it('renders glass tab icons above labels and regular tab icons beside labels', () => {
        const nodes = expandNativeComposites(
            [
                {
                    type: 'glassTabs',
                    key: 'glass',
                    props: {
                        width: 200,
                        value: 'a',
                        activeColor: '#abcdef',
                        options: [
                            { label: 'A', value: 'a', icon: 'home' },
                            { label: 'B', value: 'b', icon: 'user', disabled: true },
                        ],
                    },
                },
                {
                    type: 'tabs',
                    key: 'tabs',
                    props: { x: 10, y: 50, width: 200, height: 100 },
                    children: [
                        { type: 'tabItem', key: 'a', props: { id: 'a', title: 'A', icon: 'home' } },
                        { type: 'tabItem', key: 'b', props: { id: 'b', title: 'B' } },
                    ],
                },
            ],
            new Map(),
            vi.fn(),
        ).nodes;
        const icon = (key: string) => nodes.find((node) => node.key === key)?.props;
        expect(icon('glass:icon:a')).toMatchObject({
            name: 'home',
            x: 42,
            y: 7,
            size: 16,
            color: '#abcdef',
        });
        expect(icon('glass:icon:b')?.color).toBe(
            nativePalette()['--canvas-ui-tabs-disabled-color'],
        );
        expect(icon('tabs:icon:a')).toMatchObject({ name: 'home', x: 10, y: 62, size: 16 });
        const frame = createNativeCanvasFrame(nodes, 300, 180);
        expect(frame.textLayers.find((layer) => layer.key === 'glass:tab:a')?.textOffsetY).toBe(9);
        expect(frame.textLayers.find((layer) => layer.key === 'tabs:tab:a')).toMatchObject({
            x: 42,
            width: 60,
        });
        expect(frame.buttons.map((button) => button.label)).toEqual(['A', 'B', 'A', 'B']);
        expect(frame.choiceLabels).toContainEqual({ key: '["A",14]', text: 'A', fontSize: 14 });
        const iconOnly = nodes.filter((node) => node.key === 'tabs:icon:a');
        const narrow = createNativeCanvasFrame(
            iconOnly,
            300,
            180,
            null,
            {},
            {},
            {},
            {
                '["A",14]': 20,
            },
        );
        const wide = createNativeCanvasFrame(
            iconOnly,
            300,
            180,
            null,
            {},
            {},
            {},
            {
                '["A",14]': 40,
            },
        );
        expect(narrow.vertices[0] - wide.vertices[0]).toBeCloseTo(20 / 300);
    });

    it('keeps GlassTabs controlled and default selections distinct', () => {
        const update = vi.fn();
        const onChange = vi.fn();
        const render = (props: Record<string, unknown>) =>
            createNativeCanvasFrame(
                expandNativeComposites(
                    [
                        {
                            type: 'glassTabs',
                            key: 'tabs',
                            props: { options: ['A', 'B'], onChange, ...props },
                        },
                    ],
                    new Map(),
                    update,
                ).nodes,
                300,
                100,
            );
        const initial = render({ defaultValue: 'A' });
        expect(initial.buttons.map((button) => button.checked)).toEqual([true, false]);
        initial.buttons[1].onClick?.();
        expect(update).toHaveBeenCalledWith('tabs', { selected: 'B' });
        update.mockClear();
        const controlled = render({ value: 'A', defaultValue: 'B' });
        controlled.buttons[1].onClick?.();
        expect(update).not.toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledWith('B');
        expect(render({ value: 'missing' }).buttons.map((button) => button.checked)).toEqual([
            false,
            false,
        ]);
    });

    it('tracks a GlassTabs drag in local coordinates and clips invalid drops', () => {
        const nodes = expandNativeComposites(
            [
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: { x: 10, y: 20, width: 180, options: ['A', 'B', 'C'] },
                    transform: [2, 0, 0, 2, 0, 0],
                },
            ],
            new Map(),
            vi.fn(),
        ).nodes;
        const button = createNativeCanvasFrame(nodes, 400, 200).buttons[0];
        const drag = startNativeGlassTabsDrag(button, 40, 40, 80, 80, '1');
        expect(drag).not.toBeNull();
        if (!drag) throw new Error('Expected a GlassTabs drag.');
        expect(nativeGlassTabsDragPoint(drag, 260, 80)).toEqual({ x: 130, y: 40 });
        expect(nativeGlassTabsDragPosition(drag, 130)).toBe(1.5);
        expect(nativeGlassTabsDragPosition(drag, -100)).toBe(0);
        expect(nativeGlassTabsDragPosition(drag, 500)).toBe(2);
        expect(nativeGlassTabsDropIndex(drag, 130, 40)).toBe(2);
        expect(nativeGlassTabsDropIndex(drag, 190, 40)).toBeUndefined();
        expect(nativeGlassTabsDropIndex(drag, 130, 70)).toBeUndefined();
        const clipped = {
            ...drag,
            button: { ...button, clip: { x: 0, y: 0, width: 100, height: 100 } },
        };
        expect(nativeGlassTabsDropIndex(clipped, 130, 40)).toBeUndefined();
        expect(
            startNativeGlassTabsDrag({ ...button, disabled: true }, 40, 40, 80, 80, '1'),
        ).toBeNull();
    });

    it('moves the GlassTabs lens directly during a drag and springs back afterwards', () => {
        const roots: NativeCanvasNode[] = [
            {
                type: 'glassTabs',
                key: 'tabs',
                props: { width: 180, options: ['A', 'B', 'C'], defaultValue: 'A' },
            },
        ];
        const frame = (state: CompositeState) =>
            createNativeCanvasFrame(
                expandNativeComposites(roots, new Map([['tabs', state]]), vi.fn()).nodes,
                300,
                100,
            );
        const initial = frame({});
        const dragging = frame({ dragPosition: 1.5 });
        const springs: LensSprings = new Map();
        advanceLenses(initial, springs, 0);
        expect(dragging.lenses?.[0]).toMatchObject({ target: 1.5, dragging: true });
        expect(advanceLenses(dragging, springs, 1 / 60)).toBe(dragging);
        expect(springs.get('tabs:lens')?.value).toBe(1.5);
        expect(advanceLenses(initial, springs, 1 / 60)).not.toBe(initial);
        expect(springs.get('tabs:lens')?.value).toBeLessThan(1.5);
    });

    it('matches Tabs initial and controlled selection when an item is disabled or absent', () => {
        const nodes = (props: Record<string, unknown> = {}) =>
            expandNativeComposites(
                [
                    {
                        type: 'tabs',
                        key: 'tabs',
                        props: { width: 200, height: 100, ...props },
                        children: [
                            {
                                type: 'tabItem',
                                key: 'a',
                                props: { id: 'a', title: 'A', disabled: true },
                            },
                            { type: 'tabItem', key: 'b', props: { id: 'b', title: 'B' } },
                        ],
                    },
                ],
                new Map(),
                vi.fn(),
            ).nodes;
        const selected = (list: ReturnType<typeof nodes>) =>
            list.find((node) => node.key.endsWith(':indicator'))?.props.x;
        expect(selected(nodes())).toBe(0);
        expect(selected(nodes({ activeKey: 'missing' }))).toBeUndefined();
        const indicator = nodes({ activeKey: 'b', indicatorWidth: 40 }).find((node) =>
            node.key.endsWith(':indicator'),
        );
        expect(indicator?.props).toMatchObject({ x: 130, width: 40 });
    });

    it('limits initially expanded Collapse items in accordion mode', () => {
        const nodes = expandNativeComposites(
            [
                {
                    type: 'collapse',
                    key: 'collapse',
                    props: { width: 200, accordion: true, defaultActiveKeys: ['a', 'b'] },
                    children: [
                        {
                            type: 'collapseItem',
                            key: 'a',
                            props: { id: 'a', title: 'A', height: 60 },
                        },
                        {
                            type: 'collapseItem',
                            key: 'b',
                            props: { id: 'b', title: 'B', height: 60 },
                        },
                    ],
                },
            ],
            new Map(),
            vi.fn(),
        ).nodes;
        expect(nodes.find((node) => node.key.endsWith(':header:a'))?.props.text).toBe('A');
        expect(nodes.find((node) => node.key.endsWith(':header:b'))?.props.text).toBe('B');
        expect(nodes.find((node) => node.key.endsWith(':marker:a'))?.props.text).toBe('▾');
        expect(nodes.find((node) => node.key.endsWith(':marker:b'))?.props.text).toBe('▸');
    });

    it('draws icon strokes from the shared path instead of displaying the icon name', () => {
        const frame = createNativeCanvasFrame(
            [{ type: 'icon', key: 'icon', props: { name: 'heart', size: 28, color: '#e74c3c' } }],
            100,
            100,
        );
        expect(frame.vertexCount).toBeGreaterThan(6);
        expect(frame.vertices[2]).toBeCloseTo(0xe7 / 255);
        expect(frame.textLayers).toEqual([]);
    });

    it('renders solid icons with transparent cutouts and preserves line-only glyphs', () => {
        const heart = nativeSolidIcon('heart', 24, 2);
        const pin = nativeSolidIcon('mapPin', 24, 2);
        const covers = (rects: NonNullable<typeof heart>['rects'], x: number, y: number) =>
            rects.some(
                (rect) =>
                    x >= rect.x &&
                    x <= rect.x + rect.width &&
                    y >= rect.y &&
                    y < rect.y + rect.height,
            );
        expect(heart && covers(heart.rects, 12, 12)).toBe(true);
        expect(pin && covers(pin.rects, 12, 5)).toBe(true);
        expect(pin && covers(pin.rects, 12, 9)).toBe(false);
        expect(nativeSolidIcon('close', 24, 2)).toBeUndefined();
        for (const name of ICON_NAMES) {
            expect(() =>
                createNativeCanvasFrame(
                    [{ type: 'icon', key: name, props: { name, variant: 'solid' } }],
                    100,
                    100,
                ),
            ).not.toThrow();
        }
    });

    it('validates icon variants and keeps solid icons clickable', () => {
        const onClick = vi.fn();
        const frame = createNativeCanvasFrame(
            [{ type: 'icon', key: 'heart', props: { name: 'heart', variant: 'solid', onClick } }],
            100,
            100,
        );
        expect(frame.vertexCount).toBeGreaterThan(6);
        hitTestNativeButton(frame.buttons, 12, 12)?.onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'icon', key: 'heart', props: { name: 'heart', variant: 'invalid' } }],
                100,
                100,
            ),
        ).toThrow('variant');
    });

    it('adds antialiasing margins to icons without changing their opacity', () => {
        const solid = createNativeCanvasFrame(
            [
                {
                    type: 'icon',
                    key: 'pin',
                    props: { name: 'mapPin', variant: 'solid', color: '#ff000080' },
                },
            ],
            100,
            100,
        );
        expect(solid.vertices[5]).toBeCloseTo(128 / 255);
        expect(solid.vertices[6]).toBeLessThan(0);
        expect(solid.vertices[10]).toBe(-1);
        const outline = createNativeCanvasFrame(
            [{ type: 'icon', key: 'close', props: { name: 'close' } }],
            100,
            100,
        );
        expect(outline.vertices[6]).toBeLessThan(0);
        expect(outline.vertices[7]).toBeLessThan(0);
        expect(outline.vertices[10]).toBeGreaterThan(0);
    });

    it('retains hidden inputs and offsets nested panels while switching tabs', () => {
        const states = new Map<string, CompositeState>();
        const roots = compileChildren(
            React.createElement(
                Tabs,
                { x: 10, y: 12, width: 300, height: 180, headerHeight: 32 },
                React.createElement(
                    TabItem,
                    { id: 'a', title: 'A' },
                    React.createElement(Input, { y: 3 }),
                ),
                React.createElement(
                    TabItem,
                    { id: 'b', title: 'B' },
                    React.createElement(
                        Collapse,
                        { width: 300, defaultActiveKeys: ['c'], accordion: true },
                        React.createElement(
                            CollapseItem,
                            { id: 'c', title: 'C', height: 50 },
                            React.createElement(Input, { y: 5 }),
                        ),
                        React.createElement(
                            CollapseItem,
                            { id: 'd', title: 'D' },
                            React.createElement(Button, { text: 'Inside' }),
                        ),
                    ),
                ),
                React.createElement(TabItem, { id: 'e', title: 'E', disabled: true }),
            ),
        );
        const palette = nativePalette({ mode: 'dark', color: 'purple' });
        const render = () =>
            createNativeCanvasFrame(
                expandNativeComposites(
                    roots,
                    states,
                    (key, state) => states.set(key, state),
                    palette,
                ).nodes,
                340,
                300,
            );
        const initial = render();
        expect(initial.inputs).toMatchObject([
            { y: 47, hidden: false },
            { y: 89, hidden: true },
        ]);
        expect(initial.textLayers[0].color).toBe(palette['--canvas-ui-tabs-active-color']);
        expect(hitTestNativeButton(initial.buttons, 250, 18)).toBeNull();
        hitTestNativeButton(initial.buttons, 160, 18)?.onClick?.();
        const second = render();
        expect(second.inputs).toMatchObject([{ hidden: true }, { hidden: false }]);
        hitTestNativeButton(second.buttons, 30, 140)?.onClick?.();
        expect(hitTestNativeButton(render().buttons, 30, 130)).toMatchObject({
            label: 'Inside',
            y: 124,
        });
    });

    it('wraps carousel arrows and autoplay without overriding a controlled index', () => {
        const onChange = vi.fn();
        const update = vi.fn();
        const roots = compileChildren(
            React.createElement(
                Carousel,
                { width: 200, height: 100, activeIndex: 1, autoplay: true, onChange },
                React.createElement(CarouselItem, {}, React.createElement(Text, { text: 'One' })),
                React.createElement(CarouselItem, {}, React.createElement(Text, { text: 'Two' })),
            ),
        );
        const { nodes, autoplay } = expandNativeComposites(roots, new Map(), update);
        const frame = createNativeCanvasFrame(nodes, 200, 100);
        expect(frame.textLayers[0].text).toBe('Two');
        hitTestNativeButton(frame.buttons, 178, 50)?.onClick?.();
        autoplay[0].next();
        expect(onChange.mock.calls).toEqual([[0], [0]]);
        expect(update).not.toHaveBeenCalled();
    });

    it('expands nested menu rows and forwards the selected item', () => {
        const onSelect = vi.fn();
        const leaf = { key: 'leaf', label: 'Leaf' };
        const roots = compileChildren(
            React.createElement(Menu, {
                items: [{ key: 'parent', label: 'Parent', children: [leaf] }],
                onSelect,
            }),
        );
        const states = new Map<string, CompositeState>();
        const render = () =>
            createNativeCanvasFrame(
                expandNativeComposites(roots, states, (key, state) => states.set(key, state)).nodes,
                300,
                200,
            );
        const first = render();
        expect(first.buttons).toHaveLength(1);
        first.buttons[0].onClick?.();
        hitTestNativeButton(render().buttons, 50, 49)?.onClick?.();
        expect(onSelect).toHaveBeenCalledWith('leaf', leaf);
    });

    it('lowers native menu labels slightly when an icon is present', () => {
        const roots = compileChildren(
            React.createElement(Menu, {
                items: [
                    { key: 'with-icon', label: 'With icon', icon: 'home' },
                    { key: 'without-icon', label: 'Without icon' },
                ],
            }),
        );
        const nodes = expandNativeComposites(roots, new Map(), vi.fn()).nodes;
        const frame = createNativeCanvasFrame(nodes, 300, 200);

        expect(frame.textLayers.find((layer) => layer.text === 'With icon')?.textOffsetY).toBe(1);
        expect(
            frame.textLayers.find((layer) => layer.text === 'Without icon')?.textOffsetY,
        ).toBeUndefined();
    });

    it('uses the menu palette in native composites while preserving explicit colors', () => {
        const theme = { mode: 'dark', color: 'green' } as const;
        const palette = nativePalette(theme);
        const lightPalette = nativePalette({ mode: 'light', color: 'green' });
        const bluePalette = nativePalette({ mode: 'dark', color: 'blue' });
        expect(palette['--canvas-ui-menu-background']).not.toBe(
            lightPalette['--canvas-ui-menu-background'],
        );
        expect(palette['--canvas-ui-menu-selected']).not.toBe(
            bluePalette['--canvas-ui-menu-selected'],
        );
        expect(palette['--canvas-ui-menu-selected-background']).not.toBe(
            bluePalette['--canvas-ui-menu-selected-background'],
        );
        const items = [
            { key: 'selected', label: 'Selected' },
            { key: 'normal', label: 'Normal' },
            { key: 'disabled', label: 'Disabled', disabled: true },
        ];
        const render = (props: React.ComponentProps<typeof Menu>) =>
            expandNativeComposites(
                compileChildren(React.createElement(Menu, props)),
                new Map(),
                vi.fn(),
                palette,
            ).nodes;
        const themed = render({ items, selectedKey: 'selected' });
        const find = (nodes: typeof themed, suffix: string) =>
            nodes.find((node) => node.key.endsWith(suffix))?.props;
        expect(find(themed, ':background')?.color).toBe(palette['--canvas-ui-menu-background']);
        expect(find(themed, ':border')?.color).toBe(palette['--canvas-ui-menu-border']);
        expect(find(themed, ':row:selected')).toMatchObject({
            fontColor: palette['--canvas-ui-menu-selected'],
            backgroundColor: palette['--canvas-ui-menu-selected-background'],
            pressedBackgroundColor: palette['--canvas-ui-menu-hover-background'],
        });
        expect(find(themed, ':row:normal')?.fontColor).toBe(palette['--canvas-ui-menu-color']);
        expect(find(themed, ':row:disabled')?.fontColor).toBe(palette['--canvas-ui-menu-disabled']);
        const custom = render({
            items,
            selectedKey: 'selected',
            backgroundColor: '#010101',
            textColor: '#020202',
            selectedColor: '#030303',
            selectedBackgroundColor: '#040404',
            hoverBackgroundColor: '#050505',
            disabledColor: '#060606',
            borderColor: '#070707',
        });
        expect(find(custom, ':background')?.color).toBe('#010101');
        expect(find(custom, ':border')?.color).toBe('#070707');
        expect(find(custom, ':row:selected')).toMatchObject({
            fontColor: '#030303',
            backgroundColor: '#040404',
            pressedBackgroundColor: '#050505',
        });
        expect(find(custom, ':row:normal')?.fontColor).toBe('#020202');
        expect(find(custom, ':row:disabled')?.fontColor).toBe('#060606');
    });

    it('limits damage to changed geometry including removed pixels at device scale', () => {
        const rect = (x: number): NativeCanvasNode => ({
            type: 'rect',
            key: String(x),
            props: { x, y: 4, width: 8, height: 8 },
        });
        const frame = (nodes: NativeCanvasNode[]) =>
            createNativeCanvasFrame(nodes, 64, 64).vertices;
        const before = frame([rect(8), rect(48)]);
        expect(nativeDamage(before, frame([rect(8), rect(48)]), 128, 128)).toBeNull();
        expect(nativeDamage(before, frame([rect(16), rect(48)]), 128, 128)).toEqual({
            x: 16,
            y: 8,
            width: 32,
            height: 16,
        });
        expect(nativeDamage(before, frame([rect(48)]), 128, 128)).toEqual({
            x: 16,
            y: 8,
            width: 16,
            height: 16,
        });
        expect(nativeDamage(frame([rect(80)]), frame([rect(100)]), 128, 128)).toBeNull();
        expect(nativeDamage(frame([rect(-20)]), frame([rect(-40)]), 128, 128)).toBeNull();
    });

    it('limits clip changes to affected component pixels instead of repainting the canvas', () => {
        const frame = (clip: NativeCanvasNode['clip'], extra = false) =>
            createNativeCanvasFrame(
                [
                    {
                        type: 'rect',
                        key: 'clipped',
                        props: { x: 10, y: 10, width: 40, height: 20 },
                        clip,
                    },
                    ...(extra
                        ? [
                              {
                                  type: 'rect' as const,
                                  key: 'inserted',
                                  props: { x: 60, y: 10, width: 10, height: 10 },
                              },
                          ]
                        : []),
                    {
                        type: 'switch',
                        key: 'distant',
                        props: { x: 150, y: 100 },
                    },
                ],
                200,
                150,
            );
        const before = frame({ x: 10, y: 10, width: 10, height: 20 });
        const after = frame({ x: 20, y: 10, width: 10, height: 20 });
        expect(nativeFrameDamage(before, after, 200, 150, 400, 300)).toEqual({
            x: 20,
            y: 20,
            width: 40,
            height: 40,
        });
        expect(nativeFrameDamage(before, before, 200, 150, 400, 300)).toBeNull();
        const unclipped = nativeFrameDamage(before, frame(undefined), 200, 150, 400, 300);
        expect(unclipped).toMatchObject({ x: 20, width: 80 });
        expect(unclipped!.y).toBeLessThanOrEqual(20);
        expect(unclipped!.y + unclipped!.height).toBeGreaterThanOrEqual(60);
        const inserted = nativeFrameDamage(
            before,
            frame(before.batches[0].clip, true),
            200,
            150,
            400,
            300,
        );
        expect(inserted).not.toBeNull();
        expect(inserted!.x + inserted!.width).toBeLessThan(160);
        expect(inserted!.y + inserted!.height).toBeLessThan(100);
    });

    it('skips clip changes that cannot affect visible pixels', () => {
        const frame = (x: number) =>
            createNativeCanvasFrame(
                [
                    {
                        type: 'progress',
                        key: 'progress',
                        props: { x: 10, y: 10, width: 40, height: 10, value: 50 },
                        clip: { x, y: 80, width: 10, height: 10 },
                    },
                ],
                100,
                100,
            );
        expect(nativeFrameDamage(frame(0), frame(20), 100, 100, 100, 100)).toBeNull();
    });

    it('limits geometry changes to their clips and skips clipped-out updates', () => {
        const frame = (color: string, clip: NativeCanvasNode['clip']) =>
            createNativeCanvasFrame(
                [
                    {
                        type: 'rect',
                        key: 'large',
                        props: { x: 0, y: 0, width: 400, height: 300, color },
                        clip,
                    },
                ],
                400,
                300,
            );
        const clip = { x: 20, y: 30, width: 40, height: 50 };
        expect(
            nativeFrameDamage(frame('#f00', clip), frame('#00f', clip), 400, 300, 400, 300),
        ).toEqual(clip);
        const outside = { x: 500, y: 500, width: 40, height: 50 };
        expect(
            nativeFrameDamage(frame('#f00', outside), frame('#00f', outside), 400, 300, 400, 300),
        ).toBeNull();
    });

    it('preserves unchanged clipped suffixes when a component is inserted', () => {
        const frame = (inserted: boolean) =>
            createNativeCanvasFrame(
                [
                    ...(inserted
                        ? [
                              {
                                  type: 'circle' as const,
                                  key: 'new',
                                  props: { x: 20, y: 20, radius: 5 },
                              },
                          ]
                        : []),
                    {
                        type: 'rect',
                        key: 'distant',
                        props: { x: 300, y: 200, width: 20, height: 20 },
                        clip: { x: 300, y: 200, width: 20, height: 20 },
                    },
                ],
                400,
                300,
            );
        const damage = nativeFrameDamage(frame(false), frame(true), 400, 300, 400, 300);
        expect(damage).not.toBeNull();
        expect(damage!.x + damage!.width).toBeLessThan(30);
        expect(damage!.y + damage!.height).toBeLessThan(30);
    });

    it.each([
        ['rect', { color: '#ff0000' }, { color: '#0000ff' }],
        ['circle', { color: '#ff0000' }, { color: '#0000ff' }],
        ['icon', { name: 'heart', color: '#ff0000' }, { name: 'heart', color: '#0000ff' }],
        ['button', { backgroundColor: '#ff0000' }, { backgroundColor: '#0000ff' }],
        ['glassButton', {}, { disabled: true }],
        [
            'glassCard',
            { width: 100, height: 50, backgroundColor: '#ffffff20' },
            { width: 100, height: 50, backgroundColor: '#ffffff80' },
        ],
        ['glassInput', { width: 100 }, { width: 120 }],
        ['alert', { title: 'Hello', type: 'info' }, { title: 'Hello', type: 'success' }],
        ['switch', { checked: false }, { checked: true }],
        ['glassSwitch', { checked: false }, { checked: true }],
        ['slider', { value: 20 }, { value: 80 }],
        ['glassSlider', { value: 20 }, { value: 80 }],
        ['progress', { value: 20 }, { value: 80 }],
        ['radio', { options: ['A', 'B'], value: 'A' }, { options: ['A', 'B'], value: 'B' }],
        ['glassRadio', { options: ['A', 'B'], value: 'A' }, { options: ['A', 'B'], value: 'B' }],
    ] satisfies Array<
        [NativeCanvasNode['type'], Record<string, unknown>, Record<string, unknown>]
    >)('tracks local WebGPU changes for %s', (type, before, after) => {
        const frame = (props: Record<string, unknown>) =>
            createNativeCanvasFrame(
                [{ type, key: 'control', props: { x: 80, y: 80, ...props } }],
                800,
                600,
            );
        const damage = nativeFrameDamage(frame(before), frame(after), 800, 600, 800, 600);
        expect(damage).not.toBeNull();
        expect(damage!.width * damage!.height).toBeLessThan(800 * 600 * 0.1);
    });

    it.each(['checkbox', 'glassCheckbox'] as const)(
        'updates %s check marks as native overlays without a WebGPU repaint',
        (type) => {
            const frame = (value: string[]) =>
                createNativeCanvasFrame(
                    [{ type, key: 'choice', props: { x: 80, y: 80, options: ['A'], value } }],
                    800,
                    600,
                );
            const before = frame([]);
            const after = frame(['A']);
            expect(nativeFrameDamage(before, after, 800, 600, 800, 600)).toBeNull();
            expect(after.textLayers.map((layer) => layer.text)).toContain('✓');
        },
    );

    it.each([
        ['text', 'textLayers', { text: 'Before' }, { text: 'After' }],
        ['input', 'inputs', { value: 'Before' }, { value: 'After' }],
        ['textarea', 'inputs', { value: 'Before' }, { value: 'After' }],
        ['inputNumber', 'inputs', { value: 1 }, { value: 2 }],
        [
            'dropdown',
            'dropdowns',
            { options: ['A', 'B'], value: 'A' },
            { options: ['A', 'B'], value: 'B' },
        ],
        ['datePicker', 'datePickers', { value: '2026-01-01' }, { value: '2026-01-02' }],
        [
            'image',
            'images',
            { src: 'first.png', width: 40, height: 40 },
            { src: 'second.png', width: 40, height: 40 },
        ],
    ] satisfies Array<
        [
            NativeCanvasNode['type'],
            'textLayers' | 'inputs' | 'dropdowns' | 'datePickers' | 'images',
            Record<string, unknown>,
            Record<string, unknown>,
        ]
    >)('%s updates its native overlay without repainting WebGPU', (type, layer, before, after) => {
        const frame = (props: Record<string, unknown>) =>
            createNativeCanvasFrame(
                [
                    { type: 'rect', key: 'background', props: { width: 400, height: 300 } },
                    { type, key: 'overlay', props: { x: 20, y: 20, ...props } },
                ],
                400,
                300,
            );
        const oldFrame = frame(before);
        const newFrame = frame(after);
        expect(newFrame[layer]).not.toEqual(oldFrame[layer]);
        expect(nativeFrameDamage(oldFrame, newFrame, 400, 300, 400, 300)).toBeNull();
    });

    it.each([
        [
            'tabs',
            {
                type: 'tabs',
                key: 'control',
                props: { x: 40, y: 40, width: 200, height: 150 },
                children: [
                    { type: 'tabItem', key: 'a', props: { id: 'a', title: 'A' } },
                    { type: 'tabItem', key: 'b', props: { id: 'b', title: 'B' } },
                ],
            },
            { selected: 'a' },
            { selected: 'b' },
        ],
        [
            'glassTabs',
            { type: 'glassTabs', key: 'control', props: { x: 40, y: 40, options: ['A', 'B'] } },
            { selected: 'A' },
            { selected: 'B' },
        ],
        [
            'collapse',
            {
                type: 'collapse',
                key: 'control',
                props: { x: 40, y: 40, width: 200 },
                children: [
                    {
                        type: 'collapseItem',
                        key: 'a',
                        props: { id: 'a', title: 'A', height: 60 },
                        children: [
                            { type: 'rect', key: 'content', props: { width: 80, height: 40 } },
                        ],
                    },
                ],
            },
            { keys: [] },
            { keys: ['a'] },
        ],
        [
            'carousel',
            {
                type: 'carousel',
                key: 'control',
                props: { x: 40, y: 40, width: 200, height: 100, autoplay: false },
                children: [
                    {
                        type: 'carouselItem',
                        key: 'a',
                        props: {},
                        children: [
                            {
                                type: 'rect',
                                key: 'red',
                                props: { width: 100, height: 60, color: '#f00' },
                            },
                        ],
                    },
                    {
                        type: 'carouselItem',
                        key: 'b',
                        props: {},
                        children: [
                            {
                                type: 'rect',
                                key: 'blue',
                                props: { width: 100, height: 60, color: '#00f' },
                            },
                        ],
                    },
                ],
            },
            { index: 0 },
            { index: 1 },
        ],
        [
            'menu',
            {
                type: 'menu',
                key: 'control',
                props: {
                    x: 40,
                    y: 40,
                    width: 200,
                    height: 120,
                    items: [
                        {
                            key: 'parent',
                            label: 'Parent',
                            children: [{ key: 'child', label: 'Child' }],
                        },
                    ],
                },
            },
            { keys: [] },
            { keys: ['parent'] },
        ],
    ] satisfies Array<[string, NativeCanvasNode, CompositeState, CompositeState]>)(
        'tracks %s composite updates through shared damage',
        (_name, node, before, after) => {
            const frame = (state: CompositeState) =>
                createNativeCanvasFrame(
                    expandNativeComposites(
                        [
                            node,
                            {
                                type: 'rect',
                                key: 'distant',
                                props: { x: 1000, y: 700, width: 40, height: 40 },
                                clip: { x: 1000, y: 700, width: 40, height: 40 },
                            },
                        ],
                        new Map([['control', state]]),
                        vi.fn(),
                    ).nodes,
                    1200,
                    900,
                );
            const damage = nativeFrameDamage(frame(before), frame(after), 1200, 900, 1200, 900);
            expect(damage).not.toBeNull();
            expect(damage!.x + damage!.width).toBeLessThan(400);
            expect(damage!.y + damage!.height).toBeLessThan(300);
        },
    );

    it('reuses unchanged GPU vertex ranges and uploads changed or appended quads', () => {
        const quad = 6 * FLOATS_PER_VERTEX;
        const previous = new Float32Array(quad * 4);
        const next = previous.slice();
        next[quad + 3] = 1;
        next[quad * 3 + 1] = 2;
        expect(nativeVertexUpdates(previous, next)).toEqual([
            { start: quad, end: quad * 2 },
            { start: quad * 3, end: quad * 4 },
        ]);
        const appended = new Float32Array(quad * 5);
        appended.set(previous);
        expect(nativeVertexUpdates(previous, appended)).toEqual([
            { start: quad * 4, end: quad * 5 },
        ]);
        expect(nativeVertexUpdates(null, next)).toEqual([{ start: 0, end: quad * 4 }]);
        expect(nativeVertexUpdates(previous, previous.slice(0, quad * 2))).toEqual([]);
    });

    it('rebuilds overlapping glass in paint order without touching a distant lens', () => {
        const nodes: NativeCanvasNode[] = [20, 60, 180].map((x) => ({
            type: 'glassButton',
            key: String(x),
            props: { x, y: 20, width: 48, height: 24 },
        }));
        const frame = createNativeCanvasFrame(nodes, 256, 128);
        const damage = { x: 100, y: 30, width: 1, height: 1 };
        expect(glassRegions(frame.vertices, 256, 128, damage).map((r) => r.first)).toEqual([0, 6]);
        expect(damage).toEqual({ x: 12, y: 12, width: 104, height: 40 });
    });

    it('uses all six vertices when finding the screen bounds of rotated glass', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'glassButton',
                    key: 'rotated',
                    props: { x: 20, y: 20, width: 40, height: 20 },
                },
            ],
            80,
            80,
        );
        const vertices = frame.vertices.slice();
        const angle = Math.PI / 4;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const screenX: number[] = [];
        const screenY: number[] = [];
        for (let i = 0; i < vertices.length; i += FLOATS_PER_VERTEX) {
            const x = ((vertices[i] + 1) * 80) / 2 - 40;
            const y = ((1 - vertices[i + 1]) * 80) / 2 - 30;
            const rotatedX = 40 + x * cos - y * sin;
            const rotatedY = 30 + x * sin + y * cos;
            screenX.push(rotatedX);
            screenY.push(rotatedY);
            vertices[i] = (rotatedX / 80) * 2 - 1;
            vertices[i + 1] = 1 - (rotatedY / 80) * 2;
        }
        const damage = { x: 40, y: 30, width: 1, height: 1 };
        const x = Math.max(0, Math.floor(Math.min(...screenX)));
        const y = Math.max(0, Math.floor(Math.min(...screenY)));
        const right = Math.min(80, Math.ceil(Math.max(...screenX)));
        const bottom = Math.min(80, Math.ceil(Math.max(...screenY)));

        const regions = glassRegions(vertices, 80, 80, damage);

        expect(regions).toHaveLength(1);
        expect(regions[0]).toMatchObject({ x, y, width: right - x, height: bottom - y });
        expect(damage).toEqual({ x, y, width: right - x, height: bottom - y });
    });

    it('moves only the glass thumb and settles on the latest switch value', () => {
        const springs: LensSprings = new Map();
        const render = (checked: boolean) =>
            createNativeCanvasFrame(
                [{ type: 'glassSwitch', key: 'switch', props: { x: 24, y: 16, checked } }],
                128,
                64,
            );
        const off = render(false);
        const on = render(true);
        advanceLenses(off, springs, 0);
        const moving = advanceLenses(on, springs, 1 / 60);
        const offset = on.lenses![0].offset;
        expect(moving.vertices.slice(0, offset)).toEqual(on.vertices.slice(0, offset));
        expect(moving.vertices[offset]).toBeGreaterThan(off.vertices[offset]);
        expect(moving.vertices[offset]).toBeLessThan(on.vertices[offset]);
        for (let i = 0; i < 90; i++) advanceLenses(off, springs, 1 / 60);
        expect(advanceLenses(off, springs, 1 / 60)).toBe(off);
    });

    it('moves and stretches a lens along its configured clip-space axis', () => {
        const springs: LensSprings = new Map();
        const off = createNativeCanvasFrame(
            [{ type: 'glassSwitch', key: 'switch', props: { x: 24, y: 16, checked: false } }],
            128,
            64,
        );
        const on = createNativeCanvasFrame(
            [{ type: 'glassSwitch', key: 'switch', props: { x: 24, y: 16, checked: true } }],
            128,
            64,
        );
        const lens = on.lenses![0] as (typeof on.lenses)[number] & {
            stepY: number;
            axisX: number;
            axisY: number;
        };
        lens.stepY = 0.1;
        lens.axisX = 0.01;
        lens.axisY = -0.02;
        advanceLenses(off, springs, 0);

        const moving = advanceLenses(on, springs, 1 / 60);
        const offset = lens.offset;
        const delta = springs.get('switch')!.value - lens.target;
        const stretch = 1 + Math.min(0.12, Math.abs(springs.get('switch')!.velocity) * 0.012);
        const localCenter = (on.vertices[offset + 6] + on.vertices[offset + 30]) / 2;
        const localOffset = on.vertices[offset + 6] - localCenter;

        expect(moving.vertices[offset]).toBeCloseTo(
            on.vertices[offset] + delta * lens.step + localOffset * (stretch - 1) * lens.axisX,
        );
        expect(moving.vertices[offset + 1]).toBeCloseTo(
            on.vertices[offset + 1] + delta * lens.stepY + localOffset * (stretch - 1) * lens.axisY,
        );
        expect(moving.vertices[offset + 8]).toBeCloseTo(on.vertices[offset + 8] * stretch);
    });

    it('uses accent themes for glass tracks and choice marks while preserving neutral surfaces', () => {
        const render = (node: NativeCanvasNode, color: 'green' | 'red', dark = false) =>
            createNativeCanvasFrame(
                applyNativeTheme([node], { color, mode: dark ? 'dark' : 'light' }),
                320,
                240,
            );
        const rgba = (frame: ReturnType<typeof render>, quad: number) =>
            Array.from(
                frame.vertices.slice(
                    quad * 6 * FLOATS_PER_VERTEX + 2,
                    quad * 6 * FLOATS_PER_VERTEX + 6,
                ),
            );
        const slider: NativeCanvasNode = {
            type: 'glassSlider',
            key: 'slider',
            props: { value: 60 },
        };
        const toggle: NativeCanvasNode = {
            type: 'glassSwitch',
            key: 'switch',
            props: { checked: true },
        };
        const radio: NativeCanvasNode = {
            type: 'glassRadio',
            key: 'radio',
            props: { options: ['A'], value: 'A' },
        };
        const checkbox: NativeCanvasNode = {
            type: 'glassCheckbox',
            key: 'checkbox',
            props: { options: ['A'], value: ['A'] },
        };
        for (const [node, quad] of [
            [slider, 1],
            [toggle, 0],
            [radio, 1],
        ] as const) {
            const green = rgba(render(node, 'green'), quad);
            const red = rgba(render(node, 'red'), quad);
            expect(green.slice(0, 3)).not.toEqual(red.slice(0, 3));
            expect(green[3]).toBeCloseTo(node === radio ? 1 : 0.6);
        }
        expect(
            render(checkbox, 'green').textLayers.find((layer) => layer.text === '✓')?.color,
        ).toBe('#389e0d');
        expect(render(checkbox, 'red').textLayers.find((layer) => layer.text === '✓')?.color).toBe(
            '#cf1322',
        );
        expect(
            render(checkbox, 'green', true).textLayers.find((layer) => layer.text === '✓')?.color,
        ).toBe('#4edd12');
        const disabled = { ...checkbox, props: { ...checkbox.props, disabled: true } };
        expect(
            render(disabled, 'green').textLayers.find((layer) => layer.text === '✓')?.color,
        ).toBe('#bfbfbf');
        expect(rgba(render(slider, 'green'), 0)).toEqual(rgba(render(slider, 'red'), 0));
        const off = { ...toggle, props: { checked: false } };
        expect(rgba(render(off, 'green'), 0)).toEqual(rgba(render(off, 'red'), 0));
    });

    it('builds rectangle and button vertices in pixel-to-clip coordinates', () => {
        const nodes: NativeCanvasNode[] = [
            {
                type: 'rect',
                key: 'panel',
                props: { x: 10, y: 20, width: 30, height: 40, color: '#369' },
            },
            { type: 'button', key: 'submit', props: { x: 50, y: 25, width: 80, text: 'Submit' } },
        ];

        const frame = createNativeCanvasFrame(nodes, 200, 100);

        expect(frame.vertexCount).toBe(12);
        [-0.9, 0.6, 0.2, 0.4, 0.6, 1].forEach((value, index) => {
            expect(frame.vertices[index]).toBeCloseTo(value);
        });
        expect(frame.buttons).toMatchObject([
            { key: 'submit', x: 50, y: 25, width: 80, height: 40 },
        ]);
        expect(frame.textLayers).toMatchObject([{ key: 'submit', text: 'Submit', button: true }]);
    });

    it('picks the topmost enabled button and excludes points outside its bounds', () => {
        const onClick = vi.fn();
        const frame = createNativeCanvasFrame(
            [
                { type: 'button', key: 'bottom', props: { x: 0, y: 0, width: 50, height: 50 } },
                {
                    type: 'button',
                    key: 'top',
                    props: { x: 10, y: 10, width: 30, height: 30, onClick },
                },
                {
                    type: 'button',
                    key: 'disabled',
                    props: { x: 10, y: 10, width: 30, height: 30, disabled: true },
                },
            ],
            100,
            100,
        );

        const hit = hitTestNativeButton(frame.buttons, 20, 20);
        expect(hit?.key).toBe('top');
        hit?.onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
        expect(hitTestNativeButton(frame.buttons, 41, 20)?.key).toBe('bottom');
        expect(hitTestNativeButton(frame.buttons, 51, 20)).toBeNull();
    });

    it('changes the button fill while pressed without changing its hit region', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'button', key: 'save', props: { x: 10, y: 10, width: 80, height: 40 } },
        ];
        const idle = createNativeCanvasFrame(nodes, 120, 80);
        const pressed = createNativeCanvasFrame(nodes, 120, 80, 'save');

        expect(Array.from(pressed.vertices.slice(2, 6))).not.toEqual(
            Array.from(idle.vertices.slice(2, 6)),
        );
        expect(hitTestNativeButton(pressed.buttons, 20, 20)?.key).toBe('save');
    });

    it('renders an interactive GlassButton with a glass shader flag and press feedback', () => {
        const onClick = vi.fn();
        const nodes: NativeCanvasNode[] = [
            {
                type: 'glassButton',
                key: 'glass',
                props: { x: 10, y: 10, width: 80, height: 40, text: 'Glass', onClick },
            },
        ];
        const idle = createNativeCanvasFrame(nodes, 120, 80);
        const pressed = createNativeCanvasFrame(nodes, 120, 80, 'glass');

        expect(idle.vertexCount).toBe(6);
        expect(idle.vertices[11]).toBe(1);
        expect(idle.textLayers).toMatchObject([
            { key: 'glass', text: 'Glass', button: true, fontWeight: '600', color: '#1e293b' },
        ]);
        expect(pressed.vertices[0]).toBeGreaterThan(idle.vertices[0]);
        expect(Array.from(pressed.vertices.slice(2, 6))).not.toEqual(
            Array.from(idle.vertices.slice(2, 6)),
        );
        const hit = hitTestNativeButton(pressed.buttons, 20, 20);
        hit?.onClick?.();
        expect(onClick).toHaveBeenCalledOnce();
    });

    it('creates a native input layer with logical sizing and hit bounds', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'input',
                    key: 'query',
                    props: { x: 10, y: 12, width: 180, defaultValue: 'hello', type: 'email' },
                },
            ],
            240,
            100,
        );

        expect(frame.inputs).toMatchObject([
            { key: 'query', x: 10, y: 12, width: 180, defaultValue: 'hello' },
        ]);
        expect(frame.inputs[0].height).toBeCloseTo(34.9);
        expect(isInsideNativeInput(frame.inputs, 20, 20)).toBe(true);
        expect(isInsideNativeInput(frame.inputs, 191, 20)).toBe(false);
    });

    it('creates numeric input layers without treating numeric callbacks as strings', () => {
        const onChange = vi.fn();
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'inputNumber',
                    key: 'amount',
                    props: { defaultValue: 1.5, min: 0, max: 2, step: 0.1, onChange },
                },
                { type: 'inputNumber', key: 'empty', props: { value: null } },
            ],
            300,
            100,
        );
        expect(frame.inputs[0].number).toMatchObject({
            defaultValue: 1.5,
            min: 0,
            max: 2,
            step: 0.1,
        });
        frame.inputs[0].number?.onChange?.(1.6);
        expect(onChange).toHaveBeenCalledWith(1.6);
        expect(frame.inputs[1].number?.value).toBeNull();
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'inputNumber', key: 'bad', props: { step: 0 } }],
                100,
                100,
            ),
        ).toThrow('InputNumber step must be positive');
    });

    it('preserves numeric drafts, clamps on blur, and steps with decimal precision', () => {
        const initial = nativeNumberState(1);
        expect(editNativeNumber(initial, '-')).toEqual({ value: 1, draft: '-' });
        expect(normalizeNativeNumber(editNativeNumber(initial, '-'), 0, 10)).toEqual(initial);
        expect(editNativeNumber(initial, '')).toEqual({ value: null, draft: '' });
        expect(normalizeNativeNumber(editNativeNumber(initial, '12.'), 0, 10)).toEqual({
            value: 10,
            draft: '10',
        });
        expect(stepNativeNumber(nativeNumberState(0.1), 0.1, 1, 0, 0.3)).toEqual({
            value: 0.2,
            draft: '0.2',
        });
        expect(stepNativeNumber(nativeNumberState(null), 1, -1, 0, 10).value).toBe(0);
    });

    it('draws and hit-tests controlled or uncontrolled switches', () => {
        const onChange = vi.fn();
        const nodes: NativeCanvasNode[] = [
            {
                type: 'switch',
                key: 'wifi',
                props: { x: 10, y: 12, defaultChecked: true, onChange },
            },
            { type: 'switch', key: 'locked', props: { x: 60, y: 12, checked: false } },
        ];
        const idle = createNativeCanvasFrame(nodes, 120, 60);
        const changed = createNativeCanvasFrame(nodes, 120, 60, null, {
            wifi: false,
            locked: true,
        });

        expect(idle.vertexCount).toBe(24);
        expect(idle.switches).toMatchObject([
            { key: 'wifi', checked: true, controlled: false },
            { key: 'locked', checked: false, controlled: true },
        ]);
        expect(changed.switches).toMatchObject([
            { key: 'wifi', checked: false },
            { key: 'locked', checked: false },
        ]);
        const hit = hitTestNativeSwitch(idle.switches, 20, 20);
        expect(hit?.key).toBe('wifi');
        hit?.onChange?.(!hit.checked);
        expect(onChange).toHaveBeenCalledExactlyOnceWith(false);
        expect(hitTestNativeSwitch(idle.switches, 20, 20)?.key).toBe('wifi');
    });

    it('shares switch interaction with GlassSwitch and respects disabled state', () => {
        const onChange = vi.fn();
        const frame = createNativeCanvasFrame(
            [
                { type: 'glassSwitch', key: 'glass', props: { x: 10, y: 10, onChange } },
                { type: 'glassSwitch', key: 'disabled', props: { x: 60, disabled: true } },
            ],
            120,
            60,
            null,
            { glass: true },
        );
        const hit = hitTestNativeSwitch(frame.switches, 20, 20);
        expect(hit).toMatchObject({ checked: true, controlled: false });
        hit?.onChange?.(!hit.checked);
        expect(onChange).toHaveBeenCalledWith(false);
        expect(hitTestNativeSwitch(frame.switches, 70, 10)).toBeNull();
    });

    it('renders individually hit-testable choices with controlled and disabled options', () => {
        const nodes: NativeCanvasNode[] = [
            {
                type: 'radio',
                key: 'size',
                props: {
                    x: 10,
                    y: 20,
                    options: ['Small', { label: 'Large', value: 'L', disabled: true }, 'Other'],
                    value: 'Small',
                },
            },
            {
                type: 'glassCheckbox',
                key: 'channels',
                props: {
                    x: 10,
                    y: 70,
                    direction: 'vertical',
                    options: ['Email', 'SMS'],
                    defaultValue: ['Email'],
                },
            },
        ];
        const frame = createNativeCanvasFrame(
            nodes,
            400,
            200,
            null,
            {},
            {},
            {
                size: 'Other',
                channels: ['SMS'],
            },
        );
        const [small, disabled, other, email, sms] = frame.choices;
        expect(small).toMatchObject({ kind: 'radio', selected: 'Small', controlled: true });
        expect(disabled.disabled).toBe(true);
        expect(hitTestNativeChoice(frame.choices, disabled.x + 1, disabled.y + 1)).toBeNull();
        expect(hitTestNativeChoice(frame.choices, other.x + 1, other.y + 1)?.option.value).toBe(
            'Other',
        );
        expect(
            hitTestNativeChoice(frame.choices, small.x + small.width + 2, small.y + 1),
        ).toBeNull();
        expect(email).toMatchObject({ kind: 'checkbox', selected: ['SMS'], controlled: false });
        expect(sms.y).toBe(email.y + 40);
        expect(frame.textLayers.map((layer) => layer.text)).toEqual([
            'Small',
            'Large',
            'Other',
            'Email',
            '✓',
            'SMS',
        ]);
        expect(frame.vertices.some((value, index) => index % 12 === 11 && value === 1)).toBe(true);
    });

    it('honors choice themes and rejects invalid selection types', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'glassRadio', key: 'glass', props: { options: ['A'], value: 'A' } },
            { type: 'checkbox', key: 'normal', props: { options: ['B'], disabled: true } },
        ];
        const themed = applyNativeTheme(nodes, { mode: 'dark', color: 'green' });
        expect(themed[0].props._glassActiveColor).toBe('#4edd12');
        expect(themed[1].props.activeColor).toBe('#4edd12');
        const frame = createNativeCanvasFrame(themed, 200, 80);
        expect(frame.choices[1].disabled).toBe(true);
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'checkbox', key: 'bad', props: { options: ['A'], value: 'A' } }],
                100,
                100,
            ),
        ).toThrow('checkbox value has an invalid type');
    });

    it('uses native text measurements for choice positions and hit regions', () => {
        const nodes: NativeCanvasNode[] = [
            { type: 'radio', key: 'r', props: { options: ['WWW', 'Next'] } },
        ];
        const frame = createNativeCanvasFrame(
            nodes,
            300,
            100,
            null,
            {},
            {},
            {},
            {
                [JSON.stringify(['WWW', 14])]: 60,
            },
        );
        expect(frame.choices[0].width).toBe(85);
        expect(frame.choices[1].x).toBe(97);
        expect(frame.choiceLabels).toMatchObject([{ text: 'WWW' }, { text: 'Next' }]);
        expect(hitTestNativeChoice(frame.choices, 80, 10)?.option.value).toBe('WWW');
    });

    it('supports controlled and uncontrolled sliders with shared stepped hit testing', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'slider',
                    key: 'normal',
                    props: {
                        x: 10,
                        y: 10,
                        width: 116,
                        height: 32,
                        min: 10,
                        max: 30,
                        step: 5,
                        defaultValue: 15,
                    },
                },
                {
                    type: 'glassSlider',
                    key: 'glass',
                    props: { x: 10, y: 50, width: 116, value: 40 },
                },
                { type: 'slider', key: 'disabled', props: { x: 10, y: 90, disabled: true } },
            ],
            200,
            140,
            null,
            {},
            { normal: 20, glass: 70 },
        );
        const normal = hitTestNativeSlider(frame.sliders, 50, 20);
        expect(normal).toMatchObject({ value: 20, controlled: false });
        expect(normal && nativeSliderValueAt(normal, -100)).toBe(10);
        expect(normal && nativeSliderValueAt(normal, 68)).toBe(20);
        expect(normal && nativeSliderValueAt(normal, 500)).toBe(30);
        expect(hitTestNativeSlider(frame.sliders, 50, 60)).toMatchObject({
            value: 40,
            controlled: true,
        });
        expect(hitTestNativeSlider(frame.sliders, 50, 100)).toBeNull();
    });

    it('creates a multiline textarea with enough height for its rows', () => {
        const frame = createNativeCanvasFrame(
            [{ type: 'textarea', key: 'notes', props: { rows: 3, readOnly: true } }],
            250,
            100,
        );
        expect(frame.inputs[0]).toMatchObject({ multiline: true, readOnly: true });
        expect(frame.inputs[0].height).toBeCloseTo(72.7);
    });

    it('rejects unsupported paint colors and skips drawing for a zero-sized surface', () => {
        expect(() =>
            createNativeCanvasFrame(
                [{ type: 'rect', key: 'bad', props: { color: 'rebeccapurple' } }],
                100,
                100,
            ),
        ).toThrow('Unsupported React Native WebGPU color');
        expect(createNativeCanvasFrame([], 0, 100)).toMatchObject({
            vertexCount: 0,
            textLayers: [],
        });
    });
});
