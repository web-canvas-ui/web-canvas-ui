import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createFormController } from '../components/Form/controller';
import { Button } from '../react-native/components/Button';
import { Form, FormItem } from '../react-native/components/Form';
import { GlassTabs } from '../react-native/components/Glass';
import { compileChildren } from '../react-native/components/shared';
import { expandNativeComposites } from '../react-native/composites';
import {
    NativeFormFocus,
    NativeFormTouchCoordinator,
    nativeFormBlurTargets,
    observeOutsidePointer,
} from '../react-native/form-focus';
import { NativeForms } from '../react-native/forms';
import { createNativeCanvasFrame, hitTestNativeButton } from '../react-native/scene';

describe('React Native GlassTabs form focus', () => {
    it('validates outside native touches while retaining the deepest touched canvas focus', async () => {
        const coordinator = new NativeFormTouchCoordinator();
        const first = new NativeFormFocus();
        const second = new NativeFormFocus();
        const firstBlur = vi.fn();
        const secondBlur = vi.fn();
        first.update(new Map([['first', firstBlur]]));
        second.update(new Map([['second', secondBlur]]));
        const unsubscribe = coordinator.subscribe(first);
        coordinator.subscribe(second);
        first.focus('first');
        second.focus('second');
        const inside = {};
        coordinator.begin(inside);
        coordinator.inside(inside, first);
        coordinator.inside(inside, second);
        await Promise.resolve();
        expect(firstBlur).toHaveBeenCalledOnce();
        expect(secondBlur).not.toHaveBeenCalled();

        first.focus('first');
        unsubscribe();
        coordinator.begin({});
        await Promise.resolve();
        expect(firstBlur).toHaveBeenCalledOnce();
        expect(secondBlur).toHaveBeenCalledOnce();
    });

    it('blurs once for an outside pointer and removes the listener on cleanup', () => {
        const document = new EventTarget();
        const root = new EventTarget();
        const blur = vi.fn();
        const focus = new NativeFormFocus();
        focus.update(new Map([['tab', blur]]));
        focus.focus('tab');
        const dispose = observeOutsidePointer(
            document,
            () => root,
            () => focus.focus(null),
        );
        const dispatch = (path: EventTarget[]) => {
            const event = new Event('pointerdown');
            event.composedPath = () => path;
            document.dispatchEvent(event);
        };
        dispatch([root, document]);
        expect(blur).not.toHaveBeenCalled();
        dispatch([document]);
        dispatch([document]);
        expect(blur).toHaveBeenCalledOnce();
        focus.focus('tab');
        dispose();
        dispatch([document]);
        expect(blur).toHaveBeenCalledOnce();
    });

    it('validates on accessibility blur and clears errors on a later blur', () => {
        const controller = createFormController();
        const forms = new NativeForms(vi.fn());
        const focus = new NativeFormFocus();
        const tree = React.createElement(
            Form,
            { controller },
            React.createElement(
                FormItem,
                { name: 'range', rules: [{ required: true, message: 'Choose a range' }] },
                React.createElement(GlassTabs, { options: ['day', 'week'] }),
            ),
        );
        const render = () => {
            const roots = compileChildren(forms.prepare(tree));
            forms.commit();
            focus.update(nativeFormBlurTargets(roots));
            const { nodes } = expandNativeComposites(roots, new Map(), vi.fn());
            return { roots, frame: createNativeCanvasFrame(nodes, 300, 100) };
        };
        let { frame } = render();
        const key = frame.buttons[0].key;
        focus.focus(key);
        focus.blur(key);
        expect(render().roots.some((node) => node.props.text === 'Choose a range')).toBe(true);
        controller.setFieldValue('range', 'day');
        ({ frame } = render());
        focus.focus(frame.buttons[0].key);
        focus.blur(frame.buttons[0].key);
        expect(render().roots.some((node) => node.props.text === 'Choose a range')).toBe(false);
        forms.dispose();
    });

    it('validates responder focus transitions once and uses the latest bound callback', () => {
        const validate = vi.fn();
        const controller = createFormController();
        const forms = new NativeForms(vi.fn());
        const focus = new NativeFormFocus();
        const tree = React.createElement(
            Form,
            { controller },
            React.createElement(
                FormItem,
                { name: 'range', rules: [{ validator: validate }] },
                React.createElement(GlassTabs, {
                    options: ['day', 'week'],
                    width: 200,
                    defaultValue: 'day',
                }),
            ),
            React.createElement(Button, { text: 'Other', x: 220 }),
        );
        const render = () => {
            const roots = compileChildren(forms.prepare(tree));
            forms.commit();
            focus.update(nativeFormBlurTargets(roots));
            return createNativeCanvasFrame(
                expandNativeComposites(roots, new Map(), vi.fn()).nodes,
                400,
                100,
            );
        };
        let frame = render();
        const day = hitTestNativeButton(frame.buttons, 50, 20)!;
        const week = hitTestNativeButton(frame.buttons, 150, 20)!;
        focus.focus(day.key);
        week.onClick?.();
        frame = render();
        focus.focus(week.key);
        focus.blur(day.key);
        expect(validate).toHaveBeenCalledTimes(1);
        expect(validate).toHaveBeenLastCalledWith('week', { range: 'week' });
        focus.focus(hitTestNativeButton(frame.buttons, 250, 20)?.key ?? null);
        focus.blur(week.key);
        expect(validate).toHaveBeenCalledTimes(2);
        forms.dispose();
    });
});
