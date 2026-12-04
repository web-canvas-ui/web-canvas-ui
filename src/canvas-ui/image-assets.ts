interface ImageAsset {
    image: CanvasImageSource | null;
    error: Error | null;
    listeners: Set<(error: Error | null) => void>;
}

const assets = new Map<string, ImageAsset>();

function loadAsset(src: string): ImageAsset {
    const existing = assets.get(src);
    if (existing) return existing;
    const asset: ImageAsset = { image: null, error: null, listeners: new Set() };
    assets.set(src, asset);
    if (typeof Image !== 'undefined') {
        const image = new Image();
        asset.image = image;
        image.onload = () => asset.listeners.forEach((listener) => listener(null));
        image.onerror = () => {
            asset.error = new Error(`Canvas image failed to load: ${src}`);
            asset.listeners.forEach((listener) => listener(asset.error));
        };
        image.src = src;
    } else {
        void fetch(src)
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.blob();
            })
            .then((blob) => createImageBitmap(blob))
            .then((image) => {
                asset.image = image;
                asset.listeners.forEach((listener) => listener(null));
            })
            .catch((reason: unknown) => {
                asset.error = new Error(`Canvas image failed to load: ${src}: ${String(reason)}`);
                asset.listeners.forEach((listener) => listener(asset.error));
            });
    }
    return asset;
}

export function getCanvasImage(src: string): CanvasImageSource | null {
    const asset = loadAsset(src);
    const source = asset.image;
    if (!source) return null;
    if ('complete' in source) {
        const image = source as HTMLImageElement;
        return image.complete && image.naturalWidth > 0 ? image : null;
    }
    return source;
}

export function getCanvasImageError(src: string): Error | null {
    return assets.get(src)?.error ?? null;
}

export function subscribeCanvasImage(
    src: string,
    listener: (error: Error | null) => void,
): () => void {
    const asset = loadAsset(src);
    asset.listeners.add(listener);
    const image = asset.image;
    if (asset.error) listener(asset.error);
    else if (image && (!('complete' in image) || (image as HTMLImageElement).complete))
        listener(null);
    return () => asset.listeners.delete(listener);
}
