import { describe, expect, it, vi } from 'vitest';
import type { ComponentKind } from '../types';
import {
    buildTree,
    createChildScope,
    createDeferredChildScope,
    createRootScope,
    createTextOnlyScope,
    registerNode,
} from '../svelte/registry';

describe('Svelte child registration', () => {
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

        const registration = registerNode(scope, kind, { key: 'one', text: 'original' });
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
