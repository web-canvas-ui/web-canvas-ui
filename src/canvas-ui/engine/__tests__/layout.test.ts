import { describe, expect, it } from 'vitest';
import { SceneNode } from '../../scene';
import type { VNode } from '../../types';
import { canvasFont, TEXT_LINE_HEIGHT, measureTextWidth } from '../../components/draw-utils';
import { prepare, activeCollapseKeys, layoutCollapseNodes } from '../layout';
import { EngineState } from '../state';
import { controlSize } from '../nodes';
import type { EngineCore, TextControlDescription } from '../state';

// --- fixtures ---------------------------------------------------------------

function makeCore(canvasWidth = 400, canvasHeight = 200, pixelRatio = 1): EngineCore {
    // prepare only reads context.canvas dims + pixelRatio (for dialog centring).
    return {
        pixelRatio,
        context: { canvas: { width: canvasWidth, height: canvasHeight } },
    } as unknown as EngineCore;
}

function vnode(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
    key: string | null = null,
): VNode {
    return { type, key, props, children };
}

// --- passthrough & transform ------------------------------------------------

describe('prepare · passthrough', () => {
    it.each(['switch', 'glassSwitch'] as const)(
        'supports explicit width and height on %s',
        (type) => {
            const out = prepare(
                makeCore(),
                new EngineState(),
                [vnode(type, { width: 72, height: 40 })],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            );
            expect(out[0].props).toMatchObject({ width: 72, height: 40 });
        },
    );

    it.each(['radio', 'glassRadio', 'checkbox', 'glassCheckbox'] as const)(
        'rejects removed dimensions on %s',
        (type) => {
            for (const key of ['width', 'height', 'size']) {
                expect(() =>
                    prepare(
                        makeCore(),
                        new EngineState(),
                        [vnode(type, { [key]: key === 'size' ? { width: 40 } : 40 })],
                        [1, 0, 0, 1, 0, 0],
                        true,
                        'root',
                        [],
                    ),
                ).toThrow(`${type} does not support ${key}; use scaleX/scaleY.`);
            }
        },
    );

    it('records effective user visibility on plain nodes', () => {
        const state = new EngineState();
        const out = prepare(
            makeCore(),
            state,
            [vnode('rect', { x: 5 }, [], 'r')],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );
        expect(out[0].type).toBe('rect');
        expect(out[0].props._userVisible).toBe(true);
    });

    it('honours visible:false when deriving _userVisible', () => {
        const state = new EngineState();
        const out = prepare(
            makeCore(),
            state,
            [vnode('rect', { visible: false }, [], 'r')],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );
        expect(out[0].props._userVisible).toBe(false);
    });
});

// --- text controls ----------------------------------------------------------

