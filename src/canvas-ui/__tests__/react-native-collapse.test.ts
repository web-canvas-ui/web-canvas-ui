import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Collapse, CollapseItem } from '../react-native/components/Collapse';
import { Circle } from '../react-native/components/Circle';
import { Rect } from '../react-native/components/Rect';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';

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
