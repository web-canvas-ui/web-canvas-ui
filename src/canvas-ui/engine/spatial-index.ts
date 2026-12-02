import type { Transform } from '../types';

export interface Bounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export function transformBounds(
    transform: Transform,
    x: number,
    y: number,
    width: number,
    height: number,
): Bounds | null {
    if (width < 0 || height < 0) return null;
    const [a, b, c, d, e, f] = transform;
    const originX = a * x + c * y + e;
    const originY = b * x + d * y + f;
    const dx = a * width;
    const dy = b * width;
    const ex = c * height;
    const ey = d * height;
    const left = originX + Math.min(0, dx) + Math.min(0, ex);
    const right = originX + Math.max(0, dx) + Math.max(0, ex);
    const top = originY + Math.min(0, dy) + Math.min(0, ey);
    const bottom = originY + Math.max(0, dy) + Math.max(0, ey);
    if (![left, right, top, bottom].every(Number.isFinite)) return null;
    const padding =
        Math.max(1, Math.abs(left), Math.abs(right), Math.abs(top), Math.abs(bottom)) * 1e-12;
    return {
        left: left - padding,
        top: top - padding,
        right: right + padding,
        bottom: bottom + padding,
    };
}

interface Entry<T> {
    bounds: Bounds;
    value: T;
}

interface Quad<T> {
    bounds: Bounds;
    entries: Entry<T>[];
    children: Quad<T>[] | null;
}

const CAPACITY = 16;
const MAX_DEPTH = 12;

export function containsPoint(bounds: Bounds, x: number, y: number): boolean {
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}

function containsBounds(outer: Bounds, inner: Bounds): boolean {
    return (
        inner.left >= outer.left &&
        inner.right <= outer.right &&
        inner.top >= outer.top &&
        inner.bottom <= outer.bottom
    );
}

function insert<T>(quad: Quad<T>, entry: Entry<T>, depth: number): void {
    if (quad.children) {
        const child = quad.children.find((item) => containsBounds(item.bounds, entry.bounds));
        if (child) {
            insert(child, entry, depth + 1);
            return;
        }
    }
    quad.entries.push(entry);
    if (quad.children || quad.entries.length <= CAPACITY || depth >= MAX_DEPTH) return;
    const { left, top, right, bottom } = quad.bounds;
    const middleX = left + (right - left) / 2;
    const middleY = top + (bottom - top) / 2;
    if (
        !Number.isFinite(middleX) ||
        !Number.isFinite(middleY) ||
        middleX === left ||
        middleX === right ||
        middleY === top ||
        middleY === bottom
    )
        return;
    quad.children = [
        { bounds: { left, top, right: middleX, bottom: middleY }, entries: [], children: null },
        { bounds: { left: middleX, top, right, bottom: middleY }, entries: [], children: null },
        { bounds: { left, top: middleY, right: middleX, bottom }, entries: [], children: null },
        { bounds: { left: middleX, top: middleY, right, bottom }, entries: [], children: null },
    ];
    const entries = quad.entries;
    quad.entries = [];
    for (const item of entries) insert(quad, item, depth);
}

export class SpatialIndex<T> {
    private readonly root: Quad<T> | null;

    constructor(entries: Entry<T>[]) {
        if (!entries.length) {
            this.root = null;
            return;
        }
        const bounds = { ...entries[0].bounds };
        for (const entry of entries) {
            bounds.left = Math.min(bounds.left, entry.bounds.left);
            bounds.top = Math.min(bounds.top, entry.bounds.top);
            bounds.right = Math.max(bounds.right, entry.bounds.right);
            bounds.bottom = Math.max(bounds.bottom, entry.bounds.bottom);
        }
        this.root = { bounds, entries: [], children: null };
        for (const entry of entries) insert(this.root, entry, 0);
    }

    queryPoint(x: number, y: number): T[] {
        const result: T[] = [];
        const visit = (quad: Quad<T>): void => {
            if (!containsPoint(quad.bounds, x, y)) return;
            for (const entry of quad.entries) {
                if (containsPoint(entry.bounds, x, y)) result.push(entry.value);
            }
            quad.children?.forEach(visit);
        };
        if (this.root) visit(this.root);
        return result;
    }
}
