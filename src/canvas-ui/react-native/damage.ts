import { FLOATS_PER_VERTEX, type NativeCanvasFrame, type NativeClip } from './scene';

// Each rounded rectangle is two triangles. Compare complete quads, including color and radius.
const stride = 6 * FLOATS_PER_VERTEX;

interface Region {
    x: number;
    y: number;
    width: number;
    height: number;
}

export function nativeVertexUpdates(previous: Float32Array | null, next: Float32Array) {
    if (!previous) return next.length ? [{ start: 0, end: next.length }] : [];
    const updates: { start: number; end: number }[] = [];
    for (let start = 0; start < next.length; start += stride) {
        const end = Math.min(start + stride, next.length);
        let changed = end > previous.length;
        for (let i = start; !changed && i < end; i++) changed = previous[i] !== next[i];
        if (!changed) continue;
        const last = updates[updates.length - 1];
        if (last?.end === start) last.end = end;
        else updates.push({ start, end });
    }
    return updates;
}

export function nativeClipScissor(
    clip: NativeClip | undefined,
    logicalWidth: number,
    logicalHeight: number,
    pixelWidth: number,
    pixelHeight: number,
    damage: Region,
): Region | null {
    if (!clip) return damage;
    if (clip.width <= 0 || clip.height <= 0) return null;
    const left = Math.max(damage.x, Math.floor((clip.x / logicalWidth) * pixelWidth));
    const top = Math.max(damage.y, Math.floor((clip.y / logicalHeight) * pixelHeight));
    const right = Math.min(
        damage.x + damage.width,
        Math.ceil(((clip.x + clip.width) / logicalWidth) * pixelWidth),
    );
    const bottom = Math.min(
        damage.y + damage.height,
        Math.ceil(((clip.y + clip.height) / logicalHeight) * pixelHeight),
    );
    return right > left && bottom > top
        ? { x: left, y: top, width: right - left, height: bottom - top }
        : null;
}

export function glassRegions(data: Float32Array, width: number, height: number, damage: Region) {
    const regions = [];
    for (let i = 0; i < data.length; i += stride) {
        if (data[i + 11] <= 0.5) continue;
        let left = width;
        let top = height;
        let right = 0;
        let bottom = 0;
        for (let vertex = i; vertex < i + stride; vertex += FLOATS_PER_VERTEX) {
            const x = ((data[vertex] + 1) * width) / 2;
            const y = ((1 - data[vertex + 1]) * height) / 2;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
        }
        const x = Math.max(0, Math.floor(left));
        const y = Math.max(0, Math.floor(top));
        const clippedRight = Math.min(width, Math.ceil(right));
        const clippedBottom = Math.min(height, Math.ceil(bottom));
        if (clippedRight > x && clippedBottom > y)
            regions.push({
                x,
                y,
                width: clippedRight - x,
                height: clippedBottom - y,
                first: i / FLOATS_PER_VERTEX,
            });
    }
    // A lens reads pixels across its footprint. Rebuild every intersecting lens, including nested ones.
    const affected = new Set<number>();
    let changed = true;
    while (changed) {
        changed = false;
        for (const r of regions) {
            if (
                affected.has(r.first) ||
                r.x >= damage.x + damage.width ||
                r.y >= damage.y + damage.height ||
                r.x + r.width <= damage.x ||
                r.y + r.height <= damage.y
            )
                continue;
            affected.add(r.first);
            const right = Math.max(damage.x + damage.width, r.x + r.width);
            const bottom = Math.max(damage.y + damage.height, r.y + r.height);
            damage.x = Math.min(damage.x, r.x);
            damage.y = Math.min(damage.y, r.y);
            damage.width = right - damage.x;
            damage.height = bottom - damage.y;
            changed = true;
        }
    }
    return regions.filter((r) => affected.has(r.first));
}

