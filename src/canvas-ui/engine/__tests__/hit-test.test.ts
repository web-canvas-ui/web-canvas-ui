import { describe, expect, it } from 'vitest';
import { SceneNode } from '../../scene';
import {
    canvasPoint,
    createHitSnapshot,
    findCarouselControlHit,
    findGridScrollbarHit,
    findHit,
    isWithinClip,
    localPoint,
} from '../hit-test';
import type { EngineCore } from '../state';
import { activeDialog } from '../nodes';

// --- fixtures ---------------------------------------------------------------

function makeCore(scene: SceneNode, pixelRatio = 1): EngineCore {
    // hit-testing only reads `scene` and `pixelRatio` off the core.
    return { scene, pixelRatio } as unknown as EngineCore;
}

function makeCanvas(width = 200, height = 200, left = 0, top = 0): HTMLCanvasElement {
    return {
        width,
        height,
        getBoundingClientRect: () => ({
            width,
            height,
            left,
            top,
            right: left + width,
            bottom: top + height,
        }),
    } as unknown as HTMLCanvasElement;
}

function link(parent: SceneNode, ...children: SceneNode[]): SceneNode {
    for (const child of children) {
        child.parent = parent;
        parent.children.push(child);
    }
    return parent;
}

function root(): SceneNode {
    return new SceneNode('root');
}

// --- canvasPoint ------------------------------------------------------------

describe('canvasPoint', () => {
    it('maps client coordinates 1:1 when the element is unscaled', () => {
        const core = makeCore(root());
        expect(canvasPoint(core, makeCanvas(200, 200, 0, 0), 50, 60)).toEqual({ x: 50, y: 60 });
    });

    it('accounts for CSS scaling (canvas.width / rect.width)', () => {
        const core = makeCore(root());
        // backing store 400px shown in a 200px CSS box → each CSS px maps to 2.
        const canvas = {
            width: 400,
            height: 400,
            getBoundingClientRect: () => ({
                width: 200,
                height: 200,
                left: 0,
                top: 0,
                right: 200,
                bottom: 200,
            }),
        } as unknown as HTMLCanvasElement;
        expect(canvasPoint(core, canvas, 50, 0)).toEqual({ x: 100, y: 0 });
    });

    it('divides by the device pixel ratio', () => {
        const core = makeCore(root(), 2);
        expect(canvasPoint(core, makeCanvas(200, 200, 0, 0), 80, 40)).toEqual({ x: 40, y: 20 });
    });

    it('offsets by the bounding-rect origin', () => {
        const core = makeCore(root());
        expect(canvasPoint(core, makeCanvas(200, 200, 30, 40), 80, 90)).toEqual({ x: 50, y: 50 });
    });

    it('returns null for a zero-sized element', () => {
        const core = makeCore(root());
        expect(canvasPoint(core, makeCanvas(200, 200, 0, 0), 10, 10)).not.toBeNull();
        const zero = {
            width: 200,
            height: 200,
            getBoundingClientRect: () => ({
                width: 0,
                height: 0,
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
            }),
        } as unknown as HTMLCanvasElement;
        expect(canvasPoint(core, zero, 10, 10)).toBeNull();
    });
});

// --- localPoint -------------------------------------------------------------

describe('localPoint', () => {
    it('inverts the accumulated node transform into local space', () => {
        const scene = root();
        const button = new SceneNode('button', { x: 20, y: 10, width: 100, height: 40 });
        link(scene, button);
        const core = makeCore(scene);
        expect(localPoint(core, makeCanvas(), 30, 15, button)).toEqual({ x: 10, y: 5 });
    });

    it('returns null when the target is not in the tree', () => {
        const scene = root();
        link(scene, new SceneNode('button', { x: 0, y: 0 }));
        const orphan = new SceneNode('button');
        const core = makeCore(scene);
        expect(localPoint(core, makeCanvas(), 10, 10, orphan)).toBeNull();
    });
});

// --- isWithinClip -----------------------------------------------------------

