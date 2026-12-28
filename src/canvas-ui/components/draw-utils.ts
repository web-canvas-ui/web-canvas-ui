export function number(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function glyphCenteredY(
    context: Pick<CanvasRenderingContext2D, 'measureText'>,
    text: string,
    center: number,
    fallback = center,
): number {
    return glyphCenteredMetricsY(context.measureText(text), center, fallback);
}

export function glyphCenteredMetricsY(
    metrics: Pick<TextMetrics, 'actualBoundingBoxAscent' | 'actualBoundingBoxDescent'>,
    center: number,
    fallback = center,
): number {
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = metrics;
    return Number.isFinite(ascent) && Number.isFinite(descent) && ascent + descent > 0
        ? center + (ascent - descent) / 2
        : fallback;
}

export const DEFAULT_FONT_FAMILY =
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", Roboto, "Noto Sans CJK SC", sans-serif';

export function canvasFont(
    fontSize: number,
    fontFamily = DEFAULT_FONT_FAMILY,
    fontWeight?: number | 'bold',
): string {
    return `${fontWeight ? `${fontWeight} ` : ''}${fontSize}px ${fontFamily}`;
}

export function roundRectPath(
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
): void {
    if (typeof context.roundRect === 'function') {
        try {
            context.roundRect(x, y, width, height, radius);
            return;
        } catch (error) {
            if (!(error instanceof TypeError)) throw error;
            try {
                context.roundRect(x, y, width, height, [radius]);
                return;
            } catch (sequenceError) {
                if (!(sequenceError instanceof TypeError)) throw sequenceError;
            }
        }
    }
    if (![x, y, width, height, radius].every(Number.isFinite)) return;
    if (radius < 0) throw new RangeError('The corner radius must be non-negative.');
    const r = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
    if (r === 0) {
        context.rect(x, y, width, height);
        return;
    }
    const dx = width < 0 ? -1 : 1;
    const dy = height < 0 ? -1 : 1;
    context.moveTo(x + dx * r, y);
    context.lineTo(x + width - dx * r, y);
    context.arcTo(x + width, y, x + width, y + dy * r, r);
    context.lineTo(x + width, y + height - dy * r);
    context.arcTo(x + width, y + height, x + width - dx * r, y + height, r);
    context.lineTo(x + dx * r, y + height);
    context.arcTo(x, y + height, x, y + height - dy * r, r);
    context.lineTo(x, y + dy * r);
    context.arcTo(x, y, x + dx * r, y, r);
    context.closePath();
}

export function ellipsePath(
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    rotation: number,
    startAngle: number,
    endAngle: number,
    anticlockwise: boolean,
): void {
    if (typeof context.ellipse === 'function') {
        context.ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle, anticlockwise);
        return;
    }
    if (![x, y, radiusX, radiusY, rotation, startAngle, endAngle].every(Number.isFinite)) return;
    if (radiusX < 0 || radiusY < 0) throw new RangeError('Ellipse radii must be non-negative.');
    context.save();
    try {
        context.translate(x, y);
        context.rotate(rotation);
        context.scale(radiusX, radiusY);
        context.arc(0, 0, 1, startAngle, endAngle, anticlockwise);
    } finally {
        context.restore();
    }
}

export function paint(
    context: CanvasRenderingContext2D,
    value: unknown,
    x: number,
    y: number,
    width: number,
    height: number,
    fallback: string,
): string | CanvasGradient {
    if (typeof value === 'string') return value;
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'linear' ||
        !('stops' in value) ||
        !Array.isArray(value.stops) ||
        !value.stops.length
    )
        return fallback;
    const hasFrom = 'from' in value;
    const hasTo = 'to' in value;
    let gradient: CanvasGradient;
    if (hasFrom || hasTo) {
        if (!hasFrom || !hasTo || !isGradientPoint(value.from) || !isGradientPoint(value.to))
            return fallback;
        const fromX = x + value.from.x * width;
        const fromY = y + value.from.y * height;
        const toX = x + value.to.x * width;
        const toY = y + value.to.y * height;
        if (fromX === toX && fromY === toY) return fallback;
        gradient = context.createLinearGradient(fromX, fromY, toX, toY);
    } else {
        const direction =
            'direction' in value && typeof value.direction === 'string'
                ? value.direction
                : 'vertical';
        gradient =
            direction === 'horizontal'
                ? context.createLinearGradient(x, y, x + width, y)
                : direction === 'diagonal'
                  ? context.createLinearGradient(x, y, x + width, y + height)
                  : context.createLinearGradient(x, y, x, y + height);
    }
    for (const stop of value.stops) {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            typeof stop.color !== 'string'
        )
            return fallback;
        gradient.addColorStop(stop.offset, stop.color);
    }
    return gradient;
}

