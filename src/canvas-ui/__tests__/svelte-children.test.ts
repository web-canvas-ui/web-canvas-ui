import { describe, expect, it, vi } from 'vitest';
import type { ComponentKind } from '../types';
import { reuseVirtualGrids } from '../engine/vnodes';
import {
    buildTree,
    createBatchedRootScope,
    createChildScope,
    createDeferredChildScope,
    createRootScope,
    createTextOnlyScope,
    registerNode,
} from '../svelte/registry';

describe('Svelte child registration', () => {
    it('forwards reactive GlassTabs active colors', () => {
        const root = createRootScope(() => {});
        const tabs = registerNode(root, 'glassTabs', {
            options: ['Day', 'Week'],
            activeColor: '#722ed1',
        });
        expect(buildTree(root)[0].props.activeColor).toBe('#722ed1');
        tabs.update({ options: ['Day', 'Week'], activeColor: '#389e0d' });
        expect(buildTree(root)[0].props.activeColor).toBe('#389e0d');
    });

    it('coalesces synchronous updates and submits the latest scene', async () => {
        const scenes: unknown[] = [];
        const root = createBatchedRootScope(() => scenes.push(buildTree(root)));
        const slider = registerNode(root, 'slider', { value: 1 });
        slider.update({ value: 2 });
        slider.update({ value: 3 });
        expect(scenes).toEqual([]);
        await Promise.resolve();
        expect(scenes).toHaveLength(1);
        expect(scenes[0]).toMatchObject([{ type: 'slider', props: { value: 3 } }]);

        slider.update({ value: 4 });
        await Promise.resolve();
        expect(scenes).toHaveLength(2);
    });

    it('reuses unchanged virtual grids and invalidates them on nested changes', () => {
        const root = createRootScope(() => {});
        const gridScope = createChildScope(root);
        const itemScope = createChildScope(gridScope);
        registerNode(root, 'grid', { virtual: true }, gridScope);
        registerNode(gridScope, 'gridItem', {}, itemScope);
        const text = registerNode(itemScope, 'text', { text: 'first' });
        const slider = registerNode(root, 'slider', { value: 1 });
        const first = buildTree(root)[0];

        slider.update({ value: 2 });
        expect(buildTree(root)[0]).toBe(first);

        text.update({ text: 'second' });
        const second = buildTree(root)[0];
        expect(second).not.toBe(first);
        expect(second.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(second.children[0].children[0].props.text).toBe('second');
        expect(first.children[0].children[0].props.text).toBe('first');

        text.dispose();
        const third = buildTree(root)[0];
        expect(third.props._gridCacheToken).not.toBe(second.props._gridCacheToken);
        expect(third.children[0].children).toEqual([]);
    });

    it('reuses a virtual grid after an equivalent registration update', () => {
        const root = createRootScope(() => {});
        const gridScope = createChildScope(root);
        registerNode(root, 'grid', { virtual: true }, gridScope);
        const text = registerNode(gridScope, 'text', { text: 'first' });
        const first = buildTree(root);
        text.update({ text: 'first' });
        const repeated = reuseVirtualGrids(buildTree(root), first);
        expect(repeated[0]).toBe(first[0]);
        text.update({ text: 'second' });
        const changed = reuseVirtualGrids(buildTree(root), repeated);
        expect(changed[0]).not.toBe(first[0]);
        expect(changed[0].children[0].props.text).toBe('second');
    });

    const leafKinds: ComponentKind[] = [
        'rect',
        'circle',
        'text',
        'input',
        'inputNumber',
        'datePicker',
        'radio',
        'glassTabs',
        'glassSlider',
        'glassSwitch',
        'glassRadio',
        'glassCheckbox',
        'glassInput',
        'checkbox',
        'upload',
        'textarea',
        'dropdown',
        'slider',
        'switch',
        'image',
        'icon',
        'progress',
        'customDraw',
        'canvasView',
        'video',
    ];

    it.each(leafKinds)('rejects children on %s before registering or updating', (kind) => {
        const changed = vi.fn();
        const scope = createRootScope(changed);
        const children = () => {};
        expect(() => registerNode(scope, kind, { children })).toThrow('does not accept children');
        expect(buildTree(scope)).toEqual([]);
        expect(changed).not.toHaveBeenCalled();

        const registration = registerNode(scope, kind, {
            key: 'one',
            text: 'original',
        });
        expect(() => registration.update({ children })).toThrow('does not accept children');
        expect(buildTree(scope)[0]).toMatchObject({
            key: 'one',
            props: { text: 'original' },
            children: [],
        });
        expect(changed).toHaveBeenCalledTimes(1);
    });

    it('recommends the text prop for Text', () => {
        const scope = createRootScope(() => {});
        expect(() => registerNode(scope, 'text', { children: () => {} })).toThrow(
            'Use the text prop instead',
        );
        registerNode(scope, 'text', { text: 'hello' });
        expect(buildTree(scope)[0].props.text).toBe('hello');
    });

    it.each(['group', 'glassCard', 'scrollView', 'stack', 'flex'] as const)(
        'preserves %s container scopes and registration updates',
        (kind) => {
            const changed = vi.fn();
            const root = createRootScope(changed);
            const child = createChildScope(root);
            registerNode(root, kind, { key: 'group' }, child);
            const rect = registerNode(child, 'rect', { key: 'rect' });
            expect(buildTree(root)[0].children).toMatchObject([{ type: 'rect', key: 'rect' }]);
            rect.dispose();
            expect(buildTree(root)[0].children).toEqual([]);
            expect(changed).toHaveBeenCalledTimes(3);
        },
    );

    it.each(['button', 'glassButton'] as const)(
        'rejects registrations in %s content and inherited child scopes',
        (kind) => {
            const root = createRootScope(() => {});
            registerNode(root, kind, { text: 'label', children: () => {} });
            const textOnly = createTextOnlyScope();
            for (const scope of [textOnly, createChildScope(textOnly)]) {
                expect(() => registerNode(scope, 'rect', {})).toThrow('accepts only text children');
                expect(() => registerNode(scope, 'group', {}, createChildScope(scope))).toThrow(
                    'accepts only text children',
                );
            }
            expect(buildTree(root)).toMatchObject([{ type: kind, props: { text: 'label' } }]);
            expect(buildTree(textOnly)).toEqual([]);
        },
    );

    it('coalesces popup registration until its trigger and content are present', async () => {
        const changed = vi.fn();
        const root = createRootScope(changed);
        const child = createDeferredChildScope(root);
        registerNode(root, 'popover', {}, child, child.changed);
        registerNode(child, 'button', { text: 'Open' });
        registerNode(child, 'popoverContent', { width: 100, height: 80 }, createChildScope(child));
        expect(changed).not.toHaveBeenCalled();
        await Promise.resolve();
        expect(changed).toHaveBeenCalledOnce();
        expect(buildTree(root)[0].children.map((node) => node.type)).toEqual([
            'button',
            'popoverContent',
        ]);
    });
});
