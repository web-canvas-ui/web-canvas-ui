import {
    solidIconParts,
    traceIconOutline,
    tracePath,
    type IconPath,
} from '../components/Icon/icon';

function traceSegments(
    size: number,
    trace: (context: IconPath) => void,
    line: (x1: number, y1: number, x2: number, y2: number) => void,
) {
    if (size <= 0) throw new RangeError('Icon size must be greater than zero.');
    const scale = size / 24;
    let x = 0,
        y = 0,
        startX = 0,
        startY = 0;
    function lineTo(nx: number, ny: number) {
        line(x * scale, y * scale, nx * scale, ny * scale);
        x = nx;
        y = ny;
    }
    function curve(steps: number, sample: (t: number, u: number) => void) {
        for (let i = 1; i <= steps; i++) sample(i / steps, 1 - i / steps);
    }
    const steps = Math.max(8, Math.ceil(Math.sqrt(size) * 2));
    trace({
        moveTo(nx, ny) {
            startX = x = nx;
            startY = y = ny;
        },
        lineTo,
        closePath: () => lineTo(startX, startY),
        quadraticCurveTo(cx, cy, nx, ny) {
            const ax = x,
                ay = y;
            curve(steps, (t, u) =>
                lineTo(
                    u * u * ax + 2 * t * u * cx + t * t * nx,
                    u * u * ay + 2 * t * u * cy + t * t * ny,
                ),
            );
        },
        bezierCurveTo(cx, cy, dx, dy, nx, ny) {
            const ax = x,
                ay = y;
            curve(steps, (t, u) =>
                lineTo(
                    u ** 3 * ax + 3 * t * u * u * cx + 3 * t * t * u * dx + t ** 3 * nx,
                    u ** 3 * ay + 3 * t * u * u * cy + 3 * t * t * u * dy + t ** 3 * ny,
                ),
            );
        },
        ellipse(cx, cy, rx, ry, angle, start, end) {
            const cos = Math.cos(angle),
                sin = Math.sin(angle);
            curve(Math.ceil((steps * Math.abs(end - start)) / 2), (t) => {
                const a = start + t * (end - start);
                const dx = rx * Math.cos(a),
                    dy = ry * Math.sin(a);
                lineTo(cx + dx * cos - dy * sin, cy + dx * sin + dy * cos);
            });
        },
    });
}

export function nativeIconSegments(
    name: string,
    size: number,
    line: (x1: number, y1: number, x2: number, y2: number) => void,
) {
    traceSegments(size, (context) => traceIconOutline(context, name), line);
}

type Segment = [number, number, number, number];
type Interval = [number, number];
type IconRect = { x: number; y: number; width: number; height: number };
type SolidIcon = { rects: IconRect[]; strokes: Segment[] };
const solidCache = new Map<string, SolidIcon | undefined>();

function mergeIntervals(intervals: Interval[]): Interval[] {
    intervals.sort((a, b) => a[0] - b[0]);
    const merged: Interval[] = [];
    for (const [left, right] of intervals) {
        const last = merged[merged.length - 1];
        if (last && left <= last[1]) last[1] = Math.max(last[1], right);
        else if (right > left) merged.push([left, right]);
    }
    return merged;
}

function pathIntervals(segments: Segment[], y: number): Interval[] {
    const crossings: { x: number; direction: number }[] = [];
    for (const [x1, y1, x2, y2] of segments) {
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
            crossings.push({
                x: x1 + ((y - y1) * (x2 - x1)) / (y2 - y1),
                direction: y2 > y1 ? 1 : -1,
            });
        }
    }
    crossings.sort((a, b) => a.x - b.x);
    const intervals: Interval[] = [];
    let winding = 0;
    let start = 0;
    for (const crossing of crossings) {
        const before = winding;
        winding += crossing.direction;
        if (before === 0 && winding !== 0) start = crossing.x;
        else if (before !== 0 && winding === 0) intervals.push([start, crossing.x]);
    }
    return intervals;
}

function circleInterval(x: number, y: number, radius: number, row: number): Interval | undefined {
    const distance = Math.abs(row - y);
    if (distance >= radius) return undefined;
    const half = Math.sqrt(radius * radius - distance * distance);
    return [x - half, x + half];
}

