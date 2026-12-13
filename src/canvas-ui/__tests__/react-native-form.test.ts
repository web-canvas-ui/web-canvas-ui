import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createFormController } from '../components/Form/controller';
import { Form, FormItem } from '../react-native/components/Form';
import { GlassTabs } from '../react-native/components/Glass';
import { Button } from '../react-native/components/Button';
import { Text } from '../react-native/components/Text';
import { Group } from '../react-native/components/Group';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';
import { nativePalette } from '../react-native/theme';
import { NativeForms } from '../react-native/forms';

describe('React Native forms', () => {
    it('reuses unchanged branches without forms while updating managed fields', () => {
        const forms = new NativeForms(vi.fn());
        const controller = createFormController();
        const contents = [
            React.createElement(Text, { key: 'one', text: 'One' }),
            React.createElement(Text, { key: 'two', text: 'Two' }),
        ];
        const branch = React.createElement(Group, { key: 'large' }, contents);
        const form = React.createElement(
            Form,
            { key: 'form', controller },
            React.createElement(
                FormItem,
                { name: 'range' },
                React.createElement(GlassTabs, { options: ['a', 'b'], defaultValue: 'a' }),
            ),
        );
        const prepared = () => React.Children.toArray(forms.prepare([branch, form]));
        const first = prepared();
        forms.commit();
        expect(React.isValidElement<{ children: React.ReactNode }>(first[0])).toBe(true);
        if (!React.isValidElement<{ children: React.ReactNode }>(first[0])) throw new Error();
        expect(first[0].props.children).toBe(contents);
        controller.setFieldValue('range', 'b');
        const next = prepared();
        expect(compileChildren(next).find((node) => node.type === 'glassTabs')?.props.value).toBe(
            'b',
        );
        forms.dispose();
    });

    it('binds GlassTabs, callbacks, validation, reset, and the controller', () => {
        const controller = createFormController();
        const change = vi.fn();
        const valuesChange = vi.fn();
        const submit = vi.fn();
        const reset = vi.fn();
        const refresh = vi.fn();
        const forms = new NativeForms(refresh);
        const tree = React.createElement(
            Form,
            {
                controller,
                initialValues: { range: 'day' },
                onSubmit: submit,
                onValuesChange: valuesChange,
                onReset: reset,
            },
            React.createElement(
                FormItem,
                { name: 'range', rules: [{ pattern: /^day$/, message: 'Choose day' }] },
                React.createElement(Text, { text: 'Range' }),
                React.createElement(GlassTabs, {
                    options: ['day', 'week'],
                    formItemControl: true,
                    onChange: change,
                }),
            ),
            React.createElement(Button, { text: 'Submit', formAction: 'submit' }),
            React.createElement(Button, { text: 'Reset', formAction: 'reset' }),
        );
        const render = () => {
            const nodes = compileChildren(forms.prepare(tree));
            forms.commit();
            return nodes;
        };
        let nodes = render();
        expect(controller.getFieldValue('range')).toBe('day');
        const expanded = expandNativeComposites(nodes, new Map(), vi.fn(), nativePalette());
        const week = expanded.nodes.find((node) => node.props.text === 'week');
        (week?.props.onClick as () => void)();
        expect(controller.getValues()).toEqual({ range: 'week' });
        expect(change).toHaveBeenCalledWith('week');
        expect(valuesChange).toHaveBeenCalledWith({ range: 'week' });
        nodes = render();
        expect(nodes.find((node) => node.type === 'glassTabs')?.props.value).toBe('week');
        (nodes.find((node) => node.props.text === 'Submit')?.props.onClick as () => void)();
        expect(submit).toHaveBeenCalledWith({ range: 'week' }, { range: 'Choose day' });
        nodes = render();
        expect(nodes.some((node) => node.props.text === 'Choose day')).toBe(true);
        (nodes.find((node) => node.props.text === 'Reset')?.props.onClick as () => void)();
        expect(controller.getValues()).toEqual({ range: 'day' });
        expect(reset).toHaveBeenCalledOnce();
        controller.setFieldValue('range', 'week');
        expect(valuesChange).toHaveBeenLastCalledWith({ range: 'week' });
        expect(refresh).toHaveBeenCalled();
        forms.dispose();
        expect(() => controller.getValues()).toThrow('not attached');
    });

    it('keeps keyed forms independent across reorder and detaches removed controllers', () => {
        const first = createFormController();
        const second = createFormController();
        const forms = new NativeForms(vi.fn());
        const form = (key: string, controller: typeof first) =>
            React.createElement(
                Form,
                { key, controller },
                React.createElement(
                    FormItem,
                    { name: 'range' },
                    React.createElement(GlassTabs, { options: ['a', 'b'], defaultValue: 'a' }),
                ),
            );
        const a = form('a', first);
        const b = form('b', second);
        forms.prepare([a, b]);
        forms.commit();
        first.setFieldValue('range', 'b');
        forms.prepare([b, a]);
        forms.commit();
        expect(first.getFieldValue('range')).toBe('b');
        expect(second.getFieldValue('range')).toBe('a');
        forms.prepare([b]);
        forms.commit();
        expect(() => first.getValues()).toThrow('not attached');
        expect(second.getFieldValue('range')).toBe('a');
        forms.dispose();
    });

    it('uses the marked direct control and reports ambiguous marked controls', () => {
        const controller = createFormController();
        const invalid = vi.fn();
        const forms = new NativeForms(vi.fn());
        const tabs = (value: string, marked: boolean) =>
            React.createElement(GlassTabs, {
                options: ['a', 'b'],
                defaultValue: value,
                formItemControl: marked,
            });
        const tree = (conflict: boolean) =>
            React.createElement(
                Form,
                { controller, onInvalid: invalid },
                React.createElement(
                    FormItem,
                    { name: 'range' },
                    tabs('a', true),
                    tabs('b', conflict),
                ),
                React.createElement(Button, { text: 'Submit', formAction: 'submit' }),
            );
        forms.prepare(tree(false));
        forms.commit();
        expect(controller.getFieldValue('range')).toBe('a');
        const nodes = compileChildren(forms.prepare(tree(true)));
        forms.commit();
        (nodes.find((node) => node.props.text === 'Submit')?.props.onClick as () => void)();
        expect(invalid).toHaveBeenCalledWith(
            { range: 'Only one control can be marked as formItemControl.' },
            {},
        );
        forms.dispose();
    });

    it('ignores a pending validation after unmount', async () => {
        let resolve!: (value: string | undefined) => void;
        const pending = new Promise<string | undefined>((done) => {
            resolve = done;
        });
        const submit = vi.fn();
        const forms = new NativeForms(vi.fn());
        const tree = React.createElement(
            Form,
            { onSubmit: submit },
            React.createElement(
                FormItem,
                { name: 'range', rules: [{ validator: () => pending }] },
                React.createElement(GlassTabs, { options: ['a'], defaultValue: 'a' }),
            ),
            React.createElement(Button, { text: 'Submit', formAction: 'submit' }),
        );
        const nodes = compileChildren(forms.prepare(tree));
        forms.commit();
        (nodes.find((node) => node.props.text === 'Submit')?.props.onClick as () => void)();
        forms.dispose();
        resolve(undefined);
        await pending;
        await Promise.resolve();
        await Promise.resolve();
        expect(submit).not.toHaveBeenCalled();
    });
});
