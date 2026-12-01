import { describe, expect, it, vi } from 'vitest';
import { drawIcon, ICON_NAMES } from '../components/Icon';

function makeContext() {
    const operations: { kind: string; composite: GlobalCompositeOperation }[] = [];
    const makeCanvas = () => {
        const canvas = {
            width: 0,
            height: 0,
            ownerDocument: document,
            getContext: vi.fn(),
        };
        const context = {
            canvas,
            lineWidth: 1,
            lineCap: 'butt',
            lineJoin: 'miter',
            strokeStyle: '',
            fillStyle: '',
            globalCompositeOperation: 'source-over' as GlobalCompositeOperation,
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            getTransform: () => ({ a: 2, b: 0, c: 0, d: 2 }),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            bezierCurveTo: vi.fn(),
            quadraticCurveTo: vi.fn(),
            ellipse: vi.fn(),
            arc: vi.fn(),
            closePath: vi.fn(),
            fill: vi.fn(() =>
                operations.push({ kind: 'fill', composite: context.globalCompositeOperation }),
            ),
            stroke: vi.fn(() =>
                operations.push({ kind: 'stroke', composite: context.globalCompositeOperation }),
            ),
            drawImage: vi.fn(),
        };
        canvas.getContext.mockReturnValue(context);
        return { canvas, context };
    };
    const layers: ReturnType<typeof makeCanvas>[] = [];
    const document = {
        createElement: vi.fn(() => {
            const layer = makeCanvas();
            layers.push(layer);
            return layer.canvas;
        }),
    };
    const { context } = makeCanvas();
    return {
        context: context as unknown as CanvasRenderingContext2D,
        operations,
        layers,
        document,
    };
}

describe('icon solid rendering', () => {
    it('renders every built-in icon in both variants', () => {
        const { context } = makeContext();
        for (const name of ICON_NAMES) {
            expect(() => drawIcon(context, { name, variant: 'outline' })).not.toThrow();
            expect(() => drawIcon(context, { name, variant: 'solid' })).not.toThrow();
        }
    });

    it('cuts interior lines and circles on an isolated layer', () => {
        const { context, operations, layers } = makeContext();
        drawIcon(context, { name: 'warning', variant: 'solid', color: 'red' });
        expect(operations).toContainEqual({ kind: 'fill', composite: 'source-over' });
        expect(operations).toContainEqual({ kind: 'stroke', composite: 'destination-out' });
        expect(operations).toContainEqual({ kind: 'fill', composite: 'destination-out' });
        expect(layers).toHaveLength(1);
        expect(layers[0].canvas.width).toBeGreaterThan(24);
        expect(context.globalCompositeOperation).toBe('source-over');
        expect(context.drawImage).toHaveBeenCalledOnce();
    });

    it('fills simple shapes and retains outlines for line-only icons', () => {
        const simple = makeContext();
        drawIcon(simple.context, { name: 'play', variant: 'solid' });
        expect(simple.operations).toEqual([{ kind: 'fill', composite: 'source-over' }]);
        expect(simple.document.createElement).not.toHaveBeenCalled();

        const line = makeContext();
        drawIcon(line.context, { name: 'close', variant: 'solid' });
        expect(line.operations).toEqual([{ kind: 'stroke', composite: 'source-over' }]);
        expect(line.document.createElement).not.toHaveBeenCalled();
    });
});