function isGradientPoint(value: unknown): value is { x: number; y: number } {
    return (
        typeof value === 'object' &&
        value !== null &&
        'x' in value &&
        typeof value.x === 'number' &&
        Number.isFinite(value.x) &&
        value.x >= 0 &&
        value.x <= 1 &&
        'y' in value &&
        typeof value.y === 'number' &&
        Number.isFinite(value.y) &&
        value.y >= 0 &&
        value.y <= 1
    );
}

export function conicPaint(
    context: CanvasRenderingContext2D,
    value: unknown,
    x: number,
    y: number,
    width: number,
    height: number,
    fallback: string,
): string | CanvasGradient {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'conic' ||
        !('stops' in value) ||
        !Array.isArray(value.stops) ||
        value.stops.length === 0 ||
        typeof context.createConicGradient !== 'function'
    )
        return fallback;
    const gradient = context.createConicGradient(-Math.PI / 2, x + width / 2, y + height / 2);
    for (const stop of value.stops) {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            typeof stop.color !== 'string'
        )
            return fallback;
        gradient.addColorStop(stop.offset, stop.color);
    }
    return gradient;
}

export function radialPaint(
    context: CanvasRenderingContext2D,
    value: unknown,
    x: number,
    y: number,
    width: number,
    height: number,
    fallback: string,
): string | CanvasGradient {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'radial' ||
        !('stops' in value) ||
        !Array.isArray(value.stops) ||
        value.stops.length === 0 ||
        typeof context.createRadialGradient !== 'function'
    )
        return fallback;
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const radius = Math.max(Math.abs(width), Math.abs(height)) / 2;
    if (radius === 0) return fallback;
    const gradient = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    for (const stop of value.stops) {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            typeof stop.color !== 'string'
        )
            return fallback;
        gradient.addColorStop(stop.offset, stop.color);
    }
    return gradient;
}

export function string(value: unknown, fallback: string): string {
    return typeof value === 'string' ? value : fallback;
}

/** Measures rendered text width; drawing passes a context, layout passes `measureTextWidth`. */
export type TextMeasurer = (text: string) => number;

/** Baseline-to-baseline multiplier, shared by Text drawing and the pass that sizes it. */
export const TEXT_LINE_HEIGHT = 1.2;

const ELLIPSIS = '…';

// CJK ideographs, kana and Hangul syllables: each of them is one em wide, and a run of them may be
// broken between any two characters - unlike a Latin word, which moves to the next line whole.
const WIDE_CHARACTER = /[\u2e80-\u9fff\uac00-\ud7af]/u;

function byContext(context: Pick<CanvasRenderingContext2D, 'measureText'>): TextMeasurer {
    return (text) => context.measureText(text).width;
}

function breakIntoLines(measure: TextMeasurer, text: string, width: number): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split('\n')) {
        let line = '';
        for (const word of paragraph.split(/(\s+)/).filter(Boolean)) {
            const candidate = line + word;
            if (line && measure(candidate) <= width) {
                line = candidate;
                continue;
            }
            if (!line && /^\s+$/.test(word)) continue;
            if (!line && measure(word) <= width) {
                line = word;
                continue;
            }
            if (line && !WIDE_CHARACTER.test(word)) {
                // A Latin word that no longer fits is moved down whole; a CJK run instead keeps
                // filling this line, because that is what the browser does to the text of a
                // textarea, and a caret offset is resolved against those very line breaks.
                lines.push(line.trimEnd());
                line = '';
            }
            for (const character of Array.from(word)) {
                if (line && measure(line + character) > width) {
                    lines.push(line.trimEnd());
                    line = '';
                }
                line += character;
            }
        }
        lines.push(line);
    }
    return lines;
}

/** Longest prefix of `text` that still fits `maxWidth` once the ellipsis is appended to it. */
function ellipsizedTo(measure: TextMeasurer, text: string, maxWidth: number): string {
    const characters = Array.from(text);
    let low = 0;
    let high = characters.length;
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        const candidate = characters.slice(0, middle).join('') + ELLIPSIS;
        if (measure(candidate) <= maxWidth) low = middle;
        else high = middle - 1;
    }
    return characters.slice(0, low).join('') + ELLIPSIS;
}

