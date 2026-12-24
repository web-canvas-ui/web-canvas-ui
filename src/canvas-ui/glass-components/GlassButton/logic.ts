type Surface = {
    canvas: HTMLCanvasElement | OffscreenCanvas;
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    usedWidth: number;
    usedHeight: number;
};

const surfaces = new WeakMap<CanvasRenderingContext2D, [Surface, Surface]>();
const glassSurfaces = new WeakMap<CanvasRenderingContext2D, Surface>();
const surfaceFactories = new WeakMap<CanvasRenderingContext2D, () => Surface['canvas']>();
export type GlassShadow = {
    width: number;
    height: number;
    radius: number;
    color: string;
    blur: number;
    offsetY: number;
};
const shadowRenderers = new WeakMap<CanvasRenderingContext2D, (shadow: GlassShadow) => void>();
const GLASS_SURFACE_PIXEL_LIMIT = 4_000_000;
const GLASS_SURFACE_DIMENSION_LIMIT = 8192;
const REFRACTION_MAX_COLUMNS = 64;
const REFRACTION_MAX_ROWS = 32;
const REFRACTION_PIXELS_PER_SLICE = 4;
const MOTION_REFRACTION_PIXELS_PER_SLICE = 8;
const MOTION_REFRACTION_MAX_COLUMNS = 32;
const MOTION_REFRACTION_MAX_ROWS = 16;

export function registerGlassSurfaceFactory(
    context: CanvasRenderingContext2D,
    factory: () => Surface['canvas'],
    drawShadow?: (shadow: GlassShadow) => void,
): () => void {
    surfaceFactories.set(context, factory);
    if (drawShadow) shadowRenderers.set(context, drawShadow);
    else shadowRenderers.delete(context);
    surfaces.delete(context);
    glassSurfaces.delete(context);
    return () => {
        if (surfaceFactories.get(context) !== factory) return;
        surfaceFactories.delete(context);
        shadowRenderers.delete(context);
        surfaces.delete(context);
        glassSurfaces.delete(context);
    };
}

export function glassShadowRenderer(
    context: CanvasRenderingContext2D,
): ((shadow: GlassShadow) => void) | undefined {
    return shadowRenderers.get(context);
}

function createSurface(sourceContext: CanvasRenderingContext2D): Surface {
    const factory = surfaceFactories.get(sourceContext);
    if (factory) {
        const canvas = factory();
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Glass rendering requires an offscreen Canvas 2D context.');
        return { canvas, context, usedWidth: 0, usedHeight: 0 };
    }
    const source = sourceContext.canvas;
    if (source.ownerDocument) {
        const canvas = source.ownerDocument.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Glass rendering requires a Canvas 2D backdrop context.');
        return { canvas, context, usedWidth: 0, usedHeight: 0 };
    }
    if (typeof OffscreenCanvas !== 'undefined') {
        const canvas = new OffscreenCanvas(1, 1);
        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('Glass rendering requires an OffscreenCanvas 2D backdrop context.');
        return { canvas, context, usedWidth: 0, usedHeight: 0 };
    }
    throw new Error('Glass rendering requires OffscreenCanvas when rendering in a Worker.');
}

function prepare(surface: Surface, width: number, height: number): void {
    if (surface.canvas.width < width) surface.canvas.width = width;
    if (surface.canvas.height < height) surface.canvas.height = height;
    surface.context.setTransform(1, 0, 0, 1, 0, 0);
    surface.context.clearRect(
        0,
        0,
        Math.max(width, surface.usedWidth),
        Math.max(height, surface.usedHeight),
    );
    surface.usedWidth = width;
    surface.usedHeight = height;
}

export function prepareGlassSurface(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
): Pick<Surface, 'canvas' | 'context'> & { width: number; height: number } {
    const { a, b, c, d } = context.getTransform();
    const desiredWidth = Math.max(1, width * Math.hypot(a, b) * 2);
    const desiredHeight = Math.max(1, height * Math.hypot(c, d) * 2);
    const limit = Math.min(
        1,
        Math.sqrt(GLASS_SURFACE_PIXEL_LIMIT / (desiredWidth * desiredHeight)),
        GLASS_SURFACE_DIMENSION_LIMIT / desiredWidth,
        GLASS_SURFACE_DIMENSION_LIMIT / desiredHeight,
    );
    const pixelWidth = Math.max(1, Math.floor(desiredWidth * limit));
    const pixelHeight = Math.max(1, Math.floor(desiredHeight * limit));
    let surface = glassSurfaces.get(context);
    if (!surface) {
        surface = createSurface(context);
        glassSurfaces.set(context, surface);
    }
    if (
        Math.max(surface.canvas.width, pixelWidth) * Math.max(surface.canvas.height, pixelHeight) >
        GLASS_SURFACE_PIXEL_LIMIT
    ) {
        surface.canvas.width = pixelWidth;
        surface.canvas.height = pixelHeight;
    }
    prepare(surface, pixelWidth, pixelHeight);
    surface.context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    return {
        canvas: surface.canvas,
        context: surface.context,
        width: pixelWidth,
        height: pixelHeight,
    };
}

