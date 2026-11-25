import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import type {
    AccessibilitySnapshot,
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
    const save = (_id: string, props: TextControlProps, _layout: InputLayout) =>
        text.set(props.placeholder ?? '', props);
    const bridge: WebInputBridge = {
        mount: (id, props, layout) => {
            save(id, props, layout);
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
    return { engine, bridge, text, snapshot: () => snapshot };
}

describe('accessible control descriptors', () => {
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