function truncateTo(measure: TextMeasurer, text: string, maxWidth: number): string {
    if (!text) return text;
    if (measure(text) <= maxWidth) return text;
    return ellipsizedTo(measure, text, maxWidth);
}

function clampToLines(
    measure: TextMeasurer,
    text: string,
    width: number,
    maxLines: number,
): string[] {
    const lines = breakIntoLines(measure, text, width);
    if (lines.length <= maxLines) return lines;
    const visible = lines.slice(0, maxLines);
    // Shorten the last visible line rather than dropping it: the ellipsis has to borrow room from
    // the very line it terminates.
    visible[maxLines - 1] = ellipsizedTo(measure, visible[maxLines - 1], width);
    return visible;
}

/**
 * Wraps `text` into lines at most `width` wide, keeping at most `maxLines` of them; a clamped
 * block ends with an ellipsis instead of silently losing the rest. `maxLines` <= 0 means "no
 * limit"; any positive limit keeps at least one line. Callers supply the measurer so that drawing
 * (live context) and layout ({@link measureTextWidth}) share one algorithm and therefore one result.
 */
export function measureLines(
    measure: TextMeasurer,
    text: string,
    width: number,
    maxLines = 0,
): string[] {
    if (!(width > 0)) return [text];
    if (!(maxLines > 0)) return breakIntoLines(measure, text, width);
    return clampToLines(measure, text, width, Math.max(1, Math.round(maxLines)));
}

export function wrapText(context: CanvasRenderingContext2D, text: string, width: number): string[] {
    return breakIntoLines(byContext(context), text, width);
}

/**
 * Truncates `text` with a trailing ellipsis so it fits within `maxWidth` for the
 * context's current font. Display-only labels (buttons, tabs, dropdown rows…) use
 * this to stay inside their box; editable controls clip instead.
 */
export function fitText(
    context: Pick<CanvasRenderingContext2D, 'measureText'>,
    text: string,
    maxWidth: number,
): string {
    return truncateTo(byContext(context), text, maxWidth);
}

type TextMeasureContext = Pick<CanvasRenderingContext2D, 'font' | 'measureText'>;

let cachedMeasureContext: TextMeasureContext | null = null;
let measureContextResolved = false;
// Assigning `font` re-resolves the font list, which is the expensive half of a measurement. Runs of
// calls almost always share one font, so the assignment is skipped while the string is unchanged.
let appliedMeasureFont = '';

function getMeasureContext(): TextMeasureContext | null {
    if (!measureContextResolved) {
        measureContextResolved = true;
        if (typeof document !== 'undefined') {
            cachedMeasureContext = document.createElement('canvas').getContext('2d');
        } else if (typeof OffscreenCanvas !== 'undefined') {
            cachedMeasureContext = new OffscreenCanvas(1, 1).getContext('2d');
        }
    }
    return cachedMeasureContext;
}

/**
 * Measures the rendered width of `text` for a given CSS `font` string using a
 * shared offscreen context. Draw, hit-test and layout code must all go through
 * this helper so their width calculations stay byte-for-byte identical.
 * Falls back to a deterministic estimate when no canvas is available (SSR/tests).
 */
export function measureTextWidth(text: string, font: string): number {
    const context = getMeasureContext();
    if (!context) return estimateTextWidth(text, font);
    if (appliedMeasureFont !== font) {
        context.font = font;
        appliedMeasureFont = font;
    }
    return context.measureText(text).width;
}

export function estimateTextWidth(text: string, font: string): number {
    const fontSize = Number(font.match(/(?:^|\s)(\d+(?:\.\d+)?)px(?:\s|$)/)?.[1]) || 14;
    return Array.from(text).reduce((total, character) => {
        const isWide = WIDE_CHARACTER.test(character);
        return total + fontSize * (isWide ? 1 : 0.62);
    }, 0);
}

/** How a media source is fitted into its box; shared by the `<Image>` and `<Video>` draw paths. */
export type MediaObjectFit = 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';

export interface MediaObjectPosition {
    x?: number;
    y?: number;
}

export interface MediaFitGeometry {
    sourceX: number;
    sourceY: number;
    sourceWidth: number;
    sourceHeight: number;
    destinationX: number;
    destinationY: number;
    destinationWidth: number;
    destinationHeight: number;
    imageX: number;
    imageY: number;
    imageWidth: number;
    imageHeight: number;
    alignmentX: number;
    alignmentY: number;
}