describe('prepare · text controls', () => {
    it('composes scaled input overlays with ancestor transforms', () => {
        const descriptions: TextControlDescription[] = [];
        prepare(
            makeCore(),
            new EngineState(),
            [
                vnode('group', { x: 20, y: 30, scaleX: 2, scaleY: 3 }, [
                    vnode('input', { x: 10, y: 5, scaleX: 0.5, scaleY: 2 }),
                ]),
            ],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            descriptions,
        );
        expect(descriptions[0].layout.transform).toEqual([1, 0, 0, 6, 40, 45]);
    });

    it('emits a description whose layout transform includes ancestor offsets', () => {
        const state = new EngineState();
        const descriptions: TextControlDescription[] = [];
        const tree = [
            vnode('group', { x: 50, y: 0 }, [vnode('input', { x: 10, y: 10 }, [], 'i0')], 'g1'),
        ];
        prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', descriptions);

        expect(descriptions).toHaveLength(1);
        expect(descriptions[0].id).toBe('input:root/kg1/ki0');
        // group translate(50,0) ∘ input translate(10,10) → [.., 60, 10].
        expect(descriptions[0].layout.transform).toEqual([1, 0, 0, 1, 60, 10]);
        expect(descriptions[0].layout.width).toBe(200);
        expect(descriptions[0].layout.height).toBeCloseTo(34.9);
    });

    it('uses padding and rows consistently for overlays and hit testing', () => {
        const descriptions: TextControlDescription[] = [];
        const input = vnode('input', { fontSize: 20, padding: 5, height: 300 });
        const textarea = vnode('textarea', { fontSize: 20, padding: 5, rows: 3, height: 300 });
        const defaultTextarea = vnode('textarea', { fontSize: 20, padding: 5 });
        prepare(
            makeCore(),
            new EngineState(),
            [input, textarea, defaultTextarea],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            descriptions,
        );
        expect(descriptions.map((item) => item.layout.height)).toEqual([37, 91, 91]);
        expect(controlSize(new SceneNode('input', input.props)).height).toBe(37);
        expect(controlSize(new SceneNode('textarea', textarea.props)).height).toBe(91);
        expect(controlSize(new SceneNode('textarea', defaultTextarea.props)).height).toBe(91);
        expect(() =>
            prepare(
                makeCore(),
                new EngineState(),
                [vnode('textarea', { rows: 0 })],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            ),
        ).toThrow('Textarea rows must be a positive integer.');
        expect(() =>
            prepare(
                makeCore(),
                new EngineState(),
                [vnode('input', { padding: -1 })],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            ),
        ).toThrow('Input padding must be a non-negative finite number.');
    });

    it('flags controlled vs uncontrolled inputs', () => {
        const state = new EngineState();
        const out = prepare(
            makeCore(),
            state,
            [vnode('input', { value: 'x' }, [], 'i')],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );
        expect(out[0].props._controlledValue).toBe(true);
        expect(out[0].props._canvasInputId).toBe('input:root/ki');
    });
});

// --- text metrics -----------------------------------------------------------

describe('prepare · text metrics', () => {
    it('measures the wrapped box instead of assuming one line', () => {
        const state = new EngineState();
        const long = 'a'.repeat(40);
        const out = prepare(
            makeCore(),
            state,
            [
                vnode('text', { text: long, width: 40, fontSize: 10 }, [], 't1'),
                vnode('text', { text: long, width: 40, fontSize: 10, maxLines: 2 }, [], 't2'),
            ],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );

        const wrapped = out[0].props._textHeight as number;
        const clamped = out[1].props._textHeight as number;
        // Clamping cuts lines, so the same paragraph must report a shorter box.
        expect(clamped).toBeLessThan(wrapped);
        expect(clamped).toBeCloseTo(2 * 10 * TEXT_LINE_HEIGHT);
        expect(out[0].props._textWidth).toBe(40);
    });

    it('sizes the box to the painted line when no width is declared', () => {
        const state = new EngineState();
        const out = prepare(
            makeCore(),
            state,
            [vnode('text', { text: 'abc', fontSize: 10 }, [], 't')],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );

        expect(out[0].props._textWidth).toBe(measureTextWidth('abc', canvasFont(10)));
        expect(out[0].props._textHeight).toBeCloseTo(10 * TEXT_LINE_HEIGHT);
    });
});

// --- grid -------------------------------------------------------------------

