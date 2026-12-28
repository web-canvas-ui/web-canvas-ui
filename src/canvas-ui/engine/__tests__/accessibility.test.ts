import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import type {
    AccessibilitySnapshot,
    InputEvents,
    InputLayout,
    TextControlProps,
    VNode,
    WebInputBridge,
} from '../../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
): VNode {
    return { type, key: null, props, children };
}

function setup() {
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const text = new Map<string, TextControlProps>();
    const layouts = new Map<string, InputLayout>();
    const textEvents = new Map<string, InputEvents>();
    const save = (_id: string, props: TextControlProps, layout: InputLayout) => {
        text.set(props.placeholder ?? '', props);
        layouts.set(props.placeholder ?? '', layout);
    };
    const bridge: WebInputBridge = {
        mount: (id, props, layout, events) => {
            save(id, props, layout);
            textEvents.set(props.placeholder ?? '', events);
            return () => {};
        },
        update: save,
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        syncAccessibility: (next) => {
            snapshot = next;
        },
        destroy: vi.fn(),
    };
    const engine = new CanvasEngine(
        { canvas: { width: 600, height: 400 } } as CanvasRenderingContext2D,
        bridge,
    );
    engine.setAccessibilityEnabled(true);
    return { engine, bridge, text, layouts, textEvents, snapshot: () => snapshot };
}