export function resolveMediaObjectPosition(value: unknown): MediaObjectPosition | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new TypeError('Image objectPosition must be an object.');
    }

    const position = value as Record<string, unknown>;
    const resolveAxis = (axis: 'x' | 'y'): number | undefined => {
        const coordinate = position[axis];
        if (coordinate === undefined) return undefined;
        if (typeof coordinate !== 'number' || !Number.isFinite(coordinate) || coordinate < 0) {
            throw new RangeError(
                `Image objectPosition.${axis} must be a non-negative source pixel coordinate.`,
            );
        }
        return coordinate;
    };

    return { x: resolveAxis('x'), y: resolveAxis('y') };
}

export function getMediaFitGeometry(
    sourceWidth: number,
    sourceHeight: number,
    width: number,
    height: number,
    fit: MediaObjectFit,
    objectPosition?: MediaObjectPosition,
): MediaFitGeometry {
    if (
        ![sourceWidth, sourceHeight, width, height].every(
            (dimension) => Number.isFinite(dimension) && dimension > 0,
        )
    ) {
        throw new RangeError('Media source and box dimensions must be positive and finite.');
    }

    const scale =
        fit === 'cover'
            ? Math.max(width / sourceWidth, height / sourceHeight)
            : fit === 'none'
              ? 1
              : fit === 'scale-down'
                ? Math.min(1, width / sourceWidth, height / sourceHeight)
                : Math.min(width / sourceWidth, height / sourceHeight);
    const imageWidth = fit === 'fill' ? width : sourceWidth * scale;
    const imageHeight = fit === 'fill' ? height : sourceHeight * scale;
    const sourceWindowWidth = fit === 'fill' ? sourceWidth : Math.min(sourceWidth, width / scale);
    const sourceWindowHeight =
        fit === 'fill' ? sourceHeight : Math.min(sourceHeight, height / scale);
    const maxCropX = Math.max(0, sourceWidth - sourceWindowWidth);
    const maxCropY = Math.max(0, sourceHeight - sourceWindowHeight);
    const position = resolveMediaObjectPosition(objectPosition);
    const cropOrigin = (value: number | undefined, max: number, axis: 'x' | 'y'): number => {
        if (max === 0) return 0;
        const origin = value ?? max / 2;
        if (origin > max) {
            throw new RangeError(
                `Image objectPosition.${axis} cannot exceed ${max} source pixels for the current fit.`,
            );
        }
        return origin;
    };
    const sourceX = cropOrigin(position?.x, maxCropX, 'x');
    const sourceY = cropOrigin(position?.y, maxCropY, 'y');
    const isCroppingX = maxCropX > 0;
    const isCroppingY = maxCropY > 0;
    const destinationWidth = sourceWindowWidth * (fit === 'fill' ? width / sourceWidth : scale);
    const destinationHeight = sourceWindowHeight * (fit === 'fill' ? height / sourceHeight : scale);
    const destinationX = isCroppingX ? 0 : (width - destinationWidth) / 2;
    const destinationY = isCroppingY ? 0 : (height - destinationHeight) / 2;

    return {
        sourceX,
        sourceY,
        sourceWidth: sourceWindowWidth,
        sourceHeight: sourceWindowHeight,
        destinationX,
        destinationY,
        destinationWidth,
        destinationHeight,
        imageX: isCroppingX ? -sourceX * scale : (width - imageWidth) / 2,
        imageY: isCroppingY ? -sourceY * scale : (height - imageHeight) / 2,
        imageWidth,
        imageHeight,
        alignmentX: maxCropX > 0 ? sourceX / maxCropX : 0.5,
        alignmentY: maxCropY > 0 ? sourceY / maxCropY : 0.5,
    };
}

/**
 * Draws a raster source (image or video frame) into the `width`x`height` box at the current
 * origin under the CSS `objectFit` semantics, clipping to the box. Shared so `<Image>` and
 * `<Video>` scale identically; the caller saves/restores the context around the clip.
 */
export function drawFitMedia(
    context: CanvasRenderingContext2D,
    source: CanvasImageSource,
    sourceWidth: number,
    sourceHeight: number,
    width: number,
    height: number,
    fit: MediaObjectFit,
    objectPosition?: MediaObjectPosition,
): void {
    context.beginPath();
    context.rect(0, 0, width, height);
    context.clip();
    if (!(sourceWidth > 0) || !(sourceHeight > 0) || !(width > 0) || !(height > 0)) return;
    const geometry = getMediaFitGeometry(
        sourceWidth,
        sourceHeight,
        width,
        height,
        fit,
        objectPosition,
    );
    if (
        geometry.sourceX === 0 &&
        geometry.sourceY === 0 &&
        geometry.sourceWidth === sourceWidth &&
        geometry.sourceHeight === sourceHeight
    ) {
        context.drawImage(
            source,
            geometry.destinationX,
            geometry.destinationY,
            geometry.destinationWidth,
            geometry.destinationHeight,
        );
        return;
    }
    context.drawImage(
        source,
        geometry.sourceX,
        geometry.sourceY,
        geometry.sourceWidth,
        geometry.sourceHeight,
        geometry.destinationX,
        geometry.destinationY,
        geometry.destinationWidth,
        geometry.destinationHeight,
    );
}

