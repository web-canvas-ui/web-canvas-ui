import { h, type VNode } from 'vue';
import type { ComponentGuideSnapshotEntry } from '../engine/hit-test';

function uniGuideTransform(entry: ComponentGuideSnapshotEntry): string {
    const [a, b, c, d, e, f] = entry.transform;
    const x = a * entry.x + c * entry.y + e - entry.x;
    const y = b * entry.x + d * entry.y + f - entry.y;
    // uni-app x lacks matrix(), so decompose the linear part into rotations and scales.
    const angle = Math.atan2(2 * (a * c + b * d), a * a + b * b - c * c - d * d) / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const scaleX = Math.hypot(a * cos + c * sin, b * cos + d * sin);
    const rotation = scaleX ? Math.atan2(b * cos + d * sin, a * cos + c * sin) : 0;
    const scaleY = scaleX ? (a * d - b * c) / scaleX : 0;
    const degrees = 180 / Math.PI;
    return `translate(${x}px, ${y}px) rotate(${rotation * degrees}deg) scaleX(${scaleX}) scaleY(${scaleY}) rotate(${-angle * degrees}deg)`;
}

export function renderUniAppGuides(
    width: number,
    height: number,
    grid: boolean,
    bounds: readonly ComponentGuideSnapshotEntry[],
): VNode | null {
    if ((!grid && bounds.length === 0) || width <= 0 || height <= 0) return null;
    const children: VNode[] = [];
    if (grid) {
        for (let x = 0; x < width; x += 50) {
            children.push(
                h('view', {
                    key: `x${x}`,
                    style: {
                        position: 'absolute',
                        left: `${x}px`,
                        top: '0px',
                        width: '1px',
                        height: `${height}px`,
                        backgroundColor:
                            x === 0
                                ? '#dc2626'
                                : x % 100
                                  ? 'rgba(71,85,105,0.14)'
                                  : 'rgba(71,85,105,0.3)',
                    },
                }),
            );
            if (x % 100 === 0)
                children.push(
                    h(
                        'text',
                        {
                            key: `xl${x}`,
                            style: {
                                position: 'absolute',
                                left: `${x + 3}px`,
                                top: '1px',
                                fontSize: '10px',
                                color: '#334155',
                            },
                        },
                        String(x),
                    ),
                );
        }
        for (let y = 0; y < height; y += 50) {
            children.push(
                h('view', {
                    key: `y${y}`,
                    style: {
                        position: 'absolute',
                        left: '0px',
                        top: `${y}px`,
                        width: `${width}px`,
                        height: '1px',
                        backgroundColor:
                            y === 0
                                ? '#16a34a'
                                : y % 100
                                  ? 'rgba(71,85,105,0.14)'
                                  : 'rgba(71,85,105,0.3)',
                    },
                }),
            );
            if (y > 0 && y % 100 === 0)
                children.push(
                    h(
                        'text',
                        {
                            key: `yl${y}`,
                            style: {
                                position: 'absolute',
                                left: '3px',
                                top: `${y + 1}px`,
                                fontSize: '10px',
                                color: '#334155',
                            },
                        },
                        String(y),
                    ),
                );
        }
    }
    for (const entry of bounds) {
        const [left, top, right, bottom] = entry.clipBounds;
        children.push(
            h(
                'view',
                {
                    key: `clip${entry.id}`,
                    style: {
                        position: 'absolute',
                        left: `${left}px`,
                        top: `${top}px`,
                        width: `${Math.max(0, right - left)}px`,
                        height: `${Math.max(0, bottom - top)}px`,
                        overflow: 'hidden',
                    },
                },
                [
                    h(
                        'view',
                        {
                            style: {
                                position: 'absolute',
                                left: `${-left}px`,
                                top: `${-top}px`,
                                width: `${width}px`,
                                height: `${height}px`,
                            },
                        },
                        [
                            h('view', {
                                style: {
                                    position: 'absolute',
                                    left: `${entry.x}px`,
                                    top: `${entry.y}px`,
                                    width: `${entry.width}px`,
                                    height: `${entry.height}px`,
                                    border: '1px solid #e11d48',
                                    boxSizing: 'border-box',
                                    transformOrigin: '0% 0%',
                                    transform: uniGuideTransform(entry),
                                },
                            }),
                            h(
                                'text',
                                {
                                    style: {
                                        position: 'absolute',
                                        left: `${left + 3}px`,
                                        top: `${top + 1}px`,
                                        fontSize: '10px',
                                        color: '#9f1239',
                                    },
                                },
                                `${Math.round(entry.width * 10) / 10} × ${Math.round(entry.height * 10) / 10}`,
                            ),
                        ],
                    ),
                ],
            ),
        );
    }
    return h(
        'view',
        {
            'aria-hidden': 'true',
            style: {
                position: 'absolute',
                left: '0px',
                top: '0px',
                width: `${width}px`,
                height: `${height}px`,
                overflow: 'hidden',
                pointerEvents: 'none',
                zIndex: 10000,
            },
        },
        children,
    );
}
