export declare function getCanvasImage(src: string): HTMLImageElement | null;
export declare function subscribeCanvasImage(src: string, listener: (error: Error | null) => void): () => void;
