type Surface = {
    canvas: HTMLCanvasElement | OffscreenCanvas;
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
};

const surfaces = new WeakMap<CanvasRenderingContext2D, [Surface, Surface]>();

function createSurface(source: HTMLCanvasElement): Surface {
    if (source.ownerDocument) {
        const canvas = source.ownerDocument.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('GlassButton requires a Canvas 2D backdrop context.');
        return { canvas, context };
    }
    if (typeof OffscreenCanvas !== 'undefined') {
        const canvas = new OffscreenCanvas(1, 1);
        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('GlassButton requires an OffscreenCanvas 2D backdrop context.');
        return { canvas, context };
    }
    throw new Error('GlassButton requires OffscreenCanvas when rendering in a Worker.');
}

function prepare(surface: Surface, width: number, height: number): void {
    if (surface.canvas.width < width) surface.canvas.width = width;
    if (surface.canvas.height < height) surface.canvas.height = height;
    surface.context.setTransform(1, 0, 0, 1, 0, 0);
    surface.context.clearRect(0, 0, surface.canvas.width, surface.canvas.height);
}

export function refractCoordinate(
    position: number,
    extent: number,
    pressed: boolean,
    hovered: boolean | number = false,
): number {
    const relative = (position / extent) * 2 - 1;
    // A monotone inverse lens map: almost unchanged in the middle, magnified near the rim.
    const hoverAmount =
        typeof hovered === 'number' ? Math.max(0, Math.min(1, hovered)) : hovered ? 1 : 0;
    const strength = pressed ? 0.06 : 0.12 + hoverAmount * 0.05;
    return (extent / 2) * (1 + relative * (1 - strength * relative ** 4));
}

export function refractBackdrop(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    pressed: boolean,
    hovered: boolean | number = false,
): { canvas: Surface['canvas']; width: number; height: number } | null {
    if (width === 0 || height === 0) return null;
    if (width < 0 || height < 0)
        throw new RangeError('GlassButton dimensions must be non-negative.');
    const { a, b, c, d, e, f } = context.getTransform();
    const determinant = a * d - b * c;
    if (!determinant) return null;
    const source = context.canvas;
    const left = Math.max(
        0,
        Math.floor(Math.min(e, e + a * width, e + c * height, e + a * width + c * height)),
    );
    const top = Math.max(
        0,
        Math.floor(Math.min(f, f + b * width, f + d * height, f + b * width + d * height)),
    );
    const right = Math.min(
        source.width,
        Math.ceil(Math.max(e, e + a * width, e + c * height, e + a * width + c * height)),
    );
    const bottom = Math.min(
        source.height,
        Math.ceil(Math.max(f, f + b * width, f + d * height, f + b * width + d * height)),
    );
    if (right <= left || bottom <= top) return null;

    const pixelWidth = Math.max(1, Math.min(source.width, Math.ceil(width * Math.hypot(a, b))));
    const pixelHeight = Math.max(1, Math.min(source.height, Math.ceil(height * Math.hypot(c, d))));
    let pair = surfaces.get(context);
    if (!pair) {
        pair = [createSurface(source), createSurface(source)];
        surfaces.set(context, pair);
    }
    const [backdrop, horizontal] = pair;
    prepare(backdrop, pixelWidth, pixelHeight);
    const sx = pixelWidth / width;
    const sy = pixelHeight / height;
    backdrop.context.setTransform(
        (sx * d) / determinant,
        (-sy * b) / determinant,
        (-sx * c) / determinant,
        (sy * a) / determinant,
        (sx * (c * f - d * e)) / determinant,
        (sy * (b * e - a * f)) / determinant,
    );
    backdrop.context.drawImage(
        source,
        left,
        top,
        right - left,
        bottom - top,
        left,
        top,
        right - left,
        bottom - top,
    );

    prepare(horizontal, pixelWidth, pixelHeight);
    const columns = Math.min(128, Math.ceil(pixelWidth / 2));
    for (let index = 0; index < columns; index++) {
        const start = Math.round((index * pixelWidth) / columns);
        const end = Math.round(((index + 1) * pixelWidth) / columns);
        const from = refractCoordinate(start, pixelWidth, pressed, hovered);
        const to = refractCoordinate(end, pixelWidth, pressed, hovered);
        horizontal.context.drawImage(
            backdrop.canvas,
            from,
            0,
            to - from,
            pixelHeight,
            start,
            0,
            end - start,
            pixelHeight,
        );
    }

    prepare(backdrop, pixelWidth, pixelHeight);
    const rows = Math.min(64, pixelHeight);
    for (let index = 0; index < rows; index++) {
        const start = Math.round((index * pixelHeight) / rows);
        const end = Math.round(((index + 1) * pixelHeight) / rows);
        const from = refractCoordinate(start, pixelHeight, pressed, hovered);
        const to = refractCoordinate(end, pixelHeight, pressed, hovered);
        backdrop.context.drawImage(
            horizontal.canvas,
            0,
            from,
            pixelWidth,
            to - from,
            0,
            start,
            pixelWidth,
            end - start,
        );
    }
    return { canvas: backdrop.canvas, width: pixelWidth, height: pixelHeight };
}