export function nativeDamage(
    previous: Float32Array | null,
    next: Float32Array,
    width: number,
    height: number,
) {
    const frame = (vertices: Float32Array) => ({
        vertices,
        batches: [{ start: 0, count: vertices.length / FLOATS_PER_VERTEX }],
    });
    return nativeFrameDamage(
        previous ? frame(previous) : null,
        frame(next),
        width,
        height,
        width,
        height,
    );
}

export function nativeFrameDamage(
    previous: Pick<NativeCanvasFrame, 'vertices' | 'batches'> | null,
    next: Pick<NativeCanvasFrame, 'vertices' | 'batches'>,
    logicalWidth: number,
    logicalHeight: number,
    width: number,
    height: number,
): Region | null {
    if (!previous) return { x: 0, y: 0, width, height };
    const oldVertices = previous.vertices;
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    const canvas = { x: 0, y: 0, width, height };

    function clips(frame: Pick<NativeCanvasFrame, 'batches'>, fromEnd: boolean) {
        let index = fromEnd ? frame.batches.length - 1 : 0;
        return (offset: number) => {
            const vertex = offset / FLOATS_PER_VERTEX;
            while (vertex < frame.batches[index].start) index--;
            while (vertex >= frame.batches[index].start + frame.batches[index].count) index++;
            return frame.batches[index].clip;
        };
    }

    function equal(
        a: number,
        b: number,
        before: NativeClip | undefined,
        after: NativeClip | undefined,
    ) {
        if (
            before?.x !== after?.x ||
            before?.y !== after?.y ||
            before?.width !== after?.width ||
            before?.height !== after?.height
        )
            return false;
        for (let i = 0; i < stride; i++) {
            if (oldVertices[a + i] !== next.vertices[b + i]) return false;
        }
        return true;
    }

    function include(vertices: Float32Array, offset: number, clip: NativeClip | undefined) {
        const scissor = nativeClipScissor(clip, logicalWidth, logicalHeight, width, height, canvas);
        if (!scissor) return;
        let quadLeft = width;
        let quadTop = height;
        let quadRight = 0;
        let quadBottom = 0;
        for (let i = offset; i < offset + stride; i += FLOATS_PER_VERTEX) {
            const x = ((vertices[i] + 1) * width) / 2;
            const y = ((1 - vertices[i + 1]) * height) / 2;
            quadLeft = Math.min(quadLeft, x);
            quadTop = Math.min(quadTop, y);
            quadRight = Math.max(quadRight, x);
            quadBottom = Math.max(quadBottom, y);
        }
        const x = Math.max(scissor.x, Math.floor(quadLeft));
        const y = Math.max(scissor.y, Math.floor(quadTop));
        const endX = Math.min(scissor.x + scissor.width, Math.ceil(quadRight));
        const endY = Math.min(scissor.y + scissor.height, Math.ceil(quadBottom));
        if (endX <= x || endY <= y) return;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, endX);
        bottom = Math.max(bottom, endY);
    }

    let oldEnd = previous.vertices.length;
    let newEnd = next.vertices.length;
    const oldTailClip = clips(previous, true);
    const newTailClip = clips(next, true);
    while (
        oldEnd !== newEnd &&
        oldEnd > 0 &&
        newEnd > 0 &&
        equal(
            oldEnd - stride,
            newEnd - stride,
            oldTailClip(oldEnd - stride),
            newTailClip(newEnd - stride),
        )
    ) {
        oldEnd -= stride;
        newEnd -= stride;
    }
    const oldClip = clips(previous, false);
    const newClip = clips(next, false);
    for (let offset = 0; offset < Math.max(oldEnd, newEnd); offset += stride) {
        const before = offset < oldEnd ? oldClip(offset) : undefined;
        const after = offset < newEnd ? newClip(offset) : undefined;
        if (offset < oldEnd && offset < newEnd && equal(offset, offset, before, after)) continue;
        if (offset < oldEnd) include(previous.vertices, offset, before);
        if (offset < newEnd) include(next.vertices, offset, after);
    }
    return right > left && bottom > top
        ? { x: left, y: top, width: right - left, height: bottom - top }
        : null;
}
