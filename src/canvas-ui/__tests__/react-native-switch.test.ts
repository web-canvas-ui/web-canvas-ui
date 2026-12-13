import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { SwitchProps as SharedSwitchProps } from '../components/Switch';
import type { SwitchProps } from '../react-native/components/types';
import {
    createNativeCanvasFrame,
    FLOATS_PER_VERTEX,
    hitTestNativeSwitch,
    type NativeCanvasNode,
} from '../react-native/scene';

describe('React Native Switch contract', () => {
    it('exposes the shared props including form integration', () => {
        expectTypeOf<SwitchProps>().toEqualTypeOf<SharedSwitchProps>();
        const props: SwitchProps = { formItemControl: true, scaleX: 2 };
        expect(props.formItemControl).toBe(true);
    });

    it.each(['switch', 'glassSwitch'] as const)(
        'rejects removed dimensions for %s, including hidden nodes',
        (type) => {
            for (const key of ['width', 'height', 'size']) {
                expect(() =>
                    createNativeCanvasFrame(
                        [{ type, key: 'toggle', hidden: true, props: { [key]: 20 } }],
                        100,
                        100,
                    ),
                ).toThrow(`${type} does not support ${key}; use scaleX/scaleY.`);
            }
        },
    );

    it('skips null removed dimensions like the shared engine', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const frame = createNativeCanvasFrame(
                [{ type: 'switch', key: 'toggle', props: { width: null } }],
                100,
                100,
            );
            expect(frame.switches).toHaveLength(0);
            expect(error).toHaveBeenCalledWith(
                '[canvas-ui] Skipped <Switch>: property "width" is null.',
            );
        } finally {
            error.mockRestore();
        }
    });

    it('uses custom track and thumb colors without changing geometry or controlled state', () => {
        const nodes: NativeCanvasNode[] = [
            {
                type: 'switch',
                key: 'toggle',
                props: {
                    x: 10,
                    y: 12,
                    checked: true,
                    onColor: '#123456',
                    offColor: '#abcdef',
                    thumbColor: '#fedcba',
                },
            },
        ];
        const frame = createNativeCanvasFrame(nodes, 100, 100, null, { toggle: false });
        expect(frame.switches[0]).toMatchObject({
            x: 10,
            y: 12,
            width: 44,
            height: 24,
            checked: true,
            controlled: true,
        });
        expect(Array.from(frame.vertices.slice(2, 6))).toEqual(
            expect.arrayContaining([expect.closeTo(0x12 / 255), expect.closeTo(0x34 / 255)]),
        );
        const thumb = 6 * FLOATS_PER_VERTEX;
        expect(Array.from(frame.vertices.slice(thumb + 2, thumb + 6))).toEqual([
            expect.closeTo(0xfe / 255),
            expect.closeTo(0xdc / 255),
            expect.closeTo(0xba / 255),
            1,
        ]);
        nodes[0].props.checked = false;
        const off = createNativeCanvasFrame(nodes, 100, 100);
        expect(Array.from(off.vertices.slice(2, 6))).toEqual([
            expect.closeTo(0xab / 255),
            expect.closeTo(0xcd / 255),
            expect.closeTo(0xef / 255),
            1,
        ]);
    });

    it('keeps glass colors neutral even if unsupported color props are passed', () => {
        const frame = createNativeCanvasFrame(
            [
                { type: 'glassSwitch', key: 'default', props: { checked: true } },
                {
                    type: 'glassSwitch',
                    key: 'custom',
                    props: {
                        checked: true,
                        onColor: '#ff0000',
                        thumbColor: '#000000',
                    },
                },
            ],
            100,
            100,
        );
        const vertexLength = 12 * FLOATS_PER_VERTEX;
        expect(Array.from(frame.vertices.slice(0, vertexLength))).toEqual(
            Array.from(frame.vertices.slice(vertexLength)),
        );
    });

    it('honors transformed hit areas and disabled state', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'switch',
                    key: 'toggle',
                    props: { defaultChecked: true },
                    transform: [2, 0, 0, 2, 10, 10],
                },
                {
                    type: 'switch',
                    key: 'disabled',
                    props: { x: 120, disabled: true },
                },
            ],
            200,
            100,
            null,
            { toggle: false },
        );
        expect(hitTestNativeSwitch(frame.switches, 20, 20)).toMatchObject({
            key: 'toggle',
            checked: false,
        });
        expect(hitTestNativeSwitch(frame.switches, 130, 10)).toBeNull();
    });
});