describe('prepare · grid', () => {
    it('defaults the cell height for placement and spanning children', () => {
        const out = prepare(
            makeCore(),
            new EngineState(),
            [
                vnode('grid', { columns: 1, width: 100 }, [
                    vnode('gridItem', { rowSpan: 2 }),
                    vnode('gridItem'),
                ]),
            ],
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );
        expect(out[0].props._gridContentHeight).toBe(150);
        expect(out[0].children[0].props._availableHeight).toBe(100);
        expect(out[0].children[1].props.y).toBe(100);
    });

    it('lays children into columns and records scroll metrics', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'grid',
                { columns: 2, cellHeight: 50, gap: 0, width: 200 },
                [vnode('gridItem', {}, [], 'a'), vnode('gridItem', {}, [], 'b')],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].props._gridWidth).toBe(200);
        expect(out[0].props._gridContentHeight).toBe(50);
        expect(out[0].props._scrollTop).toBe(0);
        expect(out[0].children[1].props.x).toBe(100);
        expect(state.gridScrollPositions.get('root/kg')).toBe(0);
    });

    it('preserves an existing scroll position', () => {
        const state = new EngineState();
        state.gridScrollPositions.set('root/kg', 20);
        const tree = [
            vnode(
                'grid',
                { columns: 1, cellHeight: 50, gap: 0, width: 100, height: 30 },
                [vnode('gridItem', {}, [], 'a')],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(out[0].props._scrollTop).toBe(20);
        expect(out[0].children[0].props._gridBaseY).toBe(0);
        expect(out[0].children[0].props.y).toBe(-20);
    });

    it('prepares only the visible virtual items while retaining full scroll metrics', () => {
        const state = new EngineState();
        const children = Array.from({ length: 10_000 }, (_, index) =>
            vnode('gridItem', {}, [vnode('input')], String(index)),
        );
        const tree = [
            vnode(
                'grid',
                { columns: 2, width: 200, height: 100, cellHeight: 20, virtual: true },
                children,
                'g',
            ),
        ];
        const descriptions: TextControlDescription[] = [];
        const out = prepare(
            makeCore(),
            state,
            tree,
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            descriptions,
        );
        expect(out[0].props._gridContentHeight).toBe(100_000);
        expect(out[0].children.length).toBeLessThan(20);
        expect(descriptions).toHaveLength(out[0].children.length);

        state.gridScrollPositions.set('root/kg', 99_900);
        const bottom = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(bottom[0].children.length).toBeLessThan(20);
        expect(bottom[0].children.at(-1)?.key).toBe('9999');
        expect(bottom[0].children.at(-1)?.props.y).toBe(80);
    });

    it('includes spanning and offset items intersecting a virtual viewport', () => {
        const state = new EngineState();
        state.gridScrollPositions.set('root/kg', 120);
        const tree = [
            vnode(
                'grid',
                { columns: 2, width: 200, height: 20, cellHeight: 20, virtual: true },
                [
                    vnode('gridItem', { rowSpan: 8 }, [], 'span'),
                    ...Array.from({ length: 12 }, (_, index) =>
                        vnode('gridItem', {}, [], String(index)),
                    ),
                ],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(out[0].children.some((child) => child.key === 'span')).toBe(true);
    });

    it('requires a fixed height for virtual grids', () => {
        expect(() =>
            prepare(
                makeCore(),
                new EngineState(),
                [
                    vnode('grid', {
                        columns: 1,
                        width: 100,
                        cellHeight: 20,
                        height: 'invalid',
                        virtual: true,
                    }),
                ],
                [1, 0, 0, 1, 0, 0],
                true,
                'root',
                [],
            ),
        ).toThrow('Virtual Grid requires a positive finite height');
    });

    it('hands each child the box of the cell it occupies', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'grid',
                { columns: 2, cellHeight: 50, gap: 0, width: 200 },
                [
                    vnode('rect', {}, [], 'r'),
                    vnode(
                        'gridItem',
                        { columnSpan: 2, rowSpan: 2 },
                        [vnode('text', { text: 'x' }, [], 't')],
                        'gi',
                    ),
                ],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        const [cell, spanning] = out[0].children;

        // A direct child owns exactly one cell (200 / 2 columns × 50).
        expect(cell.props._availableWidth).toBe(100);
        expect(cell.props._availableHeight).toBe(50);
        // A GridItem owns its span-expanded area and shares it with the controls it groups.
        expect(spanning.props._availableWidth).toBe(200);
        expect(spanning.props._availableHeight).toBe(100);
        expect(spanning.children[0].props._availableWidth).toBe(200);
        expect(spanning.children[0].props._availableHeight).toBe(100);
    });

    it('wraps and clamps a text child to its cell when it declares nothing', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'grid',
                { columns: 2, cellHeight: 50, gap: 0, width: 200 },
                [vnode('text', { text: 'a'.repeat(100), fontSize: 10 }, [], 't')],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        const child = out[0].children[0];

        expect(child.props._textWidth).toBe(100);
        // Four 12px lines fit the 50px cell; a fifth would hang out of it, so the paragraph stops
        // with an ellipsis instead of bleeding into the next row.
        expect(child.props._textHeight).toBeCloseTo(4 * 10 * TEXT_LINE_HEIGHT);
    });

    it('lets a declared width and maxLines override the cell box', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'grid',
                { columns: 2, cellHeight: 50, gap: 0, width: 200 },
                [
                    vnode(
                        'text',
                        { text: 'a'.repeat(100), fontSize: 10, width: 40, maxLines: 2 },
                        [],
                        't',
                    ),
                ],
                'g',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        const child = out[0].children[0];

        expect(child.props._textWidth).toBe(40);
        expect(child.props._textHeight).toBeCloseTo(2 * 10 * TEXT_LINE_HEIGHT);
    });
});

