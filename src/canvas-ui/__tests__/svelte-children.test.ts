import { describe, expect, it, vi } from 'vitest';
import type { ComponentKind } from '../types';
import {
    buildTree,
    createChildScope,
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
        'datePicker',
        'radio',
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

    it('preserves container scopes and registration updates', () => {
        const changed = vi.fn();
        const root = createRootScope(changed);
        const child = createChildScope(root);
        registerNode(root, 'group', { key: 'group' }, child);
        const rect = registerNode(child, 'rect', { key: 'rect' });
        expect(buildTree(root)[0].children).toMatchObject([{ type: 'rect', key: 'rect' }]);
        rect.dispose();
        expect(buildTree(root)[0].children).toEqual([]);
        expect(changed).toHaveBeenCalledTimes(3);
    });

    it('rejects registrations in Button content and inherited child scopes', () => {
        const root = createRootScope(() => {});
        registerNode(root, 'button', { text: 'label' });
        const textOnly = createTextOnlyScope();
        for (const scope of [textOnly, createChildScope(textOnly)]) {
            expect(() => registerNode(scope, 'rect', {})).toThrow('accepts only text children');
            expect(() => registerNode(scope, 'group', {}, createChildScope(scope))).toThrow(
                'accepts only text children',
            );
        }
        expect(buildTree(root)).toMatchObject([{ type: 'button', props: { text: 'label' } }]);
        expect(buildTree(textOnly)).toEqual([]);
    });
});
