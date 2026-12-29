import { describe, expect, it, vi } from 'vitest';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';
import { createNativeCanvasFrame, type NativeCanvasNode } from '../react-native/scene';

describe('React Native table custom cells', () => {
    it('keeps custom cells interactive and clipped inside a scrolled body', () => {
        const onClick = vi.fn();
        const table: NativeCanvasNode = {
            type: 'table',
            key: 'users',
            props: {
                width: 100,
                height: 100,
                columns: [
                    {
                        key: 'action',
                        title: 'Action',
                        width: 100,
                        renderCell: (_value, row) => ({
                            type: 'button',
                            props: {
                                x: 8,
                                y: 4,
                                width: 64,
                                height: 32,
                                text: 'View',
                                onClick: () => onClick(row.key),
                            },
                        }),
                    },
                ],
                rows: Array.from({ length: 10 }, (_, index) => ({ key: String(index) })),
            },
        };
        const viewport = expandNativeComposites([table], new Map(), () => {}).nodes.find(
            (node) => node.type === 'scrollView',
        );
        if (!viewport?.scrollChildrenAt) throw new Error('Missing Table viewport.');
        const nodes = expandNativeComposites(
            compileChildren(viewport.scrollChildrenAt(120)),
            new Map(),
            () => {},
        ).nodes;
        const frame = createNativeCanvasFrame(nodes, 100, 60);
        const button = frame.buttons.find((item) => item.y === 4);
        expect(button).toMatchObject({
            x: 8,
            clip: { x: 0, y: 0, width: 100, height: 40 },
        });
        button?.onClick?.();
        expect(onClick).toHaveBeenCalledWith('3');
    });

    it('renders and activates a button descriptor inside its table cell', () => {
        const onClick = vi.fn();
        const table: NativeCanvasNode = {
            type: 'table',
            key: 'users',
            props: {
                x: 10,
                y: 15,
                width: 100,
                height: 100,
                columns: [
                    {
                        key: 'action',
                        title: 'Action',
                        width: 100,
                        renderCell: (_value, row) => ({
                            type: 'button',
                            key: 'view',
                            props: {
                                x: 8,
                                y: 4,
                                width: 64,
                                height: 32,
                                text: 'View',
                                onClick: () => onClick(row.key),
                            },
                        }),
                    },
                ],
                rows: [{ key: 'user-1' }],
            },
            children: [],
        };
        const expanded = expandNativeComposites([table], new Map(), () => {});
        const frame = createNativeCanvasFrame(expanded.nodes, 200, 200);
        const button = frame.buttons.find((item) => item.label === 'View');

        expect(button).toMatchObject({ x: 18, y: 59, width: 64, height: 32 });
        button?.onClick?.();
        expect(onClick).toHaveBeenCalledWith('user-1');
    });
});