describe('isWithinClip', () => {
    it('clips children to an enclosing scrollable grid', () => {
        const scene = root();
        const grid = new SceneNode('grid', { x: 0, y: 0, width: 100, height: 100 });
        const child = new SceneNode('rect');
        link(scene, grid);
        link(grid, child);
        const core = makeCore(scene);
        expect(isWithinClip(core, makeCanvas(), 50, 50, child)).toBe(true);
        expect(isWithinClip(core, makeCanvas(), 150, 150, child)).toBe(false);
    });

    it('clips custom table cell controls to the cell bounds', () => {
        const scene = root();
        const cell = new SceneNode('group', {
            x: 20,
            y: 30,
            width: 40,
            height: 20,
            _tableCell: true,
        });
        const button = new SceneNode('button', { width: 100, height: 40 });
        link(scene, cell);
        link(cell, button);
        const core = makeCore(scene);

        expect(isWithinClip(core, makeCanvas(), 30, 35, button)).toBe(true);
        expect(isWithinClip(core, makeCanvas(), 70, 40, button)).toBe(false);
    });

    it('is always true without grid/carousel ancestors', () => {
        const scene = root();
        const node = new SceneNode('rect');
        link(scene, node);
        const core = makeCore(scene);
        expect(isWithinClip(core, makeCanvas(), 1000, 1000, node)).toBe(true);
    });
});

// --- findHit ----------------------------------------------------------------

describe('findHit', () => {
    it('returns the node and local coordinates for a point inside a control', () => {
        const scene = root();
        const button = new SceneNode('button', { x: 10, y: 10, width: 100, height: 40 });
        link(scene, button);
        const core = makeCore(scene);
        expect(findHit(core, makeCanvas(), 20, 20)).toEqual({ node: button, x: 10, y: 10 });
    });

    it('misses when the point falls outside the control bounds', () => {
        const scene = root();
        link(scene, new SceneNode('button', { x: 10, y: 10, width: 100, height: 40 }));
        const core = makeCore(scene);
        expect(findHit(core, makeCanvas(), 20, 60)).toBeNull();
    });

    it('ignores invisible nodes', () => {
        const scene = root();
        link(
            scene,
            new SceneNode('button', { x: 0, y: 0, width: 100, height: 40, visible: false }),
        );
        const core = makeCore(scene);
        expect(findHit(core, makeCanvas(), 10, 10)).toBeNull();
    });

    it('ignores non-interactive nodes such as rect', () => {
        const scene = root();
        link(scene, new SceneNode('rect', { x: 0, y: 0, width: 100, height: 40 }));
        const core = makeCore(scene);
        expect(findHit(core, makeCanvas(), 10, 10)).toBeNull();
    });

    it('lets an open modal dialog occlude controls outside it', () => {
        const scene = root();
        const button = new SceneNode('button', { x: 0, y: 0, width: 100, height: 40 });
        const dialog = new SceneNode('dialog', { x: 0, y: 0, width: 200, height: 200, open: true });
        link(scene, button, dialog);
        const core = makeCore(scene);
        // Click sits inside the (earlier) button, but the dialog is modal.
        expect(findHit(core, makeCanvas(), 10, 10)?.node.type).toBe('dialog');
    });

    it('updates the index when a transformed ancestor moves or visibility changes', () => {
        const scene = root();
        const group = new SceneNode('group', { x: 20, rotation: Math.PI / 2 });
        const button = new SceneNode('button', { width: 10, height: 20 });
        link(scene, group);
        link(group, button);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 10, 5)?.node).toBe(button);
        group.setProps({ x: 80 });
        expect(findHit(core, canvas, 10, 5)).toBeNull();
        expect(findHit(core, canvas, 70, 5)?.node).toBe(button);
        group.setProps({ visible: false });
        expect(findHit(core, canvas, 70, 5)).toBeNull();
    });

    it('preserves overlapping order and open dropdown overlay hits', () => {
        const scene = root();
        const first = new SceneNode('button', { width: 100, height: 40 });
        const last = new SceneNode('button', { width: 100, height: 40 });
        const dropdown = new SceneNode('dropdown', {
            x: 100,
            width: 80,
            height: 20,
            open: true,
            options: ['one', 'two'],
        });
        link(scene, first, last, dropdown);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 10, 10)?.node).toBe(last);
        expect(findHit(core, canvas, 110, 50)?.node).toBe(dropdown);
        last.setProps({ visible: false });
        expect(findHit(core, canvas, 10, 10)?.node).toBe(first);
    });

    it('preserves clipping when the candidate and viewport are transformed', () => {
        const scene = root();
        const grid = new SceneNode('grid', { x: 50, width: 20, height: 20 });
        const child = new SceneNode('button', { x: 15, width: 30, height: 20 });
        link(scene, grid);
        link(grid, child);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 68, 10)?.node).toBe(child);
        expect(findHit(core, canvas, 75, 10)).toBeNull();
    });

    it('reuses the index until the scene changes, even after dirtiness is cleared', () => {
        let visits = 0;
        const scene = new SceneNode('root', {
            get visible() {
                visits++;
                return true;
            },
        });
        const button = new SceneNode('button', { width: 20, height: 20 });
        link(scene, button);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 10, 10)?.node).toBe(button);
        const initialVisits = visits;
        scene.dirty = false;
        expect(findHit(core, canvas, 10, 10)?.node).toBe(button);
        expect(visits).toBe(initialVisits);
        button.setProps({ color: 'red' });
        expect(findHit(core, canvas, 10, 10)?.node).toBe(button);
        expect(visits).toBe(initialVisits);
        scene.markPaintDirty();
        expect(findHit(core, canvas, 10, 10)?.node).toBe(button);
        expect(visits).toBe(initialVisits);
        button.setProps({ x: 50 });
        scene.dirty = false;
        expect(findHit(core, canvas, 10, 10)).toBeNull();
        expect(findHit(core, canvas, 60, 10)?.node).toBe(button);
        expect(visits).toBe(initialVisits);
        scene.markDirty();
        expect(findHit(core, canvas, 60, 10)?.node).toBe(button);
        expect(visits).toBeGreaterThan(initialVisits);
    });

    it('updates moved and resized indexed leaves without losing stacking order', () => {
        const scene = root();
        const lower = new SceneNode('button', { width: 10, height: 10 });
        const upper = new SceneNode('button', { x: 100, width: 10, height: 10 });
        link(scene, lower, upper);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 5, 5)?.node).toBe(lower);
        upper.setProps({ x: 0, width: 20 });
        expect(findHit(core, canvas, 5, 5)?.node).toBe(upper);
        upper.setProps({ x: 150 });
        expect(findHit(core, canvas, 5, 5)?.node).toBe(lower);
        expect(findHit(core, canvas, 155, 5)?.node).toBe(upper);
    });

    it('rebuilds correctly when many indexed nodes move', () => {
        const scene = root();
        const buttons = Array.from(
            { length: 300 },
            (_, index) => new SceneNode('button', { x: index * 20, width: 10, height: 10 }),
        );
        link(scene, ...buttons);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        expect(findHit(core, canvas, 5, 5)?.node).toBe(buttons[0]);
        buttons.forEach((button, index) => button.setProps({ x: index * 20 + 100 }));
        expect(findHit(core, canvas, 5, 5)).toBeNull();
        expect(findHit(core, canvas, 105, 5)?.node).toBe(buttons[0]);
    });

    it('matches a full rebuild after mixed leaf transforms and size changes', () => {
        const scene = root();
        const buttons = Array.from(
            { length: 40 },
            (_, index) => new SceneNode('button', { x: index * 5, width: 10, height: 10 }),
        );
        link(scene, ...buttons);
        const core = makeCore(scene);
        const canvas = makeCanvas();
        findHit(core, canvas, 5, 5);
        for (let round = 0; round < 8; round++) {
            for (let i = 0; i < 10; i++) {
                const index = (round * 7 + i * 3) % buttons.length;
                buttons[index].setProps({
                    x: (index * 17 + round * 11) % 180,
                    y: (index * 7 + round * 3) % 100,
                    width: 5 + (i % 3) * 5,
                    rotation: (i % 3) * 0.25,
                });
            }
            const x = (round * 23) % 180;
            const y = (round * 11) % 100;
            const incremental = findHit(core, canvas, x, y);
            scene.markDirty();
            expect(findHit(core, canvas, x, y)).toEqual(incremental);
        }
    });
});

