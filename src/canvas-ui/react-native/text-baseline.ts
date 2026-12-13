import type { NativeTextLayer } from './scene';

export function nativeAlphabeticTextTranslation(line: { y: number; ascender: number }): number {
    if (!Number.isFinite(line.y) || !Number.isFinite(line.ascender) || line.ascender < 0)
        throw new Error('React Native text baseline measurement is invalid.');
    return -line.y - line.ascender;
}

export function nativeWebTextBaselineOffset(
    context: CanvasRenderingContext2D,
    layer: Pick<NativeTextLayer, 'baseline' | 'fontFamily' | 'fontSize' | 'fontWeight'>,
): number {
    if (!layer.baseline || layer.baseline === 'top') return 0;
    context.save();
    try {
        context.font = `${layer.fontWeight === 'bold' ? 'bold ' : ''}${layer.fontSize}px ${layer.fontFamily}`;
        context.textBaseline = 'top';
        const top = context.measureText('Mg').actualBoundingBoxAscent;
        context.textBaseline = layer.baseline;
        const selected = context.measureText('Mg').actualBoundingBoxAscent;
        if (!Number.isFinite(top) || !Number.isFinite(selected))
            throw new Error('Canvas text baseline measurements are unavailable.');
        return top - selected;
    } finally {
        context.restore();
    }
}
