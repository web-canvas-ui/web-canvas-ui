import { invertPoint, multiplyTransform } from '../engine/transform';
import { IDENTITY_TRANSFORM, type Transform } from '../types';

export function nativeTransform(
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number,
): Transform {
    const [a, b, c, d] = multiplyTransform(IDENTITY_TRANSFORM, { rotation, scaleX, scaleY });
    return [a, b, c, d, x - a * x - c * y, y - b * x - d * y];
}

export function composeNativeTransforms(parent: Transform, child: Transform): Transform {
    const [a, b, c, d, e, f] = parent;
    const [g, h, i, j, k, l] = child;
    return [
        a * g + c * h,
        b * g + d * h,
        a * i + c * j,
        b * i + d * j,
        a * k + c * l + e,
        b * k + d * l + f,
    ];
}

export function nativePoint(x: number, y: number, transform: Transform) {
    const [a, b, c, d, e, f] = transform;
    return { x: a * x + c * y + e, y: b * x + d * y + f };
}

export function translateNativeTransform(transform: Transform, x: number, y: number): Transform {
    const [a, b, c, d, e, f] = transform;
    return [a, b, c, d, e + x - a * x - c * y, f + y - b * x - d * y];
}

export function nativeLocalPoint(x: number, y: number, transform?: Transform) {
    return transform ? invertPoint(x, y, transform) : { x, y };
}
