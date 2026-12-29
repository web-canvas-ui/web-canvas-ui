import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import { createUniTouchScroll } from '../../uniapp/touch-scroll';
import { createWebTouch } from '../../web/touch';
import type { AccessibilitySnapshot, CanvasPointerEvent, VNode, WebInputBridge } from '../../types';

function setup() {
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: () => () => {},
        update: () => {},
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        syncAccessibility: (next) => {
            snapshot = next;
        },
        destroy: vi.fn(),
    };
    const canvas = {
        width: 600,
        height: 400,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 400 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
    } as unknown as HTMLCanvasElement;
    const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
    engine.setAccessibilityEnabled(true);
    const click = (x: number, y: number) => {
        const event = {
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        } as unknown as CanvasPointerEvent;
        engine.pointerDown(event);
        engine.pointerUp(event);
    };
    return { engine, canvas, click, snapshot: () => snapshot };
}

function vnode(type: VNode['type'], props: Record<string, unknown>, key = 'component'): VNode {
    return { type, key, props, children: [] };
}

describe('table and pagination integration', () => {
    it('jumps table rows on scrollTop changes but preserves manual scrolling', () => {
        const { engine, canvas } = setup();
        const props = {
            width: 200,
            height: 120,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: Array.from({ length: 20 }, (_, i) => ({ key: String(i), name: `Row ${i}` })),
            scrollTop: 80,
        };
        engine.update([vnode('table', props)]);
        expect(engine.scene.children[0].children[1].props._scrollTop).toBe(80);
        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 80,
            deltaY: 40,
            preventDefault: vi.fn(),
        });
        engine.update([vnode('table', props)]);
        expect(engine.scene.children[0].children[1].props._scrollTop).toBe(120);
        engine.update([vnode('table', { ...props, scrollTop: 5000 })]);
        expect(engine.scene.children[0].children[1].props._scrollTop).toBe(720);
        engine.destroy();
    });

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])(
        '%s touch-scrolls table content and its scrollbar without selecting a dragged row',
        (_platform, createTouch) => {
            const { engine, canvas } = setup();
            const onSelectionChange = vi.fn();
            engine.update([
                vnode('table', {
                    width: 200,
                    height: 120,
                    columns: [{ key: 'name', title: 'Name', width: 120 }],
                    rows: Array.from({ length: 100 }, (_, i) => ({
                        key: String(i),
                        name: `Row ${i}`,
                    })),
                    selectable: true,
                    onSelectionChange,
                }),
            ]);
            const touch = createTouch(engine);
            const event = (x: number, y: number) =>
                ({
                    currentTarget: canvas,
                    clientX: x,
                    clientY: y,
                    pointerId: 1,
                    pointerType: 'touch',
                    preventDefault: vi.fn(),
                }) as unknown as CanvasPointerEvent;
            const body = engine.scene.children[0].children[1];
            touch.down(event(15, 90));
            touch.move(event(15, 55));
            touch.up(event(15, 55));
            expect(body.props._scrollTop).toBe(35);
            expect(onSelectionChange).not.toHaveBeenCalled();

            touch.down(event(15, 60));
            touch.up(event(15, 60));
            expect(onSelectionChange).toHaveBeenCalledOnce();

            touch.down(event(197, 45));
            touch.move(event(197, 90));
            touch.up(event(197, 90));
            expect(body.props._scrollTop).toBeGreaterThan(35);
            engine.destroy();
        },
    );

    it('keeps compact row hover, scrolling, and mode changes in sync', () => {
        const { engine, canvas } = setup();
        const props = {
            width: 200,
            height: 120,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: Array.from({ length: 10 }, (_, i) => ({ key: String(i), name: `Row ${i}` })),
            compact: true,
        };
        engine.update([vnode('table', props)]);
        const body = engine.scene.children[0].children[1];
        const background = (key: string) =>
            body.children
                .find((row) => row.props._rawKey === key)
                ?.children.find((child) => child.props._tablePart === 'hover');
        const move = (y: number) =>
            engine.pointerMove({
                currentTarget: canvas,
                clientX: 60,
                clientY: y,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            } as CanvasPointerEvent);
        move(63);
        expect(background('0')?.props.color).toBeUndefined();
        move(65);
        expect(background('0')?.props.color).toBe('transparent');
        expect(background('1')?.props.color).toBeUndefined();
        engine.wheel({
            currentTarget: canvas,
            clientX: 60,
            clientY: 65,
            deltaY: 10000,
            preventDefault: vi.fn(),
        });
        expect(body.props._scrollTop).toBe(232);
        expect(body.children.some((row) => row.props._rawKey === '9')).toBe(true);
        engine.update([vnode('table', { ...props, compact: false })]);
        expect(body.props.y).toBe(40);
        expect(body.props.contentHeight).toBe(400);
        engine.destroy();
    });

    it('keeps rendering when removed table height props are passed dynamically', () => {
        const { engine } = setup();
        engine.update([
            vnode('table', {
                width: 200,
                height: 100,
                columns: [{ key: 'name', title: 'Name', width: 120 }],
                rows: [
                    { key: 'a', name: 'Alice' },
                    { key: 'b', name: 'Bob' },
                ],
                compact: true,
                headerHeight: 48,
                rowHeight: 52,
            }),
        ]);

        const [header, body] = engine.scene.children[0].children;
        expect(header.props.height).toBe(32);
        expect(body.props).toMatchObject({ y: 32, contentHeight: 64 });
        engine.destroy();
    });

    it('updates header alignment when columns change', () => {
        const { engine } = setup();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [{ key: 'a', name: 'Alice' }],
        };
        engine.update([vnode('table', props)]);
        const header = engine.scene.children[0].children[0];
        const title = () => header.children.find((child) => child.props.text === 'Name');
        expect(title()?.props.textAlign).toBeUndefined();
        engine.update([
            vnode('table', {
                ...props,
                columns: [{ ...props.columns[0], headerAlign: 'right' }],
            }),
        ]);
        expect(title()?.props.textAlign).toBe('right');
        engine.destroy();
    });

    it('highlights only the row under the mouse, including after scrolling or updating', () => {
        const { engine, canvas } = setup();
        const props = {
            width: 200,
            height: 120,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: Array.from({ length: 10 }, (_, i) => ({ key: String(i), name: `Row ${i}` })),
            selectable: true,
        };
        engine.update([vnode('table', props)]);
        const body = engine.scene.children[0].children[1];
        const background = (key: string) =>
            body.children
                .find((row) => row.props._rawKey === key)
                ?.children.find((child) => child.props._tablePart === 'hover');
        const move = (x: number, y: number, pointerType = 'mouse') =>
            engine.pointerMove({
                currentTarget: canvas,
                clientX: x,
                clientY: y,
                pointerId: 1,
                pointerType,
                preventDefault: vi.fn(),
            } as CanvasPointerEvent);
        move(15, 60);
        expect(background('0')?.props.color).toBeUndefined();
        const revision = engine.scene.revision;
        const hitRevision = engine.scene.hitRevision;
        move(100, 65);
        expect(engine.scene.revision).toBe(revision);
        expect(engine.scene.hitRevision).toBe(hitRevision);
        move(100, 100);
        expect(background('0')?.props.color).toBe('transparent');
        expect(background('1')?.props.color).toBeUndefined();
        engine.update([vnode('table', { ...props, rows: [...props.rows] })]);
        expect(background('1')?.props.color).toBeUndefined();
        engine.wheel({
            currentTarget: canvas,
            clientX: 100,
            clientY: 100,
            deltaY: 40,
            preventDefault: vi.fn(),
        });
        expect(background('1')?.props.color).toBe('transparent');
        expect(background('2')?.props.color).toBeUndefined();
        move(100, 20);
        expect(background('2')?.props.color).toBe('transparent');
        move(100, 60, 'touch');
        expect(background('1')?.props.color).toBe('transparent');
        move(100, 60);
        expect(background('1')?.props.color).toBeUndefined();
        engine.pointerLeave('mouse');
        expect(background('1')?.props.color).toBe('transparent');
        engine.destroy();
    });

    it('keeps only nearby rows mounted while preserving selection and scroll bounds', () => {
        const { engine, canvas, click, snapshot } = setup();
        const change = vi.fn();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: Array.from({ length: 10_000 }, (_, i) => ({
                key: String(i),
                name: `Row ${i}`,
            })),
            selectable: true,
            onSelectionChange: change,
        };
        engine.update([vnode('table', props)]);
        const body = engine.scene.children[0].children[1];
        expect(body.children.length).toBeLessThanOrEqual(5);
        const wheel = (deltaY: number) =>
            engine.wheel({
                currentTarget: canvas,
                clientX: 100,
                clientY: 70,
                deltaY,
                preventDefault: vi.fn(),
            });
        wheel(10_000);
        expect(body.props._scrollTop).toBe(10_000);
        expect(body.children.length).toBeLessThanOrEqual(5);
        expect(snapshot().controls.some((control) => control.label.includes('Row 250'))).toBe(true);
        click(15, 60);
        expect(change).toHaveBeenLastCalledWith(['250']);
        wheel(-10_000);
        wheel(10_000);
        const selected = snapshot().controls.find((control) => control.label.includes('Row 250'));
        expect(selected?.checked).toBe(true);
        engine.update([vnode('table', { ...props, rows: props.rows.slice(0, 2) })]);
        expect(body.props._scrollTop).toBe(20);
        expect(body.children.map((row) => row.props._rawKey)).toEqual(['0', '1']);
        engine.destroy();
    });

    it('selects rows, retains off-page keys, scrolls only the body, and resets on unmount', () => {
        const { engine, canvas, click, snapshot } = setup();
        const change = vi.fn();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [
                { key: 'a', name: 'Alice' },
                { key: 'b', name: 'Bob' },
                { key: 'c', name: 'Carol' },
            ],
            selectable: true,
            defaultSelectedRowKeys: ['other'],
            onSelectionChange: change,
        };
        engine.update([vnode('table', props)]);
        click(15, 60);
        click(15, 95);
        expect(change.mock.calls).toEqual([[['other', 'a']], [['other', 'a', 'b']]]);
        const table = engine.scene.children[0];
        const [header, body] = table.children;
        expect(snapshot().controls.some((control) => control.label.includes('Name: Alice'))).toBe(
            true,
        );
        engine.wheel({
            currentTarget: canvas,
            clientX: 100,
            clientY: 70,
            deltaY: 40,
            preventDefault: vi.fn(),
        });
        expect(header.props._scrollTop).toBe(0);
        expect(body.props._scrollTop).toBeGreaterThan(0);
        engine.update([]);
        engine.update([vnode('table', props)]);
        click(15, 60);
        expect(change).toHaveBeenLastCalledWith(['other', 'a']);
    });

    it('keeps controlled selection unchanged until the owner updates it', () => {
        const { engine, click } = setup();
        const change = vi.fn();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [{ key: 'a', name: 'Alice' }],
            selectable: true,
            selectedRowKeys: [],
            onSelectionChange: change,
        };
        engine.update([vnode('table', props)]);
        click(15, 60);
        click(15, 60);
        expect(change.mock.calls).toEqual([[['a']], [['a']]]);
        engine.update([vnode('table', { ...props, selectedRowKeys: ['a'] })]);
        click(15, 60);
        expect(change).toHaveBeenLastCalledWith([]);
    });

    it('supports accessible row activation and prevents it when disabled', () => {
        const { engine, snapshot } = setup();
        const change = vi.fn();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [{ key: 'a', name: 'Alice' }],
            selectable: true,
            onSelectionChange: change,
        };
        engine.update([vnode('table', props)]);
        const checkbox = snapshot().controls.find((control) =>
            control.label.includes('Name: Alice'),
        );
        expect(checkbox?.label).toContain('Name: Alice');
        checkbox?.activate?.();
        expect(change).toHaveBeenCalledWith(['a']);
        engine.update([vnode('table', { ...props, disabled: true })]);
        const disabled = snapshot().controls.find((control) =>
            control.label.includes('Name: Alice'),
        );
        expect(disabled?.disabled).toBe(true);
        disabled?.activate?.();
        expect(change).toHaveBeenCalledTimes(1);
    });

    it('selects and deselects current rows via the header without losing other keys', () => {
        const { engine, click } = setup();
        const change = vi.fn();
        engine.update([
            vnode('table', {
                width: 200,
                height: 100,
                columns: [{ key: 'name', title: 'Name', width: 120 }],
                rows: [
                    { key: 'a', name: 'Alice' },
                    { key: 'b', name: 'Bob' },
                ],
                selectable: true,
                defaultSelectedRowKeys: ['other'],
                onSelectionChange: change,
            }),
        ]);
        click(15, 20);
        expect(change).toHaveBeenLastCalledWith(['other', 'a', 'b']);
        click(15, 20);
        expect(change).toHaveBeenLastCalledWith(['other']);
    });

    it('does not change controlled header selection until the owner updates it', () => {
        const { engine, click } = setup();
        const change = vi.fn();
        const props = {
            width: 200,
            height: 100,
            columns: [{ key: 'name', title: 'Name', width: 120 }],
            rows: [{ key: 'a', name: 'Alice' }],
            selectable: true,
            selectedRowKeys: ['other'],
            onSelectionChange: change,
        };
        engine.update([vnode('table', props)]);
        click(15, 20);
        click(15, 20);
        expect(change.mock.calls).toEqual([[['other', 'a']], [['other', 'a']]]);
        engine.update([vnode('table', { ...props, selectedRowKeys: ['other', 'a'] })]);
        click(15, 20);
        expect(change).toHaveBeenLastCalledWith(['other']);
    });

    it('navigates and resets the page when the page size changes', () => {
        const { engine, click, snapshot } = setup();
        const calls: unknown[][] = [];
        const props = {
            total: 100,
            onChange: (page: number, size: number) => calls.push(['page', page, size]),
            onPageSizeChange: (size: number) => calls.push(['size', size]),
        };
        engine.update([vnode('pagination', props)]);
        const next = engine.scene.children[0].children.find(
            (child) => child.props._rawKey === 'next',
        );
        if (!next) throw new Error('Missing next page button');
        click(Number(next.props.x) + 10, 15);
        expect(calls).toEqual([['page', 2, 10]]);
        const select = snapshot().controls.find((control) => control.label === 'Items per page');
        if (!select?.change) throw new Error('Missing page size accessibility control');
        select.change('20');
        expect(calls).toEqual([
            ['page', 2, 10],
            ['size', 20],
            ['page', 1, 20],
        ]);
        const children = engine.scene.children[0].children;
        expect(children.find((child) => child.props._rawKey === 'page-1')?.props.disabled).toBe(
            true,
        );
        expect(children.find((child) => child.props._rawKey === 'page-size')?.props.value).toBe(
            '20',
        );
    });

    it('restores a controlled page size when the owner does not accept a change', () => {
        const { engine, snapshot } = setup();
        const change = vi.fn();
        engine.update([
            vnode('pagination', { total: 100, current: 3, pageSize: 10, onChange: change }),
        ]);
        const select = snapshot().controls.find((control) => control.label === 'Items per page');
        if (!select?.change) throw new Error('Missing page size accessibility control');
        select.change('20');
        expect(change).toHaveBeenCalledWith(1, 20);
        const children = engine.scene.children[0].children;
        expect(children.find((child) => child.props._rawKey === 'page-3')?.props.disabled).toBe(
            true,
        );
        expect(children.find((child) => child.props._rawKey === 'page-size')?.props.value).toBe(
            '10',
        );
    });

    it('clamps a shrinking total and discards pagination state on unmount', () => {
        const { engine, click } = setup();
        const props = { total: 100, defaultCurrent: 4 };
        engine.update([vnode('pagination', props)]);
        const previous = engine.scene.children[0].children.find(
            (child) => child.props._rawKey === 'previous',
        );
        if (!previous) throw new Error('Missing previous page button');
        click(Number(previous.props.x) + 10, 15);
        engine.update([vnode('pagination', { ...props, total: 15 })]);
        expect(
            engine.scene.children[0].children.find((child) => child.props._rawKey === 'page-2')
                ?.props.disabled,
        ).toBe(true);
        engine.update([]);
        engine.update([vnode('pagination', props)]);
        expect(
            engine.scene.children[0].children.find((child) => child.props._rawKey === 'page-4')
                ?.props.disabled,
        ).toBe(true);
    });
});