describe('createHitSnapshot', () => {
    it('exports touch regions for enabled sliders, including unkeyed sliders', () => {
        const scene = root();
        link(
            scene,
            new SceneNode('slider', { x: 10, y: 20, width: 100, height: 20 }),
            new SceneNode('glassSlider', { x: 10, y: 50, width: 100, height: 20 }),
            new SceneNode('slider', { x: 10, y: 80, width: 100, height: 20, disabled: true }),
        );
        const regions = createHitSnapshot(scene).touchSliderRegions ?? [];
        expect(regions).toHaveLength(2);
        expect(regions[0][0]).toBeCloseTo(10);
        expect(regions[0][1]).toBeCloseTo(20);
        expect(regions[0][2]).toBeCloseTo(110);
        expect(regions[0][3]).toBeCloseTo(40);
        expect(regions[1][1]).toBeCloseTo(50);
        expect(createHitSnapshot(scene, false, false).touchSliderRegions).toEqual([]);
    });

    it('exports scrollable dropdown popup bounds for synchronous wheel handling', () => {
        const scene = root();
        const dropdown = new SceneNode('dropdown', {
            x: 10,
            y: 15,
            width: 100,
            height: 20,
            searchable: true,
            options: ['A', 'B', 'C'],
            maxVisibleOptions: 1,
            open: true,
        });
        link(scene, dropdown);

        const scrollRegion = createHitSnapshot(scene).scrollRegions?.[0];
        expect(scrollRegion).toBeDefined();
        expect(scrollRegion?.[0]).toBeCloseTo(10);
        expect(scrollRegion?.[1]).toBeCloseTo(55);
        expect(scrollRegion?.[2]).toBeCloseTo(110);
        expect(scrollRegion?.[3]).toBeCloseTo(75);

        dropdown.setProps({ maxVisibleOptions: 3 });
        expect(createHitSnapshot(scene).scrollRegions).toEqual([]);
    });

    it('exports scrollable Menu bounds for synchronous wheel handling', () => {
        const scene = root();
        const menu = new SceneNode('menu', {
            x: 10,
            y: 15,
            width: 100,
            height: 72,
            items: [
                {
                    key: 'root',
                    label: 'Root',
                    children: Array.from({ length: 10 }, (_, index) => ({
                        key: `item-${index}`,
                        label: `Item ${index}`,
                    })),
                },
            ],
            _menuExpandedKeys: ['root'],
        });
        link(scene, menu);

        const scrollRegion = createHitSnapshot(scene).scrollRegions?.[0];
        expect(scrollRegion).toBeDefined();
        expect(scrollRegion?.[0]).toBeCloseTo(10);
        expect(scrollRegion?.[1]).toBeCloseTo(15);
        expect(scrollRegion?.[2]).toBeCloseTo(110);
        expect(scrollRegion?.[3]).toBeCloseTo(87);

        menu.setProps({ _menuExpandedKeys: [] });
        expect(createHitSnapshot(scene).scrollRegions).toEqual([]);
    });

    it('exports keyed interactive bounds in draw order and clips to the viewport', () => {
        const scene = root();
        const grid = new SceneNode('grid', { x: 10, width: 40, height: 30 });
        const button = new SceneNode('button', {
            x: 25,
            width: 30,
            height: 20,
            _showPointerFeedback: true,
            _key: 'clipped-button',
        });
        const decorative = new SceneNode('rect', {
            width: 20,
            height: 20,
            _key: 'decorative',
        });
        link(scene, grid);
        link(grid, decorative, button);

        const snapshot = createHitSnapshot(scene);

        expect(snapshot.entries).toHaveLength(1);
        expect(snapshot.entries[0]).toMatchObject({
            key: 'clipped-button',
            kind: 'button',
            order: expect.any(Number),
            cursor: 'pointer',
            feedback: true,
        });
        expect(snapshot.entries[0].bounds[0]).toBeCloseTo(35);
        expect(snapshot.entries[0].bounds[1]).toBeCloseTo(0);
        expect(snapshot.entries[0].bounds[2]).toBeCloseTo(50);
        expect(snapshot.entries[0].bounds[3]).toBeCloseTo(20);
    });

    it('keeps pointer feedback opt-in without disabling interactive hit targets', () => {
        const scene = root();
        link(
            scene,
            new SceneNode('checkbox', {
                width: 48,
                height: 40,
                _key: 'table-row-select',
            }),
        );

        expect(createHitSnapshot(scene).entries[0]).toMatchObject({
            key: 'table-row-select',
            cursor: 'pointer',
            feedback: false,
        });

        const optedIn = root();
        link(
            optedIn,
            new SceneNode('checkbox', {
                width: 48,
                height: 40,
                _showPointerFeedback: true,
                _key: 'enabled-feedback',
            }),
        );
        expect(createHitSnapshot(optedIn).entries[0]).toMatchObject({
            key: 'enabled-feedback',
            cursor: 'pointer',
            feedback: true,
        });
    });

    it('includes component dimensions and transformed clipping only when requested', () => {
        const scene = root();
        const grid = new SceneNode('grid', {
            x: 10,
            y: 20,
            width: 30,
            height: 30,
        });
        const button = new SceneNode('button', {
            x: 25,
            y: 15,
            width: 20,
            height: 20,
        });
        link(scene, grid);
        link(grid, button);

        expect(createHitSnapshot(scene).componentGuides).toBeUndefined();
        const guides = createHitSnapshot(scene, true).componentGuides ?? [];
        expect(guides).toHaveLength(2);
        expect(guides).toMatchObject([
            {
                id: 0,
                kind: 'grid',
                x: 0,
                y: 0,
                width: 30,
                height: 30,
                transform: [1, 0, 0, 1, 10, 20],
            },
            {
                id: 1,
                kind: 'button',
                x: 0,
                y: 0,
                width: 20,
                height: 20,
                transform: [1, 0, 0, 1, 35, 35],
            },
        ]);
        guides[0].clipBounds.forEach((value, index) =>
            expect(value).toBeCloseTo([10, 20, 40, 50][index]),
        );
        guides[1].clipBounds.forEach((value, index) =>
            expect(value).toBeCloseTo([35, 35, 40, 50][index]),
        );
    });

    it('omits candidates hidden behind a modal dialog', () => {
        const scene = root();
        const button = new SceneNode('button', {
            width: 100,
            height: 40,
            _key: 'outside',
        });
        const dialog = new SceneNode('dialog', {
            width: 100,
            height: 100,
            open: true,
            _key: 'dialog',
        });
        link(scene, button, dialog);

        expect(createHitSnapshot(scene).entries.map((entry) => entry.key)).not.toContain('outside');
    });
});

