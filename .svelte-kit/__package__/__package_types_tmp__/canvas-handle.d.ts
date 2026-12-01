import type { CanvasEngine } from './engine';
export interface CanvasExportOptions {
    /** Output dimensions in logical pixels; pixelRatio determines the bitmap resolution. */
    width?: number;
    height?: number;
    /** Output pixels per logical pixel. Defaults to the Canvas device pixel ratio. */
    pixelRatio?: number;
    type?: string;
    /** Image quality from 0 to 1; used by lossy formats such as JPEG and WebP. */
    quality?: number;
}
export interface CanvasHandle {
    getCanvas(): HTMLCanvasElement | null;
    requestRender(): void;
    toDataURL(optionsOrType?: CanvasExportOptions | string, quality?: number): string;
    toBlob(optionsOrType?: CanvasExportOptions | string, quality?: number): Promise<Blob>;
}
export declare function getDevicePixelRatio(): number;
export declare function normalizeExportOptions(optionsOrType?: CanvasExportOptions | string, legacyQuality?: number): Required<Pick<CanvasExportOptions, 'type'>> & CanvasExportOptions;
export declare function exportCanvasDataURL(canvas: HTMLCanvasElement, type: string, quality?: number): string;
export declare function exportCanvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob>;
export declare function createExportCanvas(source: HTMLCanvasElement, engine: CanvasEngine | null, options: CanvasExportOptions, defaultPixelRatio: number): HTMLCanvasElement;