export function refractCoordinate(
    position: number,
    extent: number,
    pressed: boolean,
    hovered: boolean | number = false,
): number {
    return refractCoordinateWithStrength(position, extent, refractStrength(pressed, hovered));
}

function refractStrength(pressed: boolean, hovered: boolean | number): number {
    if (pressed) return 0.06;
    const hoverAmount =
        typeof hovered === 'number' ? Math.max(0, Math.min(1, hovered)) : hovered ? 1 : 0;
    return 0.12 + hoverAmount * 0.05;
}

function refractCoordinateWithStrength(
    position: number,
    extent: number,
    strength: number,
    rim = extent * 0.4,
): number {
    const distance = Math.min(position, extent - position);
    if (distance >= rim) return position;
    const bend = (rim * 5 * strength * (1 - distance / rim) ** 3) / 3;
    return position < extent / 2 ? position + bend : position - bend;
}

// Concentrate the existing slice budget near the rim. Varying the perpendicular
// crop bends straight background lines instead of just stretching each axis.
function refractPass(
    source: Surface,
    target: Surface,
    width: number,
    height: number,
    horizontal: boolean,
    count: number,
    strength: number,
    thickness: number,
): void {
    prepare(target, width, height);
    const extent = horizontal ? width : height;
    const cross = horizontal ? height : width;
    const rim = Math.min(extent * 0.4, thickness);
    let start = 0;
    let from = refractCoordinateWithStrength(0, extent, strength, rim);
    for (let i = 1; i <= count; i++) {
        const end = Math.round((extent * (1 - Math.cos((Math.PI * i) / count))) / 2);
        if (end === start) continue;
        const to = refractCoordinateWithStrength(end, extent, strength, rim);
        const middle = (start + end) / 2;
        const edge = Math.max(0, 1 - Math.min(middle, extent - middle) / rim);
        const inset = Math.min(rim, cross * 0.4) * strength * 1.25 * edge ** 2;
        if (horizontal) {
            target.context.drawImage(
                source.canvas,
                from,
                inset,
                to - from,
                height - 2 * inset,
                start,
                0,
                end - start,
                height,
            );
        } else {
            target.context.drawImage(
                source.canvas,
                inset,
                from,
                width - 2 * inset,
                to - from,
                0,
                start,
                width,
                end - start,
            );
        }
        start = end;
        from = to;
    }
}

export function refractBackdrop(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    pressed: boolean,
    hovered: boolean | number = false,
    reducedQuality = false,
    frosted = false,
): { canvas: Surface['canvas']; width: number; height: number } | null {
    if (width === 0 || height === 0) return null;
    if (width < 0 || height < 0)
        throw new RangeError('Glass surface dimensions must be non-negative.');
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
        pair = [createSurface(context), createSurface(context)];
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

    if (frosted) return { canvas: backdrop.canvas, width: pixelWidth, height: pixelHeight };

    const strength = refractStrength(pressed, hovered);
    const pixelsPerSlice = reducedQuality
        ? MOTION_REFRACTION_PIXELS_PER_SLICE
        : REFRACTION_PIXELS_PER_SLICE;
    const maxColumns = reducedQuality ? MOTION_REFRACTION_MAX_COLUMNS : REFRACTION_MAX_COLUMNS;
    const maxRows = reducedQuality ? MOTION_REFRACTION_MAX_ROWS : REFRACTION_MAX_ROWS;
    const columns = Math.min(maxColumns, Math.ceil(pixelWidth / pixelsPerSlice));
    const rows = Math.min(maxRows, Math.ceil(pixelHeight / pixelsPerSlice));
    const thickness = Math.min(36, width * 0.6, height * 0.6);
    refractPass(
        backdrop,
        horizontal,
        pixelWidth,
        pixelHeight,
        true,
        columns,
        strength,
        thickness * sx,
    );
    refractPass(
        horizontal,
        backdrop,
        pixelWidth,
        pixelHeight,
        false,
        rows,
        strength,
        thickness * sy,
    );
    return { canvas: backdrop.canvas, width: pixelWidth, height: pixelHeight };
}