describe('active dialog lookup', () => {
    it('ignores hidden and nested dialogs while preserving scene order', () => {
        const scene = root();
        const hidden = new SceneNode('group', { visible: false });
        const first = new SceneNode('dialog', { open: true });
        const nested = new SceneNode('dialog', { open: true });
        const last = new SceneNode('dialog', { open: true });
        link(scene, hidden, first, last);
        link(hidden, new SceneNode('dialog', { open: true }));
        link(first, nested);
        expect(activeDialog(scene)).toBe(last);
        last.setProps({ open: false });
        expect(activeDialog(scene)).toBe(first);
        first.setProps({ open: false });
        expect(activeDialog(scene)).toBeNull();
    });
});

// --- findGridScrollbarHit ---------------------------------------------------

describe('findGridScrollbarHit', () => {
    it('hits the thumb when the grid overflows', () => {
        const scene = root();
        const grid = new SceneNode('grid', {
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            _gridWidth: 100,
            _gridContentHeight: 200,
            _scrollTop: 0,
        });
        link(scene, grid);
        const core = makeCore(scene);
        // track occupies x∈[94,100]; thumb height 50 at scrollTop 0 → y∈[0,50].
        const hit = findGridScrollbarHit(core, makeCanvas(), 97, 10);
        expect(hit?.node).toBe(grid);
        expect(hit?.scrollTop).toBe(0);
        expect(hit?.pointerY).toBe(10);
    });

    it('returns null when there is nothing to scroll', () => {
        const scene = root();
        const grid = new SceneNode('grid', {
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            _gridWidth: 100,
            _gridContentHeight: 100,
        });
        link(scene, grid);
        const core = makeCore(scene);
        expect(findGridScrollbarHit(core, makeCanvas(), 97, 10)).toBeNull();
    });
});

