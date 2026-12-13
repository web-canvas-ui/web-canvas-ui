import { stepGlassHover } from '../glass-components/spring';
import { FLOATS_PER_VERTEX, type NativeCanvasFrame } from './scene';

export type LensSprings = Map<string, { value: number; target: number; velocity: number }>;

// Only move the lens quad. Hit regions, labels and native editing layers stay in place.
export function advanceLenses(frame: NativeCanvasFrame, springs: LensSprings, dt: number) {
    const present = new Set<string>();
    let vertices: Float32Array | undefined;
    for (const { key, offset, target, dragging, step, stepY = 0, axisX, axisY } of frame.lenses ??
        []) {
        present.add(key);
        const spring = springs.get(key);
        if (!spring) {
            springs.set(key, { value: target, target, velocity: 0 });
            continue;
        }
        spring.target = target;
        if (dragging) {
            spring.value = target;
            spring.velocity = 0;
            continue;
        }
        if (stepGlassHover(spring, dt)) continue;
        vertices ??= frame.vertices.slice();
        const dx = (spring.value - target) * step;
        const dy = (spring.value - target) * stepY;
        const stretch = 1 + Math.min(0.12, Math.abs(spring.velocity) * 0.012);
        const center = (vertices[offset] + vertices[offset + 2 * FLOATS_PER_VERTEX]) / 2;
        const hasAxis = axisX !== undefined || axisY !== undefined;
        const localCenter =
            (vertices[offset + 6] + vertices[offset + 2 * FLOATS_PER_VERTEX + 6]) / 2;
        for (let i = offset; i < offset + 6 * FLOATS_PER_VERTEX; i += FLOATS_PER_VERTEX) {
            if (hasAxis) {
                const localOffset = vertices[i + 6] - localCenter;
                vertices[i] += dx + localOffset * (stretch - 1) * (axisX ?? 0);
                vertices[i + 1] += dy + localOffset * (stretch - 1) * (axisY ?? 0);
            } else {
                vertices[i] = center + dx + (vertices[i] - center) * stretch;
                vertices[i + 1] += dy;
            }
            vertices[i + 6] *= stretch;
            vertices[i + 8] *= stretch;
        }
    }
    for (const key of springs.keys()) if (!present.has(key)) springs.delete(key);
    return vertices ? { ...frame, vertices } : frame;
}
