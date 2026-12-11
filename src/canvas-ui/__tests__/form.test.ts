import React from 'react';
import { h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import { createFormController } from '../components/Form/controller';
import type { UniAppFile } from '../uniapp/runtime';
import { drawText } from '../components/Text';
import { setWorkerThemeColors } from '../components/draw-utils';
import { validateFormField } from '../engine/forms';
import { Button, Form, FormItem, Input, compileChildren } from '../react/components';
import { compileVueChildren } from '../vue/compile';
import { Form as VueForm, FormItem as VueFormItem, Input as VueInput } from '../vue/components';
import type {
    CanvasPointerEvent,
    InputEvents,
    TextControlProps,
    VNode,
    WebInputBridge,
} from '../types';

afterEach(() => {
    vi.unstubAllGlobals();
    setWorkerThemeColors({});
});

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
): VNode {
    return { type, key: null, props, children };
}

function setup() {
    const mounted = new Map<string, InputEvents>();
    const latest = new Map<string, TextControlProps>();
    const bridge: WebInputBridge = {
        mount: (id, props, _layout, events) => {
            mounted.set(id, events);
            latest.set(id, props);
            return () => mounted.delete(id);
        },
        update: (id, props) => {
            latest.set(id, props);
        },
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        destroy: vi.fn(),
    };
    const canvas = {
        width: 400,
        height: 300,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
    } as unknown as HTMLCanvasElement;
    const context = { canvas } as CanvasRenderingContext2D;
    const engine = new CanvasEngine(context, bridge);
    const onSubmit = vi.fn();
    const onInvalid = vi.fn();
    const onReset = vi.fn();
    const onValuesChange = vi.fn();
    const tree = [
        node(
            'form',
            {
                initialValues: { role: 'A', agreement: [], enabled: false },
                onSubmit,
                onInvalid,
                onReset,
                onValuesChange,
            },
            [
                node(
                    'formItem',
                    {
                        name: 'email',
                        y: 0,
                        rules: [
                            { required: true, message: 'Required' },
                            { pattern: /^[^@]+@[^@]+$/, message: 'Invalid email' },
                        ],
                    },
                    [node('input', { placeholder: 'email' })],
                ),
                node('formItem', { name: 'role', y: 80 }, [node('radio', { options: ['A', 'B'] })]),
                node(
                    'formItem',
                    { name: 'agreement', y: 120, rules: [{ required: true, message: 'Agree' }] },
                    [node('checkbox', { options: ['agree'] })],
                ),
                node('formItem', { name: 'enabled', y: 160 }, [node('switch')]),
                node('button', { y: 220, text: 'Submit', formAction: 'submit' }),
                node('button', { x: 140, y: 220, text: 'Reset', formAction: 'reset' }),
            ],
        ),
    ];
    engine.update(tree);
    function click(x: number, y: number) {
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
    }
    function input(value: string) {
        const events = [...mounted.values()][0];
        events.input(value, value.length);
    }
    function error(name: string) {
        const form = engine.scene.children[0];
        return form.children.find((child) => child.props.name === name)?.children.at(-1)?.props
            .text;
    }
    return {
        engine,
        bridge,
        tree,
        mounted,
        latest,
        onSubmit,
        onInvalid,
        onReset,
        onValuesChange,
        click,
        input,
        error,
    };
}

