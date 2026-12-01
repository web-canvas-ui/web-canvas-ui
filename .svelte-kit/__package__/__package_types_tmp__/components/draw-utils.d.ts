export declare function number(value: unknown, fallback: number): number;
export declare function string(value: unknown, fallback: string): string;
/** Measures rendered text width; drawing passes a context, layout passes `measureTextWidth`. */
export type TextMeasurer = (text: string) => number;
/** Baseline-to-baseline multiplier, shared by Text drawing and the pass that sizes it. */
export declare const TEXT_LINE_HEIGHT = 1.2;
/**
 * Wraps `text` into lines at most `width` wide, keeping at most `maxLines` of them; a clamped
 * block ends with an ellipsis instead of silently losing the rest. `maxLines` <= 0 means "no
 * limit"; any positive limit keeps at least one line. Callers supply the measurer so that drawing
 * (live context) and layout ({@link measureTextWidth}) share one algorithm and therefore one result.
 */
export declare function measureLines(measure: TextMeasurer, text: string, width: number, maxLines?: number): string[];
export declare function wrapText(context: CanvasRenderingContext2D, text: string, width: number): string[];
/**
 * Truncates `text` with a trailing ellipsis so it fits within `maxWidth` for the
 * context's current font. Display-only labels (buttons, tabs, dropdown rows…) use
 * this to stay inside their box; editable controls clip instead.
 */
export declare function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string;
/**
 * Measures the rendered width of `text` for a given CSS `font` string using a
 * shared offscreen context. Draw, hit-test and layout code must all go through
 * this helper so their width calculations stay byte-for-byte identical.
 * Falls back to a deterministic estimate when no canvas is available (SSR/tests).
 */
export declare function measureTextWidth(text: string, font: string): number;
/** How a media source is fitted into its box; shared by the `<Image>` and `<Video>` draw paths. */
export type MediaObjectFit = 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
/**
 * Draws a raster source (image or video frame) into the `width`x`height` box at the current
 * origin under the CSS `objectFit` semantics, clipping to the box. Shared so `<Image>` and
 * `<Video>` scale identically; the caller saves/restores the context around the clip.
 */
export declare function drawFitMedia(context: CanvasRenderingContext2D, source: CanvasImageSource, sourceWidth: number, sourceHeight: number, width: number, height: number, fit: MediaObjectFit): void;
/**
 * Width a classic vertical scrollbar occupies, 0 on platforms that float scrollbars over the
 * content. Measured once from a throwaway scroller and cached, the same way the measurement context
 * is; without a document (SSR, unit tests) there is nothing to reserve.
 */
export declare function verticalScrollbarWidth(): number;
export declare function setThemeCanvasSource(canvas: HTMLCanvasElement, source: HTMLCanvasElement): void;
/**
 * Drops every cached theme colour so the next read recomputes it. Call this whenever the theme can
 * change (for example from a MutationObserver watching the canvas / ancestor `class` or `style`).
 */
export declare function invalidateThemeColors(): void;
export declare function themeColor(context: CanvasRenderingContext2D, token: string, fallback: string): string;