function strokeIntervals(segment: Segment, radius: number, row: number): Interval[] {
    const [x1, y1, x2, y2] = segment;
    const intervals: Interval[] = [];
    for (const [x, y] of [
        [x1, y1],
        [x2, y2],
    ]) {
        const circle = circleInterval(x, y, radius, row);
        if (circle) intervals.push(circle);
    }
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length > 0) {
        const nx = ((y2 - y1) * radius) / length;
        const ny = ((x1 - x2) * radius) / length;
        intervals.push(
            ...pathIntervals(
                [
                    [x1 + nx, y1 + ny, x2 + nx, y2 + ny],
                    [x2 + nx, y2 + ny, x2 - nx, y2 - ny],
                    [x2 - nx, y2 - ny, x1 - nx, y1 - ny],
                    [x1 - nx, y1 - ny, x1 + nx, y1 + ny],
                ],
                row,
            ),
        );
    }
    return intervals;
}

export function nativeSolidIcon(
    name: string,
    size: number,
    strokeWidth: number,
): SolidIcon | undefined {
    const key = `${name}:${size}:${strokeWidth}`;
    if (solidCache.has(key)) return solidCache.get(key);
    const parts = solidIconParts(name);
    if (!parts) return undefined;
    const paths = parts.paths.map((path) => {
        const segments: Segment[] = [];
        traceSegments(
            size,
            (context) => tracePath(context, path),
            (...segment) => segments.push(segment),
        );
        return segments;
    });
    const fills = parts.fill.map((index) => {
        const segments = [...paths[index]];
        const first = segments[0];
        const last = segments[segments.length - 1];
        if (first && last && (first[0] !== last[2] || first[1] !== last[3]))
            segments.push([last[2], last[3], first[0], first[1]]);
        return segments;
    });
    const cuts = parts.cut.flatMap((index) => paths[index]);
    const strokes = paths.flatMap((segments, index) =>
        parts.fill.includes(index) || parts.cut.includes(index) ? [] : segments,
    );
    const scale = size / 24;
    for (const [index, [x, y, radius]] of parts.circles.entries()) {
        if (parts.cutCircles.includes(index)) continue;
        traceSegments(
            size,
            (context) => {
                context.moveTo(x + radius, y);
                context.ellipse(x, y, radius, radius, 0, 0, Math.PI * 2);
            },
            (...segment) => strokes.push(segment),
        );
    }
    const allFill = fills.flat();
    const minY = Math.min(...allFill.flatMap((segment) => [segment[1], segment[3]]));
    const maxY = Math.max(...allFill.flatMap((segment) => [segment[1], segment[3]]));
    const rows = Math.max(1, Math.ceil((maxY - minY) / Math.max(0.25, size / 384)));
    const rowHeight = (maxY - minY) / rows;
    const rects: IconRect[] = [];
    for (let row = 0; row < rows; row++) {
        const top = minY + row * rowHeight;
        const y = top + rowHeight / 2;
        const fill = mergeIntervals(fills.flatMap((path) => pathIntervals(path, y)));
        const cut = mergeIntervals([
            ...cuts.flatMap((segment) => strokeIntervals(segment, strokeWidth * 0.35, y)),
            ...parts.cutCircles.flatMap((index) => {
                const [cx, cy, radius] = parts.circles[index];
                const interval = circleInterval(cx * scale, cy * scale, radius * scale, y);
                return interval ? [interval] : [];
            }),
        ]);
        for (const [left, right] of fill) {
            let cursor = left;
            for (const [cutLeft, cutRight] of cut) {
                if (cutRight <= cursor) continue;
                if (cutLeft >= right) break;
                if (cutLeft > cursor)
                    rects.push({ x: cursor, y: top, width: cutLeft - cursor, height: rowHeight });
                cursor = Math.max(cursor, cutRight);
                if (cursor >= right) break;
            }
            if (cursor < right)
                rects.push({ x: cursor, y: top, width: right - cursor, height: rowHeight });
        }
    }
    const result = { rects, strokes };
    if (solidCache.size >= 256) {
        const oldest = solidCache.keys().next().value;
        if (oldest !== undefined) solidCache.delete(oldest);
    }
    solidCache.set(key, result);
    return result;
}