// --- findCarouselControlHit -------------------------------------------------

describe('findCarouselControlHit', () => {
    function carouselScene() {
        const scene = root();
        const carousel = new SceneNode('carousel', {
            x: 0,
            y: 0,
            width: 300,
            height: 180,
            _activeIndex: 0,
        });
        link(scene, carousel);
        link(
            carousel,
            new SceneNode('carouselItem'),
            new SceneNode('carouselItem'),
            new SceneNode('carouselItem'),
        );
        return { scene, carousel };
    }

    it('maps a left-arrow press to the previous index', () => {
        const { scene, carousel } = carouselScene();
        const core = makeCore(scene);
        // |y - height/2| <= 20 and x <= 42 → previous (0 - 1 = -1).
        expect(findCarouselControlHit(core, makeCanvas(), 10, 90)).toEqual({
            node: carousel,
            index: -1,
        });
    });

    it('maps a right-arrow press to the next index', () => {
        const { scene, carousel } = carouselScene();
        const core = makeCore(scene);
        // x >= width - 42 → next (0 + 1 = 1).
        expect(findCarouselControlHit(core, makeCanvas(), 295, 90)).toEqual({
            node: carousel,
            index: 1,
        });
    });

    it('returns null for a press in the carousel body', () => {
        const { scene } = carouselScene();
        const core = makeCore(scene);
        expect(findCarouselControlHit(core, makeCanvas(), 150, 90)).toBeNull();
    });

    it('returns null when the scene has no carousel', () => {
        const core = makeCore(root());
        expect(findCarouselControlHit(core, makeCanvas(), 150, 90)).toBeNull();
    });
});
