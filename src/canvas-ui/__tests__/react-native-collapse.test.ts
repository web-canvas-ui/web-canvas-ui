import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Collapse, CollapseItem } from '../react-native/components/Collapse';
import { Circle } from '../react-native/components/Circle';
import { Rect } from '../react-native/components/Rect';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';
import { nativePalette } from '../react-native/theme';

describe('native collapse body measurement', () => {
    it.each([
        ['rect', React.createElement(Rect, { y: 120, width: 20, height: 40 }), 160],
        ['circle', React.createElement(Circle, { y: 120, radius: 30 }), 150],
    ])('measures %s relative to the item, not the collapse', (_name, child, bodyHeight) => {
        const roots = compileChildren(
            React.createElement(
                Collapse,
                { y: 20, width: 200, activeKeys: ['first'] },
                React.createElement(CollapseItem, { id: 'first', title: 'First', y: 80 }, child),
                React.createElement(CollapseItem, { id: 'second', title: 'Second' }),
            ),
        );
        const result = expandNativeComposites(roots, new Map(), vi.fn());
        expect(result.nodes.find((node) => node.key.endsWith(':header:second'))?.props.y).toBe(
            20 + 40 + Number(bodyHeight) + 1,
        );
    });

    describe('native collapse headers', () => {
        it('applies the configured border radius to header and outline', () => {
            const roots = compileChildren(
                React.createElement(
                    Collapse,
                    { width: 200, borderRadius: 14 },
                    React.createElement(CollapseItem, { id: 'first', title: 'First' }),
                ),
            );
            const nodes = expandNativeComposites(roots, new Map(), vi.fn()).nodes;
            const header = nodes.find((node) => node.key.endsWith(':header:first'));
            const border = nodes.find((node) => node.key.endsWith(':border:first'));

            expect(header?.props.borderRadius).toBe(13);
            expect(border?.props.radius).toBe(14);
        });

        it.each(['light', 'dark'] as const)('uses the selected %s theme colors', (mode) => {
            const roots = compileChildren(
                React.createElement(
                    Collapse,
                    { width: 200 },
                    React.createElement(CollapseItem, { id: 'first', title: 'First' }),
                ),
            );
            const backgrounds = new Set<string>();
            const borders = new Set<string>();
            for (const color of ['blue', 'green', 'purple', 'orange', 'red'] as const) {
                const palette = nativePalette({ mode, color });
                const nodes = expandNativeComposites(roots, new Map(), vi.fn(), palette).nodes;
                const header = nodes.find((node) => node.key.endsWith(':header:first'));
                const border = nodes.find((node) => node.key.endsWith(':border:first'));
                expect(header?.props.backgroundColor).toBe(
                    palette['--canvas-ui-collapse-header-background'],
                );
                expect(border?.props.color).toBe(palette['--canvas-ui-collapse-border']);
                backgrounds.add(palette['--canvas-ui-collapse-header-background']);
                borders.add(palette['--canvas-ui-collapse-border']);
            }
            expect(backgrounds.size).toBe(5);
            expect(borders.size).toBe(5);
        });

        it('keeps the title and indicator separate while preserving colors and toggling', () => {
            const onChange = vi.fn();
            const update = vi.fn();
            const roots = compileChildren(
                React.createElement(
                    Collapse,
                    { width: 200, textColor: '#123456', borderColor: '#654321', onChange },
                    React.createElement(CollapseItem, { id: 'first', title: 'First' }),
                    React.createElement(CollapseItem, {
                        id: 'disabled',
                        title: 'Disabled',
                        disabled: true,
                    }),
                ),
            );
            const nodes = expandNativeComposites(roots, new Map(), update).nodes;
            const header = nodes.find((node) => node.key.endsWith(':header:first'));
            const marker = nodes.find((node) => node.key.endsWith(':marker:first'));
            const border = nodes.find((node) => node.key.endsWith(':border:first'));
            const disabled = nodes.find((node) => node.key.endsWith(':header:disabled'));

            expect(header?.props).toMatchObject({ text: 'First', fontColor: '#123456' });
            expect(marker?.props).toMatchObject({ text: '▸', color: '#123456' });
            expect(border?.props).toMatchObject({ color: '#654321' });
            expect(disabled?.props.disabled).toBe(true);
            if (
                typeof header?.props.onClick !== 'function' ||
                typeof disabled?.props.onClick !== 'function'
            )
                throw new Error('Collapse headers are missing click handlers.');
            header.props.onClick();
            expect(update).toHaveBeenCalledOnce();
            expect(onChange).toHaveBeenCalledWith(['first']);
            disabled.props.onClick();
            expect(onChange).toHaveBeenCalledOnce();
        });
    });

    it('keeps explicit item height authoritative', () => {
        const roots = compileChildren(
            React.createElement(
                Collapse,
                { y: 20, width: 200, activeKeys: ['first'] },
                React.createElement(
                    CollapseItem,
                    { id: 'first', title: 'First', y: 80, height: 50 },
                    React.createElement(Rect, { y: 120, width: 20, height: 40 }),
                ),
                React.createElement(CollapseItem, { id: 'second', title: 'Second' }),
            ),
        );
        const result = expandNativeComposites(roots, new Map(), vi.fn());
        expect(result.nodes.find((node) => node.key.endsWith(':header:second'))?.props.y).toBe(111);
    });
});
