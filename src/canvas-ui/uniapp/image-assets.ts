import type { CanvasImageProvider } from '../image-assets';

interface UniAppImageAsset {
    image: HTMLImageElement;
    loaded: boolean;
    error: Error | null;
    listeners: Set<(error: Error | null) => void>;
}

export class UniAppImageProvider implements CanvasImageProvider {
    private readonly assets = new Map<string, UniAppImageAsset>();
    private readonly createImage: () => HTMLImageElement;

    constructor(createImage: () => HTMLImageElement) {
        this.createImage = createImage;
    }

    get(src: string): CanvasImageSource | null {
        const asset = this.load(src);
        return asset.loaded ? asset.image : null;
    }

    subscribe(src: string, listener: (error: Error | null) => void): () => void {
        const asset = this.load(src);
        asset.listeners.add(listener);
        if (asset.error) listener(asset.error);
        else if (asset.loaded) listener(null);
        return () => asset.listeners.delete(listener);
    }

    private load(src: string): UniAppImageAsset {
        const existing = this.assets.get(src);
        if (existing) return existing;
        const image = this.createImage();
        const asset: UniAppImageAsset = {
            image,
            loaded: false,
            error: null,
            listeners: new Set(),
        };
        this.assets.set(src, asset);
        image.onload = () => {
            asset.loaded = true;
            asset.listeners.forEach((listener) => listener(null));
        };
        image.onerror = () => {
            asset.error = new Error(`Canvas image failed to load: ${src}`);
            asset.listeners.forEach((listener) => listener(asset.error));
        };
        image.src = src;
        return asset;
    }
}