// --- dialog -----------------------------------------------------------------

describe('prepare · dialog', () => {
    it('centres the panel in the viewport and shifts its children', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'dialog',
                { width: 200, height: 100, open: true, title: 'Confirm' },
                [vnode('rect', { x: 0, y: 0 }, [], 'c')],
                'd',
            ),
        ];
        const out = prepare(
            makeCore(400, 200, 1),
            state,
            tree,
            [1, 0, 0, 1, 0, 0],
            true,
            'root',
            [],
        );

        expect(out[0].props._viewportWidth).toBe(400);
        expect(out[0].props._viewportHeight).toBe(200);
        expect(out[0].props._dialogPanelX).toBe(100);
        expect(out[0].props._dialogPanelY).toBe(50);
        expect(out[0].children[0].props.x).toBe(124);
        expect(out[0].children[0].props.y).toBe(114);
    });
});

// --- tabs -------------------------------------------------------------------

describe('prepare · tabs', () => {
    it('selects the first tab by default and marks the rest hidden', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'tabs',
                {},
                [
                    vnode('tabItem', { id: 't1', icon: 'home' }, [], 'a'),
                    vnode('tabItem', { id: 't2' }, [], 'b'),
                ],
                't',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].props._activeKey).toBe('t1');
        const items = out[0].props._tabItems as Array<{ selected: boolean }>;
        expect(items[0].selected).toBe(true);
        expect(items[0]).toMatchObject({ icon: 'home' });
        expect(items[1].selected).toBe(false);
        expect(out[0].children[1].props.visible).toBe(false);
    });

    it('respects a controlled activeKey', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'tabs',
                { activeKey: 't2' },
                [vnode('tabItem', { id: 't1' }, [], 'a'), vnode('tabItem', { id: 't2' }, [], 'b')],
                't',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(out[0].props._activeKey).toBe('t2');
    });
});

// --- collapse ---------------------------------------------------------------

