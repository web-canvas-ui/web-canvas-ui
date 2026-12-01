import { SceneNode } from './scene';
export declare class CanvasRenderer {
    private gridCaches;
    private cacheEnabled;
    invalidateGridCache(): void;
    render(context: CanvasRenderingContext2D, root: SceneNode, cacheEnabled?: boolean): void;
    /**
     * Runs a single node's draw function behind a save/restore pair and a try/catch so that a
     * throwing draw (an `<Icon>` with an unknown name, a `<CustomDraw>`/`<CanvasView>` with invalid
     * props, or a faulty user draw callback) only skips that one node instead of aborting the whole
     * frame. The save/restore also contains any partial context mutation the draw made before it
     * threw, so sibling nodes and later overlays still render from a clean state.
     */
    private safeDraw;
    private drawNode;
    private drawGrid;
    private drawCachedGrid;
    private drawDialogs;
    private drawDropdownOverlays;
    private drawPopups;
}
