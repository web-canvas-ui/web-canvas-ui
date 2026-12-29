import { describe, expect, expectTypeOf, it } from 'vitest';
import type { SwitchProps as SharedSwitchProps } from '../components/Switch';
import type { SwitchProps } from '../react-native/components/types';
import {
    createNativeCanvasFrame,
    FLOATS_PER_VERTEX,
    hitTestNativeSwitch,
    type NativeCanvasNode,
} from '../react-native/scene';
import { applyNativeTheme, nativePalette } from '../react-native/theme';

describe('React Native Switch contract', () => {
    it('renders the current label inside the track for controlled and uncontrolled values', () => {
        const nodes: NativeCanvasNode[] = [
            {
                type: 'switch',
                key: 'toggle',
                props: {
                    x: 10,
                    y: 12,
                    onText: '开启',
                    offText: '关闭',
                    defaultChecked: true,
                },
                transform: [2, 0, 0, 2, 0, 0],
                clip: { x: 0, y: 0, width: 90, height: 90 },
            },
        ];
        const themed = applyNativeTheme(nodes, { mode: 'dark' });
        const on = createNativeCanvasFrame(themed, 200, 200);
        expect(on.textLayers[0]).toMatchObject({
            text: '开启',
            x: 12,
            y: 12,
            width: 16,
            height: 24,
            numberOfLines: 1,
            ellipsizeMode: 'clip',
            accessibilityHidden: true,
            transform: nodes[0].transform,
            clip: nodes[0].clip,
        });
        const off = createNativeCanvasFrame(themed, 200, 200, null, { toggle: false });
        expect(off.textLayers[0]).toMatchObject({
            text: '关闭',
            x: 36,
            width: 16,
            color: nativePalette({ mode: 'dark' })['--canvas-ui-text-color'],
        });
        nodes[0].props.checked = true;
        const controlled = createNativeCanvasFrame(nodes, 200, 200, null, { toggle: false });
        expect(controlled.textLayers[0].text).toBe('开启');
    });

    it('omits absent or unrenderable labels and validates both values', () => {
        const node: NativeCanvasNode = { type: 'switch', key: 'toggle', props: {} };
        expect(createNativeCanvasFrame([node], 100, 100).textLayers).toEqual([]);
        node.props = { width: 20, checked: true, onText: 'on' };
        expect(createNativeCanvasFrame([node], 100, 100).textLayers).toEqual([]);
        node.props = { checked: true, offText: 10 };
        expect(() => createNativeCanvasFrame([node], 100, 100)).toThrow('Switch offText');
    });

    it('renders the active icon instead of text and keeps text on a state without an icon', () => {
        const node: NativeCanvasNode = {
            type: 'switch',
            key: 'toggle',
            props: { onIcon: 'check', onText: 'on', offText: 'off', defaultChecked: true },
        };
        const on = createNativeCanvasFrame([node], 100, 100);
        const plain = createNativeCanvasFrame([{ ...node, props: { checked: true } }], 100, 100);
        expect(on.textLayers).toEqual([]);
        expect(on.vertexCount).toBeGreaterThan(plain.vertexCount);
        const iconXs: number[] = [];
        for (
            let index = plain.vertices.length;
            index < on.vertices.length;
            index += FLOATS_PER_VERTEX
        )
            iconXs.push(((on.vertices[index] + 1) * 100) / 2);
        expect(Math.min(...iconXs)).toBeGreaterThanOrEqual(2);
        expect(Math.max(...iconXs)).toBeLessThanOrEqual(18);
        const off = createNativeCanvasFrame([node], 100, 100, null, { toggle: false });
        expect(off.textLayers[0].text).toBe('off');
        node.props.offIcon = 'close';
        const offWithIcon = createNativeCanvasFrame([node], 100, 100, null, { toggle: false });
        expect(offWithIcon.textLayers).toEqual([]);
        expect(offWithIcon.vertexCount).toBeGreaterThan(off.vertexCount);
        node.props.offIcon = 'unknown';
        expect(() => createNativeCanvasFrame([node], 100, 100)).toThrow('Switch offIcon');
    });

    it('exposes the shared props including form integration', () => {
        expectTypeOf<SwitchProps>().toEqualTypeOf<SharedSwitchProps>();
        const props: SwitchProps = { formItemControl: true, scaleX: 2 };
        expect(props.formItemControl).toBe(true);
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

    it.each(['switch', 'glassSwitch'] as const)('uses custom width and height for %s', (type) => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type,
                    key: 'toggle',
                    props: { x: 10, y: 12, width: 72, height: 40, checked: true },
                },
            ],
            120,
            80,
        );

        expect(frame.switches[0]).toMatchObject({
            x: 10,
            y: 12,
            width: 72,
            height: 40,
        });
        const thumb = 6 * FLOATS_PER_VERTEX;
        expect(frame.vertices[thumb + 8]).toBeCloseTo(34);
        expect(frame.vertices[thumb + 9]).toBeCloseTo(34);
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