describe('prepare · collapse', () => {
    it('passes the configured border radius to each item header', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'collapse',
                { borderRadius: 14 },
                [vnode('collapseItem', { id: 'a' }, [], 'i0')],
                'c',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].children[0].props._collapseBorderRadius).toBe(14);
    });

    it('stacks items and expands only the active key', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'collapse',
                { defaultActiveKeys: ['a'] },
                [
                    vnode('collapseItem', { id: 'a', height: 100 }, [], 'i0'),
                    vnode('collapseItem', { id: 'b' }, [], 'i1'),
                ],
                'c',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].props._activeKeys).toEqual(['a']);
        expect(out[0].children[0].props._expanded).toBe(true);
        expect(out[0].children[0].props.y).toBe(0);
        // second header sits below header(40) + expanded content(100).
        expect(out[0].children[1].props.y).toBe(140);
        expect(out[0].children[1].props._expanded).toBe(false);
    });

    it('grows the body past the 100px floor when a wrapped text child needs the room', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'collapse',
                { defaultActiveKeys: ['a'] },
                [
                    vnode(
                        'collapseItem',
                        { id: 'a' },
                        [
                            vnode(
                                'text',
                                { text: 'x'.repeat(200), width: 100, fontSize: 20 },
                                [],
                                'tx',
                            ),
                        ],
                        'i0',
                    ),
                    vnode('collapseItem', { id: 'b' }, [], 'i1'),
                ],
                'c',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        const body = out[0].children[0].props._collapseBodyHeight as number;
        expect(body).toBeGreaterThan(100);
        // The next header starts below header(40) + the space the paragraph actually needs.
        expect(out[0].children[1].props.y).toBe(40 + body);
    });

    it('keeps the historical 100px body when the content fits inside it', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'collapse',
                { defaultActiveKeys: ['a'] },
                [
                    vnode(
                        'collapseItem',
                        { id: 'a' },
                        [vnode('text', { text: 'short', width: 200, fontSize: 16 }, [], 'tx')],
                        'i0',
                    ),
                    vnode('collapseItem', { id: 'b' }, [], 'i1'),
                ],
                'c',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].children[0].props._collapseBodyHeight).toBe(100);
        expect(out[0].children[1].props.y).toBe(140);
    });

    it('keeps only the first key when accordion mode is on', () => {
        const state = new EngineState();
        const active = activeCollapseKeys(state, 'k', {
            accordion: true,
            defaultActiveKeys: ['a', 'b'],
        });
        expect([...active]).toEqual(['a']);
    });
});

describe('layoutCollapseNodes', () => {
    it('re-stacks header positions and toggles child visibility', () => {
        const parent = new SceneNode('collapse', { headerHeight: 40, width: 300 });
        const itemA = new SceneNode('collapseItem', { id: 'a', height: 100 });
        const itemB = new SceneNode('collapseItem', { id: 'b' });
        for (const item of [itemA, itemB]) {
            item.parent = parent;
            parent.children.push(item);
        }

        layoutCollapseNodes(parent, new Set(['a']));

        expect(itemA.props._expanded).toBe(true);
        expect(itemA.props.y).toBe(0);
        expect(itemA.props._collapseHeaderHeight).toBe(40);
        // header(40) + expanded content(100) pushes the next header down.
        expect(itemB.props.y).toBe(140);
        expect(itemB.props._expanded).toBe(false);
    });
});

// --- carousel ---------------------------------------------------------------

describe('prepare · carousel', () => {
    it('seeds index and visibility from the selection state', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'carousel',
                {},
                [vnode('carouselItem', {}, [], 'i0'), vnode('carouselItem', {}, [], 'i1')],
                'p',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);

        expect(out[0].props._activeIndex).toBe(0);
        expect(out[0].props._itemCount).toBe(2);
        expect(out[0].props._transitionProgress).toBe(1);
        expect(out[0].children[0].props.visible).toBe(true);
        expect(out[0].children[1].props.visible).toBe(false);
        expect(state.carouselSelections.get('root/kp')).toBe(0);
    });

    it('honours a controlled activeIndex', () => {
        const state = new EngineState();
        const tree = [
            vnode(
                'carousel',
                { activeIndex: 1 },
                [vnode('carouselItem', {}, [], 'i0'), vnode('carouselItem', {}, [], 'i1')],
                'p',
            ),
        ];
        const out = prepare(makeCore(), state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        expect(out[0].props._activeIndex).toBe(1);
        expect(out[0].children[1].props.visible).toBe(true);
    });
});
