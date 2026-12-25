import { normalizeExportOptions, type CanvasExportOptions } from '../canvas-handle';
import type { CanvasContext } from './runtime';

export function createUniCanvasExport(getCanvasContext: () => CanvasContext | null) {
    const getContext = (): CanvasContext => {
        const context = getCanvasContext();
        if (!context) throw new Error('Canvas is not initialized.');
        return context;
    };

    const checkSizeOptions = (options: CanvasExportOptions): void => {
        if (
            options.width !== undefined ||
            options.height !== undefined ||
            options.pixelRatio !== undefined
        ) {
            throw new Error(
                'Canvas export size and pixelRatio options are not supported on uni-app.',
            );
        }
    };

    return {
        toDataURL(optionsOrType?: CanvasExportOptions | string, quality?: number): string {
            const options = normalizeExportOptions(optionsOrType, quality);
            checkSizeOptions(options);
            if (
                options.type !== 'image/png' ||
                options.quality !== undefined ||
                quality !== undefined
            ) {
                throw new Error(
                    'Canvas toDataURL format and quality options are not supported on uni-app.',
                );
            }
            const context = getContext();
            if (typeof context.toDataURL !== 'function') {
                throw new Error('Canvas toDataURL is not supported on this platform.');
            }
            const dataURL = context.toDataURL();
            if (
                (typeof optionsOrType === 'string' || optionsOrType?.type !== undefined) &&
                !/^data:image\/png[;,]/i.test(dataURL)
            ) {
                throw new Error('Canvas toDataURL did not produce the requested PNG format.');
            }
            return dataURL;
        },
        toBlob(optionsOrType?: CanvasExportOptions | string, quality?: number): Promise<Blob> {
            return new Promise((resolve, reject) => {
                const options = normalizeExportOptions(optionsOrType, quality);
                checkSizeOptions(options);
                const context = getContext();
                if (typeof context.toBlob !== 'function') {
                    throw new Error('Canvas toBlob is not supported on this platform.');
                }
                context.toBlob(
                    (blob) => {
                        if (blob) resolve(blob);
                        else reject(new Error('Canvas image export failed.'));
                    },
                    options.type,
                    options.quality,
                );
            });
        },
    };
}