describe('form validation', () => {
    it('retains uni-app path-based files in upload form fields', () => {
        const { engine } = setup();
        const controller = createFormController<UniAppFile>();
        const initial = { name: 'first.png', path: '/first.png', size: 12, type: 'image' };
        const next = { name: 'second.png', path: '/second.png', size: 24, type: 'image' };
        engine.update([
            node('form', { controller, initialValues: { upload: [initial] } }, [
                node('formItem', { name: 'upload' }, [node('upload')]),
            ]),
        ]);
        expect(controller.getFieldValue('upload')).toEqual([initial]);
        controller.setFieldValue('upload', [next]);
        expect(controller.getFieldValue('upload')).toEqual([next]);
        engine.destroy();
    });

    it('updates and resets a GlassInput form field', () => {
        const { engine, mounted, click } = setup();
        const controller = createFormController();
        engine.update([
            node('form', { controller, initialValues: { name: 'Ada' } }, [
                node('formItem', { name: 'name' }, [node('glassInput')]),
                node('button', { y: 80, text: 'Reset', formAction: 'reset' }),
            ]),
        ]);
        [...mounted.values()][0].input('Grace', 5);
        expect(controller.getFieldValue('name')).toBe('Grace');
        click(10, 90);
        expect(controller.getFieldValue('name')).toBe('Ada');
        engine.destroy();
    });

    it.each([
        ['glassRadio', 'A', 'B'],
        ['glassCheckbox', ['A'], ['A', 'B']],
    ] as const)('updates and resets a %s form field', (type, initial, expected) => {
        const { engine, click } = setup();
        const controller = createFormController();
        engine.update([
            node('form', { controller, initialValues: { choice: initial } }, [
                node('formItem', { name: 'choice' }, [node(type, { options: ['A', 'B'] })]),
                node('button', { y: 80, text: 'Reset', formAction: 'reset' }),
            ]),
        ]);
        click(60, 10);
        expect(controller.getFieldValue('choice')).toEqual(expected);
        click(10, 90);
        expect(controller.getFieldValue('choice')).toEqual(initial);
        engine.destroy();
    });

    it('updates and resets a boolean GlassSwitch form field', () => {
        const { engine, click } = setup();
        const controller = createFormController();
        engine.update([
            node('form', { controller, initialValues: { enabled: false } }, [
                node('formItem', { name: 'enabled' }, [node('glassSwitch')]),
                node('button', { y: 80, text: 'Reset', formAction: 'reset' }),
            ]),
        ]);
        click(10, 10);
        expect(controller.getFieldValue('enabled')).toBe(true);
        click(10, 90);
        expect(controller.getFieldValue('enabled')).toBe(false);
        engine.destroy();
    });

    it('updates and resets a numeric GlassSlider form field', () => {
        const { engine, click } = setup();
        const controller = createFormController();
        engine.update([
            node('form', { controller, initialValues: { volume: 20 } }, [
                node('formItem', { name: 'volume' }, [
                    node('glassSlider', { width: 160, min: 0, max: 100, step: 10 }),
                ]),
                node('button', { y: 80, text: 'Reset', formAction: 'reset' }),
            ]),
        ]);
        click(152, 16);
        expect(controller.getFieldValue('volume')).toBe(100);
        click(10, 90);
        expect(controller.getFieldValue('volume')).toBe(20);
        engine.destroy();
    });

    it('updates and resets a GlassTabs form field', () => {
        const { engine, click } = setup();
        const controller = createFormController();
        engine.update([
            node('form', { controller, initialValues: { range: 'day' } }, [
                node('formItem', { name: 'range' }, [
                    node('glassTabs', { options: ['day', 'week'], width: 200 }),
                ]),
                node('button', { y: 80, text: 'Reset', formAction: 'reset' }),
            ]),
        ]);
        click(150, 20);
        expect(controller.getFieldValue('range')).toBe('week');
        click(10, 90);
        expect(controller.getFieldValue('range')).toBe('day');
        engine.destroy();
    });

    it('uses the main-thread theme snapshot without DOM access', () => {
        setWorkerThemeColors({ '--canvas-ui-form-error-color': '#aa1122' });
        const context = {
            canvas: {},
            fillText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawText(context, { text: 'Required', _formErrorText: true });
        expect(context.fillStyle).toBe('#aa1122');
    });

    it('uses the form error theme while honoring explicit errorColor', () => {
        const form = setup();
        form.click(10, 230);
        const item = form.engine.scene.children[0].children.find(
            (child) => child.props.name === 'email',
        );
        const errorProps = item?.children.at(-1)?.props;
        expect(errorProps).toMatchObject({ text: 'Required', _formErrorText: true });

        vi.stubGlobal('getComputedStyle', () => ({
            getPropertyValue: (token: string) =>
                token === '--canvas-ui-form-error-color' ? '#aa1122' : '#123456',
        }));
        const context = {
            canvas: { ownerDocument: {} },
            fillText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawText(context, { text: 'Required', _formErrorText: true });
        expect(context.fillStyle).toBe('#aa1122');
        drawText(context, { text: 'Required', _formErrorText: true, color: '#abcdef' });
        expect(context.fillStyle).toBe('#abcdef');
        drawText(context, { text: 'Normal text' });
        expect(context.fillStyle).toBe('#123456');
        form.tree[0].children[0].props.errorColor = '#abcdef';
        form.engine.update(form.tree);
        expect(item?.children.at(-1)?.props.color).toBe('#abcdef');
    });

    it('handles required, length, regex and custom rules without modifying stateful regexes', () => {
        const regex = /ab/g;
        regex.lastIndex = 1;
        expect(validateFormField('  ', [{ required: true, message: 'Required' }], {})).toBe(
            'Required',
        );
        expect(validateFormField(false, [{ required: true }], {})).toBeDefined();
        expect(validateFormField('a', [{ minLength: 2 }], {})).toBeDefined();
        expect(validateFormField('abc', [{ maxLength: 2 }], {})).toBeDefined();
        expect(validateFormField('ab', [{ pattern: regex }], {})).toBeUndefined();
        expect(regex.lastIndex).toBe(1);
        expect(
            validateFormField(
                'abc',
                [
                    {
                        validator: (_value, values) =>
                            values.other === 'ok' ? undefined : 'Mismatch',
                    },
                ],
                { other: 'no' },
            ),
        ).toBe('Mismatch');
        expect(validateFormField('', [{ validator: () => 'Required by condition' }], {})).toBe(
            'Required by condition',
        );
    });

    it('validates on submit, updates errors on edits, submits and resets all controls', () => {
        const form = setup();
        expect(form.error('email')).toBe('');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith(
            { email: '', role: 'A', agreement: [], enabled: false },
            { email: 'Required', agreement: 'Agree' },
        );
        expect(form.onInvalid).not.toHaveBeenCalled();
        expect(form.error('email')).toBe('Required');
        form.input('invalid');
        expect(form.error('email')).toBe('Invalid email');
        form.input('test@example.com');
        expect(form.error('email')).toBe('');
        form.click(70, 90);
        form.click(10, 130);
        form.click(10, 170);
        expect(form.error('agreement')).toBe('');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({
            email: 'test@example.com',
            role: 'B',
            agreement: ['agree'],
            enabled: true,
        });
        form.click(150, 230);
        expect(form.onReset).toHaveBeenCalledOnce();
        expect([...form.latest.values()][0].value).toBe('');
        expect(form.error('agreement')).toBe('');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenLastCalledWith(
            { email: '', role: 'A', agreement: [], enabled: false },
            { email: 'Required', agreement: 'Agree' },
        );
        expect(form.onInvalid).not.toHaveBeenCalled();
    });

    it('preserves values across updates and drops form state after removal', () => {
        const form = setup();
        form.input('a@b');
        form.engine.update(form.tree);
        form.click(10, 130);
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ email: 'a@b' }));
        form.engine.update([]);
        form.engine.update(form.tree);
        expect([...form.latest.values()][0].value).toBe('');
    });

    it('reports only exceptional errors when validation and exceptions occur together', () => {
        const form = setup();
        form.tree[0].children[0].props.rules = [
            {
                validator: () => {
                    throw new Error('Validator failed');
                },
            },
        ];
        form.engine.update(form.tree);
        form.click(10, 230);
        expect(form.onInvalid).toHaveBeenCalledWith(
            { email: 'Validation failed: Validator failed' },
            { email: '', role: 'A', agreement: [], enabled: false },
        );
        expect(form.error('agreement')).toBe('Agree');
        expect(form.onSubmit).not.toHaveBeenCalled();
    });

    it('rejects duplicate names and incompatible initial values', () => {
        const form = setup();
        const item = node('formItem', { name: 'same' }, [node('input')]);
        expect(() => form.engine.update([node('form', {}, [item, item])])).toThrow('Duplicate');
        expect(() =>
            form.engine.update([node('form', { initialValues: { same: true } }, [item])]),
        ).toThrow('Invalid initial value');
        expect(() => form.engine.update([item])).toThrow('inside <Form>');
    });

    it('supports field names that coincide with object prototype properties', () => {
        const form = setup();
        form.engine.update([
            node('form', { onSubmit: form.onSubmit }, [
                node('formItem', { name: 'toString' }, [node('input')]),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        expect(form.error('toString')).toBe('');
        form.input('value');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenLastCalledWith({ toString: 'value' });
    });

    it('updates bound fields inside a virtual grid instead of reusing stale cached nodes', () => {
        const form = setup();
        form.engine.update([
            node('form', { onSubmit: form.onSubmit }, [
                node(
                    'grid',
                    {
                        virtual: true,
                        columns: 1,
                        cellWidth: 200,
                        cellHeight: 50,
                        height: 100,
                        _gridCacheToken: {},
                    },
                    [node('formItem', { name: 'email' }, [node('input')])],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        form.input('a@b');
        expect([...form.latest.values()].at(-1)?.value).toBe('a@b');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({ email: 'a@b' });
    });

    it('validates on blur and positions errors after the actual control height', () => {
        const form = setup();
        form.engine.update([
            node('form', {}, [
                node('formItem', { name: 'notes', rules: [{ required: true }] }, [
                    node('textarea', { rows: 4, padding: 6, fontSize: 10 }),
                ]),
            ]),
        ]);
        const events = [...form.mounted.values()][0];
        events.blur();
        const item = form.engine.scene.children[0].children[0];
        expect(item.children[1].props.y).toBe(70);
        expect(item.children[1].props.text).toBe('This field is required.');
    });

    it('positions errors below scaled and rotated form controls', () => {
        const form = setup();
        form.engine.update([
            node('form', {}, [
                node('formItem', { name: 'enabled' }, [
                    node('switch', { y: 20, scaleX: 2, scaleY: 2 }),
                ]),
            ]),
        ]);
        let item = form.engine.scene.children[0].children[0];
        expect(item.children[1].props.y).toBe(72);
        form.engine.update([
            node('form', {}, [
                node('formItem', { name: 'enabled' }, [
                    node('switch', { y: 20, scaleX: 2, scaleY: 2, rotation: Math.PI / 2 }),
                ]),
            ]),
        ]);
        item = form.engine.scene.children[0].children[0];
        expect(item.children[1].props.y).toBeCloseTo(112);
    });

    it('binds only the marked control while preserving other children and independent input state', () => {
        const form = setup();
        const controller = createFormController();
        const managedChange = vi.fn();
        const independentChange = vi.fn();
        form.engine.update([
            node(
                'form',
                { controller, onSubmit: form.onSubmit, onValuesChange: form.onValuesChange },
                [
                    node('formItem', { name: 'email', rules: [{ required: true }] }, [
                        node('text', { text: 'Email' }),
                        node('input', {
                            y: 40,
                            defaultValue: 'independent',
                            onChange: independentChange,
                        }),
                        node('input', { y: 90, formItemControl: true, onChange: managedChange }),
                        node('text', { y: 150, text: 'Help' }),
                    ]),
                    node('button', { y: 220, formAction: 'submit' }),
                    node('button', { x: 140, y: 220, formAction: 'reset' }),
                ],
            ),
        ]);
        const item = form.engine.scene.children[0].children[0];
        expect(item.children.map((child) => child.type)).toEqual([
            'text',
            'input',
            'input',
            'text',
            'text',
        ]);
        expect(item.children[4].props.y).toBeCloseTo(128.9);
        const independentId = String(item.children[1].props._canvasInputId);
        const managedId = String(item.children[2].props._canvasInputId);
        form.mounted.get(independentId)!.input('other', 5);
        expect(independentChange).toHaveBeenCalledWith('other');
        expect(controller.getValues()).toEqual({ email: '' });
        form.mounted.get(managedId)!.input('a@b', 3);
        expect(managedChange).toHaveBeenCalledWith('a@b');
        expect(controller.getValues()).toEqual({ email: 'a@b' });
        expect(form.onValuesChange).toHaveBeenCalledTimes(1);
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({ email: 'a@b' });
        form.click(150, 230);
        expect(controller.getValues()).toEqual({ email: '' });
        expect(form.latest.get(independentId)?.value).toBe('other');
    });

    it('selects a sole eligible control and rejects invalid markers', () => {
        const form = setup();
        const item = (children: VNode[]) =>
            node('form', {}, [node('formItem', { name: 'value' }, children)]);
        expect(() =>
            form.engine.update([
                item([
                    node('text', { text: 'Hint' }),
                    node('input'),
                    node('input', { formItemControl: false }),
                ]),
            ]),
        ).not.toThrow();
        expect(() =>
            form.engine.update([item([node('input', { formItemControl: false })])]),
        ).toThrow('requires one direct form control');
        expect(() =>
            form.engine.update([item([node('text', { formItemControl: true }), node('input')])]),
        ).toThrow('must be a boolean on a direct form control');
        expect(() =>
            form.engine.update([item([node('input', { formItemControl: 'true' })])]),
        ).toThrow('must be a boolean on a direct form control');
        expect(() =>
            form.engine.update([item([node('input'), node('group', {}, [node('form')])])]),
        ).toThrow('Nested <Form>');
    });

    it('shows conflicting markers and blocks submission until corrected', () => {
        const form = setup();
        const controller = createFormController();
        const independentChange = vi.fn();
        const item = (secondMarked: boolean) =>
            node('formItem', { name: 'email' }, [
                node('input', {
                    formItemControl: true,
                    defaultValue: 'a@b',
                    onChange: independentChange,
                }),
                node('input', { y: 50, formItemControl: secondMarked }),
            ]);
        const tree = (secondMarked: boolean) =>
            node('form', { controller, onSubmit: form.onSubmit, onInvalid: form.onInvalid }, [
                item(secondMarked),
                node('formItem', { name: 'other', y: 150 }, [
                    node('input', { defaultValue: 'ok' }),
                ]),
                node('button', { y: 220, formAction: 'submit' }),
                node('button', { x: 140, y: 220, formAction: 'reset' }),
            ]);
        form.engine.update([tree(true)]);
        const message = 'Only one control can be marked as formItemControl.';
        const conflict = form.engine.scene.children[0].children[0];
        expect(conflict.children.at(-1)?.props).toMatchObject({
            text: message,
            _formErrorText: true,
        });
        expect(conflict.children.at(-1)?.props.y).toBeCloseTo(88.9);
        expect(controller.getValues()).toEqual({ other: 'ok' });
        const id = String(conflict.children[0].props._canvasInputId);
        form.mounted.get(id)!.input('independent', 11);
        expect(independentChange).toHaveBeenCalledWith('independent');
        form.click(10, 230);
        expect(form.onInvalid).toHaveBeenCalledWith({ email: message }, { other: 'ok' });
        expect(form.onSubmit).not.toHaveBeenCalled();
        form.click(150, 230);
        expect(form.error('email')).toBe(message);
        form.engine.update([tree(false)]);
        expect(form.error('email')).toBe('');
        expect(controller.getValues()).toEqual({ email: 'a@b', other: 'ok' });
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({ email: 'a@b', other: 'ok' });
    });

    it('cancels a pending submission if an unbound item develops a marker conflict', async () => {
        const form = setup();
        let resolveValidation: ((value: string | undefined) => void) | undefined;
        const tree = (marked: boolean) =>
            node('form', { onSubmit: form.onSubmit, onInvalid: form.onInvalid }, [
                node('formItem', { name: 'conflict' }, [
                    node('input', { formItemControl: marked }),
                    node('input', { y: 50, formItemControl: marked }),
                ]),
                node(
                    'formItem',
                    {
                        name: 'other',
                        y: 150,
                        rules: [
                            {
                                validator: () =>
                                    new Promise((resolve) => {
                                        resolveValidation = resolve;
                                    }),
                            },
                        ],
                    },
                    [node('input', { defaultValue: 'ok' })],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]);
        form.engine.update([tree(false)]);
        form.click(10, 230);
        expect(resolveValidation).toBeDefined();
        form.engine.update([tree(true)]);
        resolveValidation!(undefined);
        await Promise.resolve();
        await Promise.resolve();
        expect(form.onSubmit).not.toHaveBeenCalled();
        expect(form.error('conflict')).toBe('Only one control can be marked as formItemControl.');
    });

    it('omits unmarked multiple controls from validation, submission and reset', () => {
        const form = setup();
        const controller = createFormController();
        const change = vi.fn();
        form.engine.update([
            node(
                'form',
                {
                    controller,
                    initialValues: { optional: 'ignored' },
                    onSubmit: form.onSubmit,
                    onInvalid: form.onInvalid,
                    onValuesChange: form.onValuesChange,
                },
                [
                    node('formItem', { name: 'optional', rules: [{ required: true }] }, [
                        node('input', { onChange: change }),
                        node('input', { y: 50, defaultValue: 'independent' }),
                    ]),
                    node('button', { y: 220, formAction: 'submit' }),
                    node('button', { x: 140, y: 220, formAction: 'reset' }),
                ],
            ),
        ]);
        const item = form.engine.scene.children[0].children[0];
        expect(item.children.map((child) => child.type)).toEqual(['input', 'input']);
        const id = String(item.children[0].props._canvasInputId);
        form.mounted.get(id)!.input('independent', 11);
        expect(change).toHaveBeenCalledWith('independent');
        expect(controller.getValues()).toEqual({});
        expect(() => controller.getFieldValue('optional')).toThrow('Unknown form field');
        expect(form.onValuesChange).not.toHaveBeenCalled();
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({});
        expect(form.onInvalid).not.toHaveBeenCalled();
        form.click(150, 230);
        expect(form.latest.get(id)?.value).toBe('independent');
    });

    it('removes previously bound values when multiple controls become unbound', () => {
        const form = setup();
        const controller = createFormController();
        const tree = (children: VNode[]) =>
            node('form', { controller, onSubmit: form.onSubmit }, [
                node('formItem', { name: 'email', rules: [{ required: true }] }, children),
                node('button', { y: 220, formAction: 'submit' }),
            ]);
        form.engine.update([tree([node('input', { formItemControl: true })])]);
        controller.setFieldValue('email', 'a@b');
        form.engine.update([tree([node('input'), node('input', { y: 50 })])]);
        expect(controller.getValues()).toEqual({});
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({});
        form.engine.update([
            tree([
                node('input', { formItemControl: false }),
                node('input', { formItemControl: false }),
            ]),
        ]);
        expect(controller.getValues()).toEqual({});
        form.engine.update([
            tree([node('input', { formItemControl: true }), node('input', { y: 50 })]),
        ]);
        expect(controller.getValues()).toEqual({ email: '' });
    });

    it('preserves keyed controls and values when other children are reordered', () => {
        const form = setup();
        const controller = createFormController();
        const input = { ...node('input', { formItemControl: true }), key: 'input' };
        const hint = { ...node('text', { text: 'Hint' }), key: 'hint' };
        const tree = (children: VNode[]) =>
            node('form', { controller }, [node('formItem', { name: 'email' }, children)]);
        form.engine.update([tree([hint, input])]);
        const item = form.engine.scene.children[0].children[0];
        const managed = item.children[1];
        controller.setFieldValue('email', 'a@b');
        form.engine.update([tree([input, hint])]);
        expect(item.children[0]).toBe(managed);
        expect(controller.getFieldValue('email')).toBe('a@b');
    });

    it('waits for async validation and ignores results after edits or reset', async () => {
        const form = setup();
        const pending: Array<(value: string | undefined) => void> = [];
        form.engine.update([
            node('form', { onSubmit: form.onSubmit, onInvalid: form.onInvalid }, [
                node(
                    'formItem',
                    {
                        name: 'email',
                        rules: [
                            {
                                validator: () =>
                                    new Promise<string | undefined>((resolve) =>
                                        pending.push(resolve),
                                    ),
                            },
                        ],
                    },
                    [node('input')],
                ),
                node('button', { y: 220, formAction: 'submit' }),
                node('button', { x: 140, y: 220, formAction: 'reset' }),
            ]),
        ]);
        form.input('first');
        form.click(10, 230);
        expect(form.onSubmit).not.toHaveBeenCalled();
        form.input('second');
        pending[0]('stale');
        pending[1](undefined);
        await vi.waitFor(() => expect(form.error('email')).toBe(''));
        expect(form.onInvalid).not.toHaveBeenCalled();
        form.click(10, 230);
        pending[2](undefined);
        await vi.waitFor(() => expect(form.onSubmit).toHaveBeenCalledWith({ email: 'second' }));
        form.click(10, 230);
        form.click(150, 230);
        pending[3]('late');
        await vi.waitFor(() => expect(form.error('email')).toBe(''));
        expect(form.onInvalid).not.toHaveBeenCalled();
    });

    it('reports a rejected async validator through onInvalid only', async () => {
        const form = setup();
        form.engine.update([
            node('form', { onInvalid: form.onInvalid, onSubmit: form.onSubmit }, [
                node(
                    'formItem',
                    {
                        name: 'email',
                        rules: [
                            {
                                validator: () => Promise.reject(new Error('Service unavailable')),
                            },
                        ],
                    },
                    [node('input')],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        form.click(10, 230);
        await vi.waitFor(() =>
            expect(form.onInvalid).toHaveBeenCalledWith(
                { email: 'Validation failed: Service unavailable' },
                { email: '' },
            ),
        );
        expect(form.onSubmit).not.toHaveBeenCalled();
    });

    it('reports a thrown synchronous validator through onInvalid only', () => {
        const form = setup();
        form.engine.update([
            node('form', { onInvalid: form.onInvalid, onSubmit: form.onSubmit }, [
                node(
                    'formItem',
                    {
                        name: 'email',
                        rules: [
                            {
                                validator: () => {
                                    throw new Error('Validator failed');
                                },
                            },
                        ],
                    },
                    [node('input')],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        form.click(10, 230);
        const errors = { email: 'Validation failed: Validator failed' };
        expect(form.onInvalid).toHaveBeenCalledWith(errors, { email: '' });
        expect(form.onSubmit).not.toHaveBeenCalled();
        expect(form.error('email')).toBe(errors.email);
    });

    it('reports an async validation message through onSubmit only', async () => {
        const form = setup();
        form.engine.update([
            node('form', { onInvalid: form.onInvalid, onSubmit: form.onSubmit }, [
                node(
                    'formItem',
                    { name: 'email', rules: [{ validator: () => Promise.resolve('Invalid') }] },
                    [node('input')],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        form.click(10, 230);
        await vi.waitFor(() =>
            expect(form.onSubmit).toHaveBeenCalledWith({ email: '' }, { email: 'Invalid' }),
        );
        expect(form.onInvalid).not.toHaveBeenCalled();
    });

    it('does not apply an older blur result after submitting the same value', async () => {
        const form = setup();
        const pending: Array<(value: string | undefined) => void> = [];
        form.engine.update([
            node('form', { onSubmit: form.onSubmit }, [
                node(
                    'formItem',
                    {
                        name: 'email',
                        rules: [
                            {
                                validator: () =>
                                    new Promise<string | undefined>((resolve) =>
                                        pending.push(resolve),
                                    ),
                            },
                        ],
                    },
                    [node('input')],
                ),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        [...form.mounted.values()][0].blur();
        form.click(10, 230);
        pending[1](undefined);
        await vi.waitFor(() => expect(form.onSubmit).toHaveBeenCalledOnce());
        pending[0]('stale');
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(form.error('email')).toBe('');
    });

    it('handles local upload selection, rejection, removal and form submission', () => {
        const form = setup();
        const rejected = vi.fn();
        form.engine.update([
            node('form', { onSubmit: form.onSubmit }, [
                node('formItem', { name: 'files', rules: [{ required: true }] }, [
                    node('upload', {
                        width: 160,
                        multiple: true,
                        accept: '.txt',
                        maxSize: 4,
                        onReject: rejected,
                    }),
                ]),
                node('button', { y: 220, formAction: 'submit' }),
            ]),
        ]);
        const file = new File(['ok'], 'one.txt', { type: 'text/plain' });
        const wrongType = new File(['a'], 'bad.png', { type: 'image/png' });
        const tooLarge = new File(['12345'], 'big.txt', { type: 'text/plain' });
        form.click(10, 10);
        const pick = vi.mocked(form.bridge.pickFiles);
        pick.mock.calls[0][2]([file, wrongType, tooLarge]);
        expect(rejected).toHaveBeenCalledWith([
            { file: wrongType, reason: 'type' },
            { file: tooLarge, reason: 'size' },
        ]);
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({ files: [file] });
        form.click(150, 50);
        form.click(10, 230);
        expect(form.error('files')).toBe('This field is required.');
    });

    it('sets fields through a controller, guards types and detaches on removal', () => {
        const form = setup();
        const controller = createFormController();
        const tree = node(
            'form',
            { controller, onSubmit: form.onSubmit, onValuesChange: form.onValuesChange },
            [
                node('formItem', { name: 'email', rules: [{ required: true }] }, [node('input')]),
                node('formItem', { name: 'choices' }, [node('checkbox', { options: ['A'] })]),
                node('button', { y: 220, formAction: 'submit' }),
            ],
        );
        expect(() => controller.getValues()).toThrow('not attached');
        form.engine.update([tree]);
        form.click(10, 230);
        expect(form.error('email')).toBe('This field is required.');
        controller.setFieldValue('email', 'example@test.com');
        expect(form.error('email')).toBe('');
        controller.setFieldValue('choices', ['A']);
        expect(controller.getValues()).toEqual({ email: 'example@test.com', choices: ['A'] });
        const values = controller.getValues();
        if (Array.isArray(values.choices)) values.choices.length = 0;
        expect(controller.getFieldValue('choices')).toEqual(['A']);
        expect(form.onValuesChange).toHaveBeenLastCalledWith({
            email: 'example@test.com',
            choices: ['A'],
        });
        expect(() => controller.setFieldValue('email', true)).toThrow('Invalid value');
        expect(() => controller.getFieldValue('missing')).toThrow('Unknown form field');
        form.click(10, 230);
        expect(form.onSubmit).toHaveBeenCalledWith({ email: 'example@test.com', choices: ['A'] });
        form.engine.update([node('group', {}, [tree])]);
        expect(controller.getFieldValue('email')).toBe('');
        form.engine.update([]);
        expect(() => controller.getValues()).toThrow('not attached');
    });

    it('rejects attaching one controller to two forms at once', () => {
        const form = setup();
        const controller = createFormController();
        const tree = node('form', { controller }, [
            node('formItem', { name: 'email' }, [node('input')]),
        ]);
        expect(() => form.engine.update([tree, tree])).toThrow('only be attached to one Form');
    });
});

describe('form adapters', () => {
    it('compiles nested React and Vue form components', () => {
        const react = compileChildren(
            React.createElement(
                Form,
                null,
                React.createElement(
                    FormItem,
                    { name: 'email' },
                    React.createElement(Input, { formItemControl: true }),
                ),
                React.createElement(Button, { formAction: 'submit' }),
            ),
        );
        const vue = compileVueChildren(
            h(VueForm, null, () =>
                h(VueFormItem, { name: 'email' }, () => h(VueInput, { 'form-item-control': true })),
            ),
        );
        expect(react[0].children[0].children[0].type).toBe('input');
        expect(react[0].children[0].children[0].props.formItemControl).toBe(true);
        expect(react[0].children[1].props.formAction).toBe('submit');
        expect(vue[0].children[0].children[0].type).toBe('input');
        expect(vue[0].children[0].children[0].props.formItemControl).toBe(true);
    });
});
