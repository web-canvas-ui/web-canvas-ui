import { describe, expect, it, vi } from 'vitest';
import { drawProgress } from '../components/Progress';
import { circleProgressGeometry } from '../components/Progress/logic';
import { controlSize } from '../engine/nodes';
import { sceneNodeBox } from '../engine/scroll-view';
import { SceneNode } from '../scene';

function makeContext() {
    const calls = {
        canvas: {},
        beginPath: vi.fn(),
        arc: vi.fn(),
        stroke: vi.fn(),
        fill: vi.fn(),
        clip: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        quadraticCurveTo: vi.fn(),
        closePath: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        translate: vi.fn(),
        rotate: vi.fn(),
        roundRect: vi.fn(),
        fillText: vi.fn(),
        strokeStyle: '',
        fillStyle: '',
        lineWidth: 1,
        lineCap: 'butt',
        font: '',
        textAlign: 'start',
        textBaseline: 'alphabetic',
    };
    return { calls, context: calls as unknown as CanvasRenderingContext2D };
}

describe('circular progress', () => {
    it('draws a clamped, clockwise arc and a centered percentage', () => {
        const { context, calls } = makeContext();
        drawProgress(context, {
            type: 'circle',
            width: 100,
            height: 140,
            strokeWidth: 10,
            value: 30,
            min: 20,
            max: 40,
            showText: true,
        });
        expect(calls.arc).toHaveBeenNthCalledWith(1, 50, 70, 45, 0, Math.PI * 2);
        expect(calls.arc).toHaveBeenNthCalledWith(2, 50, 70, 45, -Math.PI / 2, Math.PI / 2);
        expect(calls.stroke).toHaveBeenCalledTimes(2);
        expect(calls.clip).not.toHaveBeenCalled();
        expect(calls.lineWidth).toBe(10);
        expect(calls.lineCap).toBe('round');
        expect(calls.textAlign).toBe('center');
        expect(calls.fillText).toHaveBeenCalledWith('50%', 50, 70);
    });

    it.each([
        { borderRadius: 0, lineCap: 'butt' },
        { borderRadius: 100, lineCap: 'round' },
    ])('uses native $lineCap ends for borderRadius $borderRadius', ({ borderRadius, lineCap }) => {
        const { context, calls } = makeContext();
        drawProgress(context, {
            type: 'circle',
            width: 100,
            strokeWidth: 10,
            borderRadius,
            value: 50,
        });
        expect(calls.stroke).toHaveBeenCalledTimes(2);
        expect(calls.lineCap).toBe(lineCap);
        expect(calls.clip).not.toHaveBeenCalled();
    });

    it('draws custom rounded ends as part of the arc without clipping', () => {
        const { context, calls } = makeContext();
        drawProgress(context, {
            type: 'circle',
            width: 100,
            strokeWidth: 10,
            borderRadius: 2,
            value: 50,
        });
        expect(calls.arc).toHaveBeenNthCalledWith(2, 50, 50, 50, -Math.PI / 2, Math.PI / 2);
        expect(calls.arc).toHaveBeenNthCalledWith(3, 50, 50, 40, Math.PI / 2, -Math.PI / 2, true);
        expect(calls.quadraticCurveTo).toHaveBeenCalledTimes(4);
        expect(calls.fill).toHaveBeenCalledTimes(1);
        expect(calls.clip).not.toHaveBeenCalled();
    });

    it.each([
        { value: -1, arcs: 1, text: '0%' },
        { value: 150, arcs: 2, text: '100%' },
    ])('clamps $text progress', ({ value, arcs, text }) => {
        const { context, calls } = makeContext();
        drawProgress(context, { type: 'circle', value, showText: true });
        expect(calls.arc).toHaveBeenCalledTimes(arcs);
        expect(calls.fillText).toHaveBeenCalledWith(text, 60, 60);
    });

    it('uses the same dimensions for layout and paint, including single-dimension sizes', () => {
        const node = new SceneNode('progress', { type: 'circle', height: 80, value: 50 });
        expect(controlSize(node)).toEqual({ width: 80, height: 80 });
        expect(sceneNodeBox(node)).toEqual({ x: 0, y: 0, width: 80, height: 80 });
        expect(circleProgressGeometry({ width: 60, strokeWidth: 100 })).toMatchObject({
            width: 60,
            height: 60,
            strokeWidth: 30,
        });
        expect(() => circleProgressGeometry({ strokeWidth: 0 })).toThrow(RangeError);
    });
});