let cachedScrollbarWidth: number | null = null;

/**
 * Width a classic vertical scrollbar occupies, 0 on platforms that float scrollbars over the
 * content. Measured once from a throwaway scroller and cached, the same way the measurement context
 * is; without a document (SSR, unit tests) there is nothing to reserve.
 */
export function verticalScrollbarWidth(): number {
    if (cachedScrollbarWidth !== null) return cachedScrollbarWidth;
    const body = typeof document === 'undefined' ? null : document.body;
    // Without a body there is nothing to measure yet; leave the cache unset so a later call
    // (once the document exists) still gets a real measurement instead of a sticky zero.
    if (!body) return 0;
    const host = document.createElement('div');
    host.style.position = 'absolute';
    host.style.top = '-9999px';
    host.style.width = '100px';
    host.style.height = '100px';
    host.style.overflowY = 'scroll';
    const inner = document.createElement('div');
    inner.style.width = '10px';
    // The inner box must overflow: overlay-style scrollbars only take space while scrolling is
    // actually possible, and a non-overflowing probe would report 0 where the textarea's own
    // scrolling content still reserves a gutter.
    inner.style.height = '200px';
    host.appendChild(inner);
    body.appendChild(host);
    cachedScrollbarWidth = Math.max(0, host.offsetWidth - host.clientWidth);
    host.remove();
    return cachedScrollbarWidth;
}

interface CachedThemeColor {
    generation: number;
    value: string;
}

// Reads of CSS custom properties go through getComputedStyle, which is expensive enough that
// calling it for every colour of every node on every frame measurably slows rendering. Results are
// memoised per canvas element (a WeakMap so a destroyed canvas never leaks) and tagged with a
// global generation counter; bumping the generation invalidates every entry at once.
let themeGeneration = 0;
const themeColorCache = new WeakMap<object, Map<string, CachedThemeColor>>();
const themeCanvasSources = new WeakMap<object, object>();
const canvasThemeColors = new WeakMap<object, Record<string, string>>();
const workerThemeColors = new Map<string, string>();

export function setWorkerThemeColors(colors: Record<string, string>): void {
    workerThemeColors.clear();
    for (const [token, value] of Object.entries(colors)) workerThemeColors.set(token, value);
    invalidateThemeColors();
}

export function setCanvasThemeColors(canvas: object, colors: Record<string, string> | null): void {
    const target = themeCanvasSources.get(canvas) ?? canvas;
    if (colors) {
        canvasThemeColors.set(target, colors);
    } else {
        canvasThemeColors.delete(target);
    }
    invalidateThemeColors();
}

export function setThemeCanvasSource(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    source: HTMLCanvasElement | OffscreenCanvas,
): void {
    themeCanvasSources.set(canvas, themeCanvasSources.get(source) ?? source);
}

/**
 * Drops every cached theme colour so the next read recomputes it. Call this whenever the theme can
 * change (for example from a MutationObserver watching the canvas / ancestor `class` or `style`).
 */
export function invalidateThemeColors(): void {
    themeGeneration += 1;
}

export function themeColor(
    context: CanvasRenderingContext2D,
    token: string,
    fallback: string,
): string {
    const workerColor = workerThemeColors.get(token);
    if (workerColor !== undefined) return workerColor;
    const canvas = themeCanvasSources.get(context.canvas) ?? context.canvas;
    const canvasFallback = canvasThemeColors.get(canvas)?.[token] ?? fallback;
    if (typeof getComputedStyle !== 'function' || !('ownerDocument' in canvas))
        return canvasFallback;
    let byToken = themeColorCache.get(canvas);
    if (!byToken) {
        byToken = new Map();
        themeColorCache.set(canvas, byToken);
    }
    const cached = byToken.get(token);
    if (cached && cached.generation === themeGeneration) return cached.value;
    const value =
        getComputedStyle(canvas as Element)
            .getPropertyValue(token)
            .trim() || canvasFallback;
    byToken.set(token, { generation: themeGeneration, value });
    return value;
}