describe('accessible control descriptors', () => {
    it('mounts GlassInput, preserves selection, and exposes the clear action', () => {
        const { engine, text, textEvents, snapshot } = setup();
        const changed = vi.fn();
        const input = (readOnly = false) =>
            node('glassInput', {
                placeholder: 'Glass name',
                clearable: true,
                readOnly,
                onChange: changed,
            });
        engine.update([input()]);
        expect(snapshot().order[0]).toMatch(/^glassInput:/);
        const events = textEvents.get('Glass name');
        events?.input('Ada', 3);
        events?.selection(1, 3);
        events?.nativeCaret?.(true);
        engine.update([input()]);
        expect(engine.scene.children[0].props).toMatchObject({
            value: 'Ada',
            _selectionActive: true,
            _nativeCaret: true,
        });
        snapshot()
            .controls.find((control) => control.label === 'Clear Glass name')
            ?.activate?.();
        expect(changed).toHaveBeenLastCalledWith('');
        expect(text.get('Glass name')?.value).toBe('');
        engine.update([input(true)]);
        events?.input('blocked', 7);
        expect(changed).toHaveBeenLastCalledWith('');
        engine.destroy();
    });

    it('exposes GlassSlider as a native range and dispatches numeric changes', () => {
        const { engine, snapshot } = setup();
        const onChange = vi.fn();
        engine.update([
            node('glassSlider', {
                ariaLabel: 'Volume',
                min: 10,
                max: 50,
                step: 5,
                defaultValue: 20,
                onChange,
            }),
        ]);
        const slider = snapshot().controls.find((control) => control.label === 'Volume');
        expect(slider).toMatchObject({ kind: 'slider', min: 10, max: 50, step: 5, value: 20 });
        slider?.change?.('30');
        expect(onChange).toHaveBeenCalledExactlyOnceWith(30);
        expect(snapshot().controls.find((control) => control.label === 'Volume')?.value).toBe(30);
        engine.destroy();
    });

    it('exposes GlassTabs as radio options and respects disabled and controlled selections', () => {
        const { engine, snapshot } = setup();
        const onChange = vi.fn();
        const props = {
            options: [
                { label: 'Day', value: 'day' },
                { label: 'Week', value: 'week' },
                { label: 'Month', value: 'month', disabled: true },
            ],
            value: 'day',
            width: 300,
            ariaLabel: 'Range',
            onChange,
        };
        engine.update([node('glassTabs', props)]);
        const controls = snapshot().controls.filter((control) => control.kind === 'radio');
        expect(
            controls.map((control) => [control.label, control.checked, control.disabled]),
        ).toEqual([
            ['Range: Day', true, false],
            ['Range: Week', false, false],
            ['Range: Month', false, true],
        ]);
        expect(controls[0].group).toBe(controls[1].group);
        expect(controls[0].layout.width).toBe(100);
        controls[1].activate?.();
        expect(onChange).toHaveBeenCalledExactlyOnceWith('week');
        expect(engine.scene.children[0].props.value).toBe('day');
        controls[2].activate?.();
        expect(onChange).toHaveBeenCalledTimes(1);
        engine.update([node('glassTabs', { ...props, value: 'week' })]);
        expect(
            snapshot().controls.find((control) => control.label === 'Range: Week')?.checked,
        ).toBe(true);
        engine.destroy();
    });

    it('exposes GlassButton as a semantic button and routes keyboard submit/reset', () => {
        const { engine, snapshot, text, textEvents } = setup();
        const submit = vi.fn();
        const onClick = vi.fn();
        const tree = (disabled = false) => [
            node('form', { initialValues: { name: 'Ada' }, onSubmit: submit }, [
                node('formItem', { name: 'name' }, [node('input', { placeholder: 'Name' })]),
                node('glassButton', { text: 'Submit', formAction: 'submit', onClick, disabled }),
                node('glassButton', { text: 'Reset', formAction: 'reset' }),
            ]),
        ];
        engine.update(tree());
        expect(snapshot().controls.find((control) => control.label === 'Submit')).toMatchObject({
            kind: 'button',
            disabled: false,
        });
        textEvents.get('Name')?.input('Grace', 5);
        snapshot()
            .controls.find((control) => control.label === 'Submit')
            ?.activate?.();
        expect(submit).toHaveBeenCalledWith({ name: 'Grace' });
        expect(onClick).toHaveBeenCalledOnce();
        snapshot()
            .controls.find((control) => control.label === 'Reset')
            ?.activate?.();
        expect(text.get('Name')?.value).toBe('Ada');
        engine.update(tree(true));
        snapshot()
            .controls.find((control) => control.label === 'Submit')
            ?.activate?.();
        expect(submit).toHaveBeenCalledOnce();
        expect(onClick).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('marks table checkboxes and number steppers to hide pointer focus rings', () => {
        const { engine, snapshot } = setup();
        engine.update([
            node('checkbox', {
                options: [{ label: '', value: 'row' }],
                _hidePointerFocusRing: true,
            }),
            node('inputNumber', { placeholder: 'Quantity' }),
        ]);
        const steppers = snapshot().controls.filter((control) =>
            control.label.includes('Quantity'),
        );
        expect(steppers).toHaveLength(2);
        expect(steppers.every((control) => control.hidePointerFocusRing)).toBe(true);
        expect(
            snapshot().controls.find((control) => control.kind === 'checkbox')
                ?.hidePointerFocusRing,
        ).toBe(true);
        engine.destroy();
    });

    it('skips unchanged pointer and wheel snapshots but syncs pending scene changes', () => {
        const syncAccessibility = vi.fn<(snapshot: AccessibilitySnapshot) => void>();
        const onEvent = vi.fn();
        const canvas = {
            width: 200,
            height: 200,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
            setPointerCapture: vi.fn(),
            hasPointerCapture: () => false,
            releasePointerCapture: vi.fn(),
        } as unknown as HTMLCanvasElement;
        const bridge: WebInputBridge = {
            mount: () => () => {},
            update: () => {},
            pickFiles: () => {},
            setOverlayVisible: () => {},
            syncAccessibility,
            destroy: () => {},
        };
        const engine = new CanvasEngine(
            { canvas } as CanvasRenderingContext2D,
            bridge,
            undefined,
            1,
            onEvent,
        );
        engine.setAccessibilityEnabled(true);
        engine.update([
            { type: 'button', key: 'target', props: { width: 20, height: 20 }, children: [] },
        ]);
        const calls = syncAccessibility.mock.calls.length;
        const pointer = {
            currentTarget: canvas,
            clientX: 180,
            clientY: 180,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(pointer);
        engine.pointerUp(pointer);
        engine.wheel({ ...pointer, deltaY: 10 });
        expect(syncAccessibility).toHaveBeenCalledTimes(calls);
        expect(onEvent.mock.calls.map(([event]) => event.type)).toContain('wheel');

        engine.setNodeTransform('target', { x: 40 });
        engine.wheel({ ...pointer, deltaY: 10 });
        expect(syncAccessibility).toHaveBeenCalledTimes(calls + 1);
        expect(syncAccessibility.mock.lastCall?.[0].controls[0].layout.transform[4]).toBe(40);
    });

    it('updates text overlay and clear-button sizes when padding or rows change', () => {
        const { engine, layouts, snapshot } = setup();
        const tree = (padding: number, rows: number) => [
            node('input', {
                placeholder: 'Name',
                value: 'Ada',
                clearable: true,
                fontSize: 20,
                padding,
            }),
            node('textarea', { placeholder: 'Notes', fontSize: 20, padding, rows }),
        ];
        engine.update(tree(5, 2));
        expect(layouts.get('Name')?.height).toBe(37);
        expect(layouts.get('Notes')?.height).toBe(64);
        expect(
            snapshot().controls.find((control) => control.label === 'Clear Name')?.layout.height,
        ).toBe(37);
        expect(
            snapshot().controls.find((control) => control.label === 'Clear Name')?.layout,
        ).toMatchObject({ width: 24, transform: [1, 0, 0, 1, 172, 0] });
        engine.update(tree(10, 3));
        expect(layouts.get('Name')?.height).toBe(47);
        expect(layouts.get('Notes')?.height).toBe(101);
        expect(
            snapshot().controls.find((control) => control.label === 'Clear Name')?.layout.height,
        ).toBe(47);
    });

    it('preserves selection through updates and clears it on editing', () => {
        const { engine, textEvents } = setup();
        const input = () => node('input', { placeholder: 'Name', value: 'hello' });
        engine.update([input()]);
        textEvents.get('Name')?.selection(1, 4);
        expect(engine.scene.children[0].props._selectionActive).toBe(true);
        engine.update([input()]);
        expect(engine.scene.children[0].props._selectionActive).toBe(true);
        textEvents.get('Name')?.input('ho', 1);
        expect(engine.scene.children[0].props._selectionActive).toBe(false);
    });

    it('retains the textarea native caret across scene updates', () => {
        const { engine, textEvents } = setup();
        const textarea = () => node('textarea', { placeholder: 'Notes', value: 'hello' });
        engine.update([textarea()]);
        textEvents.get('Notes')?.nativeCaret?.(true);
        expect(engine.scene.children[0].props._nativeCaret).toBe(true);
        engine.update([textarea()]);
        expect(engine.scene.children[0].props._nativeCaret).toBe(true);
        textEvents.get('Notes')?.nativeCaret?.(false);
        expect(engine.scene.children[0].props._nativeCaret).toBe(false);
    });

    it('updates and clears an input through its accessible button, respecting read-only state', () => {
        const { engine, text, textEvents, snapshot } = setup();
        const change = vi.fn();
        const input = (readOnly = false) =>
            node('input', { placeholder: 'Name', clearable: true, readOnly, onChange: change });
        engine.update([input()]);
        expect(snapshot().controls).toHaveLength(0);
        textEvents.get('Name')?.input('Ada', 3);
        const clear = snapshot().controls.find((control) => control.label === 'Clear Name');
        expect(clear?.pointerInteractive).toBe(true);
        clear?.activate?.();
        expect(change).toHaveBeenLastCalledWith('');
        expect(text.get('Name')?.value).toBe('');
        expect(snapshot().controls).toHaveLength(0);
        textEvents.get('Name')?.input('Grace', 5);
        engine.update([input(true)]);
        expect(snapshot().controls).toHaveLength(0);
        textEvents.get('Name')?.input('changed', 7);
        expect(change).toHaveBeenLastCalledWith('Grace');
        engine.update([input()]);
        expect(text.get('Name')?.value).toBe('Grace');
    });

    it('checks date bounds and forwards valid bounds to the native bridge', () => {
        const { engine, text } = setup();
        engine.update([
            node('datePicker', {
                placeholder: 'Date',
                minDate: '2024-02-29',
                maxDate: '2024-12-31',
            }),
        ]);
        expect(text.get('Date')).toMatchObject({
            minDate: '2024-02-29',
            maxDate: '2024-12-31',
        });
        expect(() => engine.update([node('datePicker', { minDate: '2023-02-29' })])).toThrow(
            'minDate',
        );
        expect(() =>
            engine.update([node('datePicker', { minDate: '2025-01-01', maxDate: '2024-12-31' })]),
        ).toThrow('minDate');
    });

    it('clears form-managed input values before submission', () => {
        const { engine, snapshot } = setup();
        const submit = vi.fn();
        engine.update([
            node('form', { initialValues: { name: 'Ada' }, onSubmit: submit }, [
                node('formItem', { name: 'name' }, [
                    node('input', { placeholder: 'Name', clearable: true }),
                ]),
                node('button', { text: 'Submit', formAction: 'submit' }),
            ]),
        ]);
        snapshot()
            .controls.find((control) => control.label === 'Clear Name')
            ?.activate?.();
        snapshot()
            .controls.find((control) => control.label === 'Submit')
            ?.activate?.();
        expect(submit).toHaveBeenCalledWith({ name: '' });
    });

    it('exposes GlassSwitch as an accessible switch and routes activation', () => {
        const { engine, snapshot } = setup();
        const changed = vi.fn();
        engine.update([
            node('glassSwitch', { ariaLabel: 'Glass notifications', onChange: changed }),
        ]);
        const control = snapshot().controls.find((item) => item.label === 'Glass notifications');
        expect(control).toMatchObject({ kind: 'switch', checked: false });
        control?.activate?.();
        expect(changed).toHaveBeenCalledExactlyOnceWith(true);
        expect(snapshot().controls[0].checked).toBe(true);
        engine.destroy();
    });

    it.each([
        ['glassRadio', 'radio', 'B'],
        ['glassCheckbox', 'checkbox', ['A', 'B']],
    ] as const)('exposes %s options and handles accessible activation', (type, kind, expected) => {
        const { engine, snapshot } = setup();
        const changed = vi.fn();
        engine.update([
            node(type, {
                options: ['A', 'B', { label: 'C', value: 'C', disabled: true }],
                value: kind === 'radio' ? 'A' : ['A'],
                onChange: changed,
            }),
        ]);
        const controls = snapshot().controls.filter((item) => item.kind === kind);
        expect(controls.map((item) => item.label)).toEqual(['A', 'B', 'C']);
        expect(controls[2].disabled).toBe(true);
        controls[1].activate?.();
        expect(changed).toHaveBeenCalledExactlyOnceWith(expected);
        controls[2].activate?.();
        expect(changed).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('exposes controls in scene order and routes actions through existing callbacks', () => {
        const { engine, snapshot } = setup();
        const button = vi.fn();
        const changed = vi.fn();
        engine.update([
            node('input', { placeholder: 'Name' }),
            node('button', { text: 'Submit', onClick: button }),
            node('switch', { ariaLabel: 'Notifications', onChange: changed }),
            node('checkbox', {
                options: ['A', { label: 'B', value: 'b', disabled: true }],
                onChange: changed,
            }),
            node('radio', { options: ['One', 'Two'], onChange: changed }),
            node('slider', {
                ariaLabel: 'Volume',
                min: 0,
                max: 10,
                step: 2,
                value: 4,
                onChange: changed,
            }),
            node('dropdown', { ariaLabel: 'Country', options: ['A', 'B'], onChange: changed }),
        ]);
        let current = snapshot();
        expect(current.order[0]).toMatch(/^input:/);
        expect(current.controls.map((item) => item.label)).toEqual([
            'Submit',
            'Notifications',
            'A',
            'B',
            'One',
            'Two',
            'Volume',
            'Country',
        ]);
        current.controls[0].activate?.();
        expect(button).toHaveBeenCalledOnce();
        current.controls[1].activate?.();
        expect(changed).toHaveBeenLastCalledWith(true);
        current = snapshot();
        expect(current.controls[1].checked).toBe(true);
        current.controls[2].activate?.();
        expect(changed).toHaveBeenLastCalledWith(['A']);
        current = snapshot();
        expect(current.controls[3].disabled).toBe(true);
        current.controls[3].activate?.();
        expect(changed).toHaveBeenCalledTimes(2);
        current.controls[5].activate?.();
        expect(changed).toHaveBeenLastCalledWith('Two');
        current = snapshot();
        current.controls[6].change?.('6');
        expect(changed).toHaveBeenLastCalledWith(6);
        current = snapshot();
        current.controls[7].change?.('B');
        expect(changed).toHaveBeenLastCalledWith('B');
    });

    it('restricts focusable controls to the top dialog and exposes its actions', () => {
        const { engine, snapshot } = setup();
        const cancel = vi.fn();
        const confirm = vi.fn();
        engine.update([
            node('button', { text: 'Background' }),
            node('dialog', { open: true, title: 'Edit', onCancel: cancel, onConfirm: confirm }, [
                node('input', { placeholder: 'Inside' }),
                node('button', { text: 'Inside button' }),
            ]),
        ]);
        const current = snapshot();
        expect(current.dialog?.label).toBe('Edit');
        expect(current.controls.map((item) => item.label)).toEqual([
            'Inside button',
            'Cancel',
            'OK',
        ]);
        expect(current.order[0]).toMatch(/^input:/);
        current.dialog?.cancel();
        current.controls[2].activate?.();
        expect(cancel).toHaveBeenCalledOnce();
        expect(confirm).toHaveBeenCalledOnce();
    });

    it('omits the cancel action when the dialog hides its cancel button', () => {
        const { engine, snapshot } = setup();
        engine.update([node('dialog', { open: true, hideCancelButton: true })]);
        expect(snapshot().controls.map((item) => item.label)).toEqual(['OK']);
    });

    it('does not expose controls in closed or nested dialogs that are not drawn', () => {
        const { engine, snapshot } = setup();
        engine.update([node('dialog', { open: false }, [node('button', { text: 'Hidden' })])]);
        expect(snapshot().controls).toEqual([]);
        engine.update([
            node('dialog', { open: true }, [
                node('button', { text: 'Visible' }),
                node('dialog', { open: true }, [node('button', { text: 'Nested' })]),
            ]),
        ]);
        expect(snapshot().controls.map((item) => item.label)).toEqual(['Visible', 'Cancel', 'OK']);
    });

    it('forwards form validation errors to text and choice semantics', () => {
        const { engine, text, snapshot } = setup();
        engine.update([
            node('form', {}, [
                node(
                    'formItem',
                    { name: 'email', rules: [{ required: true, message: 'Enter email' }] },
                    [node('input', { placeholder: 'Email' })],
                ),
                node(
                    'formItem',
                    { name: 'agreement', rules: [{ required: true, message: 'Required' }] },
                    [node('checkbox', { options: ['Agree'] })],
                ),
                node('button', { text: 'Submit', formAction: 'submit' }),
            ]),
        ]);
        snapshot()
            .controls.find((item) => item.label === 'Submit')
            ?.activate?.();
        expect(text.get('Email')).toMatchObject({ _formError: 'Enter email' });
        expect(snapshot().controls.find((item) => item.label === 'Agree')?.error).toBe('Required');
    });

    it('updates and validates form dropdown values when selecting and clearing', () => {
        const { engine, snapshot } = setup();
        const submit = vi.fn();
        engine.update([
            node('form', { onSubmit: submit }, [
                node('formItem', { name: 'fruit', rules: [{ required: true }] }, [
                    node('dropdown', {
                        ariaLabel: 'Fruit',
                        searchable: true,
                        clearable: true,
                        options: ['Apple'],
                    }),
                ]),
                node('button', { text: 'Submit', formAction: 'submit' }),
            ]),
        ]);
        snapshot()
            .controls.find((item) => item.label === 'Search Fruit')
            ?.activate?.();
        snapshot()
            .controls.find((item) => item.kind === 'search')
            ?.change?.('app');
        snapshot()
            .controls.find((item) => item.kind === 'select')
            ?.change?.('Apple');
        snapshot()
            .controls.find((item) => item.label === 'Submit')
            ?.activate?.();
        expect(submit).toHaveBeenCalledWith({ fruit: 'Apple' });
        snapshot()
            .controls.find((item) => item.label === 'Clear Fruit')
            ?.activate?.();
        expect(snapshot().controls.find((item) => item.kind === 'select')?.error).toBe(
            'This field is required.',
        );
    });

    it('exposes file removal as a keyboard action', () => {
        const { engine, bridge, snapshot } = setup();
        const changed = vi.fn();
        const file = new File(['a'], 'example.txt', { type: 'text/plain' });
        engine.update([node('upload', { onChange: changed })]);
        snapshot().controls[0].activate?.();
        vi.mocked(bridge.pickFiles).mock.calls[0][2]([file]);
        expect(snapshot().controls.map((item) => item.label)).toEqual([
            'Choose File',
            'Remove example.txt',
        ]);
        snapshot().controls[1].activate?.();
        expect(changed).toHaveBeenLastCalledWith([]);
        expect(snapshot().controls.map((item) => item.label)).toEqual(['Choose File']);
    });
});
