import { drawButton } from './components/Button';
import { drawGlassButton } from './glass-components/GlassButton';
import type { GlassButtonDrawProps } from './glass-components/GlassButton';
import { drawAlert } from './components/Alert';
import { drawDialog } from './components/Dialog';
import { drawCircle } from './components/Circle';
import { drawCustomDraw } from './components/CustomDraw';
import { drawCanvasView } from './components/CanvasView';
import { drawCollapseItem } from './components/Collapse';
import { drawDropdown, drawDropdownOptions } from './components/Dropdown';
import { drawMenu } from './components/Menu';
import { drawImage } from './components/Image';
import { drawProgress } from './components/Progress';
import { drawPopupContent } from './components/Popup';
import { drawInput } from './components/Input';
import { drawInputNumber } from './components/InputNumber';
import { drawIcon } from './components/Icon';
import { drawDatePicker } from './components/DatePicker';
import { drawRadio } from './components/Radio';
import { drawCheckbox } from './components/Checkbox';
import { drawUpload } from './components/Upload';
import { drawCarousel, drawCarouselControls } from './components/Carousel';
import { drawRect } from './components/Rect';
import { drawSlider } from './components/Slider';
import { drawSwitch } from './components/Switch';
import { drawVideo } from './components/Video';
import { drawTabs } from './components/Tabs';
import { drawText } from './components/Text';
import { drawTextarea } from './components/Textarea';
import { SceneNode, sceneNodesByType, sceneNodesInOrder } from './scene';
import type { ComponentKind, Transform } from './types';
import type { RectProps } from './components/Rect';
import type { CircleProps } from './components/Circle';
import type { CustomDrawProps } from './components/CustomDraw';
import type { CanvasViewProps } from './components/CanvasView';
import type { TextProps } from './components/Text';
import type { InputDrawProps } from './components/Input';
import type { InputNumberDrawProps } from './components/InputNumber';
import type { DatePickerDrawProps } from './components/DatePicker';
import type { RadioProps } from './components/Radio';
import type { CheckboxProps } from './components/Checkbox';
import type { UploadProps } from './components/Upload';
import type { CarouselDrawProps } from './components/Carousel';
import type { TextareaDrawProps } from './components/Textarea';
import type { DropdownDrawProps } from './components/Dropdown';
import type { MenuDrawProps } from './components/Menu';
import type { SliderProps } from './components/Slider';
import type { SwitchProps } from './components/Switch';
import type { ButtonDrawProps } from './components/Button';
import type { AlertProps } from './components/Alert';
import type { ImageProps } from './components/Image';
import type { IconProps } from './components/Icon';
import type { ProgressProps } from './components/Progress';
import type { PopupContentDrawProps } from './components/Popup';
import type { VideoDrawProps } from './components/Video';
import type { TabsDrawProps } from './components/Tabs';
import type { CollapseItemDrawProps } from './components/Collapse';
import { fitText, setThemeCanvasSource } from './components/draw-utils';
import { textInputHeight } from './components/Input/size';
import { transformBounds } from './engine/spatial-index';
import type { Bounds } from './engine/spatial-index';
import { multiplyTransform } from './engine/transform';

/** Maps every drawable component kind to the exact props type its draw function consumes. */
interface DrawPropsMap {
    alert: AlertProps;
    rect: RectProps;
    circle: CircleProps;
    customDraw: CustomDrawProps;
    canvasView: CanvasViewProps;
    text: TextProps;
    input: InputDrawProps;
    inputNumber: InputNumberDrawProps;
    datePicker: DatePickerDrawProps;
    radio: RadioProps;
    checkbox: CheckboxProps;
    upload: UploadProps;
    carousel: CarouselDrawProps;
    textarea: TextareaDrawProps;
    dropdown: DropdownDrawProps;
    menu: MenuDrawProps;
    slider: SliderProps;
    switch: SwitchProps;
    button: ButtonDrawProps;
    glassButton: GlassButtonDrawProps;
    image: ImageProps;
    icon: IconProps;
    progress: ProgressProps;
    popoverContent: PopupContentDrawProps;
    tabs: TabsDrawProps;
    collapseItem: CollapseItemDrawProps;
    video: VideoDrawProps;
}

type DrawRegistry = {
    [K in keyof DrawPropsMap]: (context: CanvasRenderingContext2D, props: DrawPropsMap[K]) => void;
};

// Every entry is checked against DrawPropsMap, so a kind can never be paired with a draw
// function that expects a different props shape.
const drawComponent: DrawRegistry = {
    alert: drawAlert,
    rect: drawRect,
    circle: drawCircle,
    customDraw: drawCustomDraw,
    canvasView: drawCanvasView,
    text: drawText,
    input: drawInput,
    inputNumber: drawInputNumber,
    datePicker: drawDatePicker,
    radio: drawRadio,
    checkbox: drawCheckbox,
    upload: drawUpload,
    carousel: drawCarousel,
    textarea: drawTextarea,
    dropdown: drawDropdown,
    menu: drawMenu,
    slider: drawSlider,
    switch: drawSwitch,
    button: drawButton,
    glassButton: drawGlassButton,
    image: drawImage,
    icon: drawIcon,
    progress: drawProgress,
    popoverContent: drawPopupContent,
    tabs: drawTabs,
    collapseItem: drawCollapseItem,
    video: drawVideo,
};

type LooseDraw = (context: CanvasRenderingContext2D, props: Record<string, unknown>) => void;

// Boundary hop between the scene and the draw layer: scene nodes carry props as
// `Record<string, unknown>`, while draw functions declare precise props types. `DrawRegistry`
// above already proves each kind is paired with a function accepting that kind's props, so these
// two helpers are the only place that intentionally erases that guarantee in order to dispatch by
// a runtime `node.type`. Keep casts out of individual draw functions and route everything here.
const looseDrawComponent = drawComponent as unknown as Partial<Record<ComponentKind, LooseDraw>>;

function eraseDraw<P>(draw: (context: CanvasRenderingContext2D, props: P) => void): LooseDraw {
    return draw as unknown as LooseDraw;
}

// Single source of truth for the disabled look: every whole-control `disabled` state is rendered
// the same way here, by fading the node subtree, instead of each component inventing its own graying
// (which left Switch/Input/Textarea/DatePicker/Dropdown with no disabled feedback at all).
const DISABLED_OPACITY = 0.5;

interface GridCache {
    canvas: HTMLCanvasElement | OffscreenCanvas;
    sourceCanvas: HTMLCanvasElement;
    width: number;
    height: number;
    scaleX: number;
    scaleY: number;
    offsetX: number;
    offsetY: number;
}

interface StaticLayer {
    start: number;
    end: number;
    root: SceneNode;
    source: HTMLCanvasElement;
    structureRevision: number;
    signature: string;
    canvas: HTMLCanvasElement;
}

const STATIC_LAYER_TYPES = new Set<SceneNode['type']>([
    'root',
    'group',
    'rect',
    'circle',
    'text',
    'button',
    'switch',
    'slider',
    'progress',
    'input',
    'checkbox',
    'radio',
]);
const STATIC_LAYER_PIXEL_LIMIT = 8 * 1024 * 1024;
const STATIC_LAYER_COUNT_LIMIT = 2;

export class CanvasRenderer {
    private gridCaches = new WeakMap<SceneNode, GridCache>();
    private dropdownSubtrees = new WeakMap<SceneNode, { revision: number; hasOpen: boolean }>();
    private staticLayers: StaticLayer[] = [];
    private staticCacheEnabled = false;
    private buildingStaticLayer = false;
    private staticLayerDrawFailed = false;
    private fontIds = new WeakMap<FontFace, number>();
    private nextFontId = 0;
    private cacheEnabled = true;
    private paintMetrics = new WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>();

    setStaticCacheEnabled(enabled: boolean): void {
        if (this.staticCacheEnabled === enabled) return;
        this.staticCacheEnabled = enabled;
        this.staticLayers = [];
    }

    invalidateGridCache(): void {
        this.gridCaches = new WeakMap();
        this.staticLayers = [];
    }

    render(context: CanvasRenderingContext2D, root: SceneNode, cacheEnabled = true): void {
        this.cacheEnabled = cacheEnabled;
        this.paintMetrics = new WeakMap();
        if (!cacheEnabled) this.invalidateGridCache();
        const canvas = context.canvas;
        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.restore();
        if (!this.drawStaticLayers(context, root)) this.drawNode(context, root);
        this.drawDialogs(context, root);
        if (sceneNodesByType(root, 'dropdown').some((node) => node.props.open))
            this.drawDropdownOverlays(context, root);
        this.drawPopups(context, root);
        root.traverse((node) => {
            node.dirty = false;
        });
    }

    private drawStaticLayers(context: CanvasRenderingContext2D, root: SceneNode): boolean {
        const canvas = context.canvas;
        const props = root.props;
        if (
            !this.cacheEnabled ||
            !this.staticCacheEnabled ||
            root.type !== 'root' ||
            props.visible === false ||
            props.disabled === true ||
            number(props.x, 0) !== 0 ||
            number(props.y, 0) !== 0 ||
            number(props.rotation, 0) !== 0 ||
            number(props.scaleX, 1) !== 1 ||
            number(props.scaleY, 1) !== 1 ||
            context.globalAlpha !== 1 ||
            context.globalCompositeOperation !== 'source-over' ||
            context.filter !== 'none' ||
            context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
            context.shadowBlur !== 0 ||
            context.shadowOffsetX !== 0 ||
            context.shadowOffsetY !== 0 ||
            typeof context.getTransform !== 'function' ||
            typeof context.getLineDash !== 'function' ||
            !canvas.ownerDocument?.defaultView ||
            !root.children.some((node) => node.dirty) ||
            !sceneNodesInOrder(root).every((node) => STATIC_LAYER_TYPES.has(node.type))
        ) {
            this.staticLayers = [];
            return false;
        }

        const fonts = canvas.ownerDocument.fonts;
        if (!fonts || fonts.status !== 'loaded') {
            this.staticLayers = [];
            return false;
        }
        const fontSignature: string[] = [];
        fonts.forEach((font) => {
            let id = this.fontIds.get(font);
            if (id === undefined) {
                id = ++this.nextFontId;
                this.fontIds.set(font, id);
            }
            fontSignature.push(
                `${id}:${font.status}:${font.family}:${font.style}:${font.weight}:${font.stretch}`,
            );
        });
        const transform = context.getTransform();
        const direction =
            context.direction === 'inherit'
                ? canvas.ownerDocument.defaultView.getComputedStyle(canvas).direction
                : context.direction;
        const signature = JSON.stringify([
            canvas.width,
            canvas.height,
            transform.a,
            transform.b,
            transform.c,
            transform.d,
            transform.e,
            transform.f,
            direction,
            context.font,
            context.textAlign,
            context.textBaseline,
            context.lineWidth,
            context.lineCap,
            context.lineJoin,
            context.miterLimit,
            context.lineDashOffset,
            context.getLineDash(),
            context.fontKerning,
            context.fontStretch,
            context.fontVariantCaps,
            context.letterSpacing,
            context.wordSpacing,
            context.textRendering,
            context.imageSmoothingEnabled,
            context.imageSmoothingQuality,
            fontSignature,
        ]);
        if (canvas.width * canvas.height > STATIC_LAYER_PIXEL_LIMIT) {
            this.staticLayers = [];
            return false;
        }
        const layers: StaticLayer[] = [];
        let cachedPixels = 0;
        for (let start = 0; start < root.children.length;) {
            if (root.children[start].dirty) {
                this.drawNode(context, root.children[start]);
                start++;
                continue;
            }
            let end = start + 1;
            while (end < root.children.length && !root.children[end].dirty) end++;
            const pixels = canvas.width * canvas.height;
            let layer = this.staticLayers.find(
                (item) =>
                    item.start === start &&
                    item.end === end &&
                    item.root === root &&
                    item.source === canvas &&
                    item.structureRevision === root.structureRevision &&
                    item.signature === signature,
            );
            if (
                end - start >= 2 &&
                layers.length < STATIC_LAYER_COUNT_LIMIT &&
                cachedPixels + pixels <= STATIC_LAYER_PIXEL_LIMIT
            ) {
                if (!layer) {
                    const offscreen = canvas.ownerDocument.createElement('canvas');
                    offscreen.width = canvas.width;
                    offscreen.height = canvas.height;
                    const target = offscreen.getContext('2d');
                    if (target) {
                        setThemeCanvasSource(offscreen, canvas);
                        target.setTransform(
                            transform.a,
                            transform.b,
                            transform.c,
                            transform.d,
                            transform.e,
                            transform.f,
                        );
                        target.direction = direction === 'rtl' ? 'rtl' : 'ltr';
                        target.font = context.font;
                        target.textAlign = context.textAlign;
                        target.textBaseline = context.textBaseline;
                        target.lineWidth = context.lineWidth;
                        target.lineCap = context.lineCap;
                        target.lineJoin = context.lineJoin;
                        target.miterLimit = context.miterLimit;
                        target.lineDashOffset = context.lineDashOffset;
                        target.setLineDash(context.getLineDash());
                        target.fontKerning = context.fontKerning;
                        target.fontStretch = context.fontStretch;
                        target.fontVariantCaps = context.fontVariantCaps;
                        target.letterSpacing = context.letterSpacing;
                        target.wordSpacing = context.wordSpacing;
                        target.textRendering = context.textRendering;
                        target.imageSmoothingEnabled = context.imageSmoothingEnabled;
                        target.imageSmoothingQuality = context.imageSmoothingQuality;
                        this.staticLayerDrawFailed = false;
                        this.buildingStaticLayer = true;
                        try {
                            for (let index = start; index < end; index++)
                                this.drawNode(target, root.children[index]);
                        } finally {
                            this.buildingStaticLayer = false;
                        }
                        if (!this.staticLayerDrawFailed) {
                            layer = {
                                start,
                                end,
                                root,
                                source: canvas,
                                structureRevision: root.structureRevision,
                                signature,
                                canvas: offscreen,
                            };
                        }
                    }
                }
                if (layer) {
                    layers.push(layer);
                    cachedPixels += pixels;
                    context.save();
                    context.setTransform(1, 0, 0, 1, 0, 0);
                    context.drawImage(layer.canvas, 0, 0);
                    context.restore();
                    start = end;
                    continue;
                }
            }
            for (let index = start; index < end; index++)
                this.drawNode(context, root.children[index]);
            start = end;
        }
        this.staticLayers = layers;
        return true;
    }

    /**
     * Runs a single node's draw function behind a save/restore pair and a try/catch so that a
     * throwing draw (an `<Icon>` with an unknown name, a `<CustomDraw>`/`<CanvasView>` with invalid
     * props, or a faulty user draw callback) only skips that one node instead of aborting the whole
     * frame. The save/restore also contains any partial context mutation the draw made before it
     * threw, so sibling nodes and later overlays still render from a clean state.
     */
    private safeDraw(
        context: CanvasRenderingContext2D,
        draw: LooseDraw | undefined,
        node: SceneNode,
    ): void {
        if (!draw) return;
        context.save();
        try {
            draw(context, node.props);
        } catch (error) {
            if (this.buildingStaticLayer) this.staticLayerDrawFailed = true;
            console.error(
                `[canvas-ui] Skipped drawing <${node.type}> after a render error:`,
                error,
            );
        } finally {
            context.restore();
            if (node.type === 'customDraw' || node.type === 'canvasView')
                this.paintMetrics = new WeakMap();
        }
    }

    private drawNode(
        context: CanvasRenderingContext2D,
        node: SceneNode,
        parentTransform?: Transform,
        viewport?: Bounds,
    ): void {
        if (node.props.visible === false) return;
        if (node.type === 'dialog' || node.type === 'popoverContent') return;
        const parent = parentTransform ?? contextTransform(context);
        const transform = parent ? multiplyTransform(parent, node.props) : undefined;
        if (
            node.type === 'group' &&
            transform &&
            viewport &&
            subtreeOutsideViewport(context, node, transform, viewport, this.paintMetrics)
        )
            return;
        const culled =
            transform && viewport ? outsideViewport(context, node, transform, viewport) : false;
        if (culled && node.children.length === 0) return;
        context.save();
        context.translate(number(node.props.x, 0), number(node.props.y, 0));
        context.rotate(number(node.props.rotation, 0));
        context.scale(number(node.props.scaleX, 1), number(node.props.scaleY, 1));
        if (node.props.disabled === true) context.globalAlpha *= DISABLED_OPACITY;

        if (node.type === 'gridItem' && typeof node.props.backgroundColor === 'string') {
            drawGridItemBackground(context, node);
        }
        if (node.type !== 'root' && !culled)
            this.safeDraw(context, looseDrawComponent[node.type], node);
        if (
            node.type === 'scrollView' ||
            (node.type === 'grid' && typeof node.props.height === 'number')
        ) {
            if (node.type === 'scrollView' || !this.drawCachedGrid(context, node))
                this.drawGrid(context, node, transform, viewport);
        } else if (node.type === 'tabs') {
            const width = number(node.props.width, 300);
            const height = number(node.props.height, 200);
            const headerHeight = number(node.props.headerHeight, 40);
            context.save();
            context.beginPath();
            context.rect(0, headerHeight, width, Math.max(0, height - headerHeight));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
            context.restore();
        } else if (node.type === 'carousel') {
            context.save();
            context.beginPath();
            context.rect(0, 0, number(node.props.width, 300), number(node.props.height, 180));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
            context.restore();
            this.safeDraw(context, eraseDraw(drawCarouselControls), node);
        } else {
            node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
        }
        context.restore();
    }

    private drawGrid(
        context: CanvasRenderingContext2D,
        node: SceneNode,
        parentTransform?: Transform,
        parentViewport?: Bounds,
    ): void {
        context.save();
        context.beginPath();
        context.rect(
            0,
            0,
            number(node.props._gridWidth, number(node.props.width, 0)),
            number(node.props.height, 0),
        );
        context.clip();
        const transform = parentTransform ?? contextTransform(context);
        const scrollViewport =
            node.type === 'scrollView' && transform
                ? transformBounds(
                      transform,
                      0,
                      0,
                      number(node.props._gridWidth, number(node.props.width, 0)),
                      number(node.props.height, 0),
                  )
                : null;
        const viewport =
            scrollViewport && parentViewport
                ? {
                      left: Math.max(scrollViewport.left, parentViewport.left),
                      top: Math.max(scrollViewport.top, parentViewport.top),
                      right: Math.min(scrollViewport.right, parentViewport.right),
                      bottom: Math.min(scrollViewport.bottom, parentViewport.bottom),
                  }
                : (scrollViewport ?? parentViewport);
        node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
        context.restore();
        drawGridScrollbar(context, node);
    }

    private drawCachedGrid(context: CanvasRenderingContext2D, node: SceneNode): boolean {
        if (
            !this.cacheEnabled ||
            node.props.virtual !== true ||
            context.globalAlpha !== 1 ||
            context.globalCompositeOperation !== 'source-over' ||
            context.filter !== 'none' ||
            context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
            hasDynamicGridContent(node)
        )
            return false;
        const transform = context.getTransform();
        if (transform.b !== 0 || transform.c !== 0 || transform.a <= 0 || transform.d <= 0) {
            return false;
        }
        const width = number(node.props._gridWidth, number(node.props.width, 0));
        const height = number(node.props.height, 0);
        const left = Math.floor(transform.e);
        const top = Math.floor(transform.f);
        const offsetX = transform.e - left;
        const offsetY = transform.f - top;
        const pixelWidth = Math.ceil(offsetX + width * transform.a);
        const pixelHeight = Math.ceil(offsetY + height * transform.d);
        if (pixelWidth <= 0 || pixelHeight <= 0 || pixelWidth > 4096 || pixelHeight > 4096)
            return false;
        let cached = this.gridCaches.get(node);
        if (
            !cached ||
            node.dirty ||
            cached.sourceCanvas !== context.canvas ||
            cached.width !== width ||
            cached.height !== height ||
            cached.scaleX !== transform.a ||
            cached.scaleY !== transform.d ||
            cached.offsetX !== offsetX ||
            cached.offsetY !== offsetY
        ) {
            const canvas =
                cached?.canvas ?? createCacheCanvas(context.canvas, pixelWidth, pixelHeight);
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
            const cachedContext = canvas.getContext('2d');
            if (!cachedContext) {
                this.gridCaches.delete(node);
                return false;
            }

            setThemeCanvasSource(canvas, context.canvas);
            cachedContext.setTransform(transform.a, 0, 0, transform.d, offsetX, offsetY);
            this.drawGrid(cachedContext as CanvasRenderingContext2D, node);
            cached = {
                canvas,
                sourceCanvas: context.canvas,
                width,
                height,
                scaleX: transform.a,
                scaleY: transform.d,
                offsetX,
                offsetY,
            };
            this.gridCaches.set(node, cached);
        }
        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.drawImage(cached.canvas, left, top);
        context.restore();
        return true;
    }

    private drawDialogs(context: CanvasRenderingContext2D, root: SceneNode): void {
        for (const node of sceneNodesByType(root, 'dialog')) {
            if (!node.props.open) continue;
            let ancestor: SceneNode | null = node;
            let visible = true;
            while (ancestor) {
                if (
                    ancestor.props.visible === false ||
                    (ancestor !== node && ancestor.type === 'dialog')
                ) {
                    visible = false;
                    break;
                }
                if (ancestor === root) break;
                ancestor = ancestor.parent;
            }
            if (!visible || ancestor !== root) continue;
            context.save();
            context.translate(number(node.props.x, 0), number(node.props.y, 0));
            context.rotate(number(node.props.rotation, 0));
            context.scale(number(node.props.scaleX, 1), number(node.props.scaleY, 1));
            if (node.props.disabled === true) context.globalAlpha *= DISABLED_OPACITY;
            this.safeDraw(context, eraseDraw(drawDialog), node);
            const x = number(node.props._dialogPanelX, 0);
            const y = number(node.props._dialogPanelY, 0);
            const width = number(node.props.width, 420);
            const height = number(node.props.height, 240);
            context.save();
            context.beginPath();
            context.rect(x + 12, y + 56, Math.max(0, width - 24), Math.max(0, height - 112));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child));
            context.restore();
            context.restore();
        }
    }

    private drawDropdownOverlays(context: CanvasRenderingContext2D, node: SceneNode): void {
        if (node.props.visible === false) return;
        if (node.type === 'popoverContent') return;
        if (!this.hasOpenDropdown(node)) return;
        context.save();
        context.translate(number(node.props.x, 0), number(node.props.y, 0));
        context.rotate(number(node.props.rotation, 0));
        context.scale(number(node.props.scaleX, 1), number(node.props.scaleY, 1));
        if (node.props.disabled === true) context.globalAlpha *= DISABLED_OPACITY;

        if (node.type === 'dropdown' && node.props.open) {
            this.safeDraw(context, eraseDraw(drawDropdownOptions), node);
        }

        if (
            (node.type === 'grid' && typeof node.props.height === 'number') ||
            node.type === 'scrollView' ||
            node.type === 'carousel'
        ) {
            context.save();
            context.beginPath();
            context.rect(
                0,
                0,
                node.type === 'grid' || node.type === 'scrollView'
                    ? number(node.props._gridWidth, number(node.props.width, 0))
                    : number(node.props.width, 300),
                number(node.props.height, node.type === 'carousel' ? 180 : 0),
            );
            context.clip();
            node.children.forEach((child) => this.drawDropdownOverlays(context, child));
            context.restore();
        } else {
            node.children.forEach((child) => this.drawDropdownOverlays(context, child));
        }
        context.restore();
    }

    private hasOpenDropdown(node: SceneNode): boolean {
        const cached = this.dropdownSubtrees.get(node);
        if (cached?.revision === node.revision) return cached.hasOpen;
        const hasOpen =
            (node.type === 'dropdown' && Boolean(node.props.open)) ||
            node.children.some((child) => this.hasOpenDropdown(child));
        this.dropdownSubtrees.set(node, { revision: node.revision, hasOpen });
        return hasOpen;
    }

    private drawPopups(context: CanvasRenderingContext2D, root: SceneNode): void {
        sceneNodesByType(root, 'popoverContent').forEach((node) => {
            if (
                node.type !== 'popoverContent' ||
                node.props.visible === false ||
                !node.parent ||
                (node.parent.type !== 'tooltip' && node.parent.type !== 'popover')
            )
                return;
            let ancestor: SceneNode | null = node.parent;
            while (ancestor) {
                if (ancestor.props.visible === false) return;
                ancestor = ancestor.parent;
            }
            context.save();
            context.translate(number(node.props._popupX, 0), number(node.props._popupY, 0));
            this.safeDraw(context, looseDrawComponent.popoverContent, node);
            context.beginPath();
            context.rect(0, 0, number(node.props.width, 0), number(node.props.height, 0));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child));
            node.children.forEach((child) => this.drawDropdownOverlays(context, child));
            context.restore();
        });
    }
}

function createCacheCanvas(
    source: HTMLCanvasElement,
    width: number,
    height: number,
): HTMLCanvasElement | OffscreenCanvas {
    const ownerDocument = source.ownerDocument;
    if (ownerDocument) {
        const canvas = ownerDocument.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return canvas;
    }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
    throw new Error('Canvas UI requires OffscreenCanvas for Worker-side grid caching.');
}

function contextTransform(context: CanvasRenderingContext2D): Transform | undefined {
    if (typeof context.getTransform !== 'function') return undefined;
    const matrix = context.getTransform();
    return [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];
}

function boundsOutsideViewport(
    viewport: Bounds,
    transform: Transform,
    x: number,
    y: number,
    width: number,
    height: number,
): boolean {
    const bounds = transformBounds(transform, x, y, width, height);
    if (!bounds) return false;
    return (
        bounds.right < viewport.left - 1 ||
        bounds.bottom < viewport.top - 1 ||
        bounds.left > viewport.right + 1 ||
        bounds.top > viewport.bottom + 1
    );
}

function textOutsideViewport(
    context: CanvasRenderingContext2D,
    transform: Transform,
    viewport: Bounds,
    text: string,
    font: string,
    align: CanvasTextAlign,
    baseline: CanvasTextBaseline,
    x: number,
    y: number,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
): boolean {
    if (typeof context.measureText !== 'function') return false;
    const metrics = cachedPaintMetrics(context, text, font, align, baseline, cache);
    const left = metrics.actualBoundingBoxLeft;
    const right = metrics.actualBoundingBoxRight;
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    if (![left, right, ascent, descent].every(Number.isFinite)) return false;
    return boundsOutsideViewport(
        viewport,
        transform,
        x - left,
        y - ascent,
        left + right,
        ascent + descent,
    );
}

function cachedPaintMetrics(
    context: CanvasRenderingContext2D,
    text: string,
    font: string,
    align: CanvasTextAlign,
    baseline: CanvasTextBaseline,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
): TextMetrics {
    let metrics = cache.get(context);
    if (!metrics) {
        metrics = new Map();
        cache.set(context, metrics);
    }
    const key = JSON.stringify([
        text,
        font,
        context.font,
        align,
        baseline,
        context.direction,
        Reflect.get(context, 'lang'),
        context.fontKerning,
        context.fontStretch,
        context.fontVariantCaps,
        context.letterSpacing,
        context.wordSpacing,
        context.textRendering,
    ]);
    let result = metrics.get(key);
    if (!result) {
        context.save();
        try {
            context.font = font;
            context.textAlign = align;
            context.textBaseline = baseline;
            result = context.measureText(text);
        } finally {
            context.restore();
        }
        metrics.set(key, result);
    }
    return result;
}

function subtreeOutsideViewport(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    transform: Transform,
    viewport: Bounds,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
): boolean {
    if (
        context.globalCompositeOperation !== 'source-over' ||
        context.filter !== 'none' ||
        context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
        context.shadowBlur !== 0 ||
        context.shadowOffsetX !== 0 ||
        context.shadowOffsetY !== 0
    )
        return false;
    for (const child of node.children) {
        if (child.props.visible === false) continue;
        const childTransform = multiplyTransform(transform, child.props);
        if (
            !nodeOutsideViewport(context, child, childTransform, viewport, cache) ||
            (child.children.length > 0 &&
                !subtreeOutsideViewport(context, child, childTransform, viewport, cache))
        )
            return false;
    }
    return true;
}

function nodeOutsideViewport(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    transform: Transform,
    viewport: Bounds,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
): boolean {
    const props = node.props;
    if (node.type === 'group') return true;
    if (
        node.type === 'rect' ||
        node.type === 'circle' ||
        node.type === 'switch' ||
        node.type === 'progress'
    )
        return outsideViewport(context, node, transform, viewport);
    if (node.type === 'text') {
        if (
            typeof props.text !== 'string' ||
            props.text.includes('\n') ||
            props.width !== undefined ||
            props._availableWidth !== undefined ||
            props._availableHeight !== undefined ||
            props.maxLines !== undefined ||
            props.textAlign !== undefined ||
            props.baseline !== undefined
        )
            return false;
        const fontSize = number(props.fontSize, 16);
        const fontFamily = typeof props.fontFamily === 'string' ? props.fontFamily : 'sans-serif';
        if (fontSize <= 0) return false;
        return textOutsideViewport(
            context,
            transform,
            viewport,
            props.text,
            `${fontSize}px ${fontFamily}`,
            'left',
            'top',
            0,
            0,
            cache,
        );
    }
    if (node.type === 'button') {
        const width = number(props.width, 120);
        const height = number(props.height, 40);
        const fontSize = number(props.fontSize, 15);
        if (
            width <= 0 ||
            height <= 0 ||
            fontSize <= 0 ||
            (props.text !== undefined && props.text !== null && typeof props.text !== 'string') ||
            !Number.isFinite(context.lineWidth)
        )
            return false;
        const stroke = props.borderColor ? context.lineWidth / 2 : 0;
        if (
            !boundsOutsideViewport(
                viewport,
                transform,
                -stroke,
                -stroke,
                width + 2 * stroke,
                height + 2 * stroke,
            )
        )
            return false;
        if (typeof context.measureText !== 'function') return false;
        const font = `${fontSize}px sans-serif`;
        const label = String(props.text ?? '');
        const maxWidth = Math.max(0, width - 16);
        let text = label;
        const labelWidth = cachedPaintMetrics(
            context,
            label,
            font,
            'center',
            'middle',
            cache,
        ).width;
        if (!Number.isFinite(labelWidth)) return false;
        if (labelWidth > maxWidth) {
            context.save();
            try {
                context.font = font;
                text = fitText(context, label, maxWidth);
            } finally {
                context.restore();
            }
        }
        return textOutsideViewport(
            context,
            transform,
            viewport,
            text,
            font,
            'center',
            'middle',
            width / 2,
            height / 2,
            cache,
        );
    }
    if (node.type === 'slider') {
        const width = number(props.width, 160);
        const height = number(props.height, 32);
        const radius = Math.min(8, height / 3);
        if (height <= 0 || width < 2 * radius || !Number.isFinite(context.lineWidth)) return false;
        const stroke = context.lineWidth / 2;
        const top = Math.min(-stroke, height / 2 - 3);
        const bottom = Math.max(height + stroke, height / 2 + 3);
        return boundsOutsideViewport(
            viewport,
            transform,
            -stroke,
            top,
            width + 2 * stroke,
            bottom - top,
        );
    }
    if (node.type === 'input') {
        if (
            props.multiline ||
            props.clearable ||
            (props.fontSize !== undefined &&
                (typeof props.fontSize !== 'number' ||
                    !Number.isFinite(props.fontSize) ||
                    props.fontSize <= 0)) ||
            (props.padding !== undefined &&
                (typeof props.padding !== 'number' ||
                    !Number.isFinite(props.padding) ||
                    props.padding < 0))
        )
            return false;
        const width = number(props.width, 200);
        const height = textInputHeight(props, false);
        if (width <= 0 || height <= 0) return false;
        return boundsOutsideViewport(viewport, transform, -0.5, -0.5, width + 1, height + 1);
    }
    if (node.type === 'checkbox') {
        if (
            !Array.isArray(props.options) ||
            props.options.length !== 1 ||
            typeof props.options[0] !== 'string' ||
            props.direction !== undefined ||
            props.size !== undefined ||
            props.width !== undefined ||
            props.height !== undefined ||
            props.optionHeight !== undefined ||
            props.gap !== undefined ||
            props.fontSize !== undefined
        )
            return false;
        return (
            boundsOutsideViewport(viewport, transform, 0.5, 5.5, 17, 17) &&
            textOutsideViewport(
                context,
                transform,
                viewport,
                props.options[0],
                '14px sans-serif',
                context.textAlign,
                'middle',
                23,
                14,
                cache,
            )
        );
    }
    return false;
}

function outsideViewport(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    transform: Transform,
    viewport: Bounds,
): boolean {
    if (
        (node.type !== 'rect' &&
            node.type !== 'circle' &&
            node.type !== 'switch' &&
            (node.type !== 'progress' || node.props.showText)) ||
        context.globalCompositeOperation !== 'source-over' ||
        context.filter !== 'none' ||
        context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
        context.shadowBlur !== 0 ||
        context.shadowOffsetX !== 0 ||
        context.shadowOffsetY !== 0
    )
        return false;
    const stroke =
        node.type === 'rect' || node.type === 'circle'
            ? node.props.stroke
                ? number(node.props.strokeWidth, 1) > 0
                    ? number(node.props.strokeWidth, 1) / 2
                    : context.lineWidth / 2
                : 0
            : 0;
    const radius = number(node.props.radius, 10);
    if (!Number.isFinite(stroke) || stroke < 0 || (node.type === 'circle' && radius < 0))
        return false;
    let x = -stroke;
    let y = -stroke;
    let width: number;
    let height: number;
    if (node.type === 'circle') {
        x = y = -radius - stroke;
        width = height = 2 * (radius + stroke);
    } else {
        const defaultWidth = node.type === 'rect' ? 100 : node.type === 'switch' ? 44 : 200;
        const defaultHeight = node.type === 'rect' ? 40 : node.type === 'switch' ? 24 : 12;
        width = number(node.props.width, defaultWidth);
        height = number(node.props.height, defaultHeight);
        if (width < 0 || height < 0) return false;
        if (node.type === 'switch') {
            const trackRadius = height / 2;
            const thumbRadius = Math.max(1, trackRadius - 3);
            const thumbX = node.props.checked ? width - trackRadius : trackRadius;
            x = Math.min(0, thumbX - thumbRadius);
            y = Math.min(0, trackRadius - thumbRadius);
            width = Math.max(width, thumbX + thumbRadius) - x;
            height = Math.max(height, trackRadius + thumbRadius) - y;
        } else {
            width += 2 * stroke;
            height += 2 * stroke;
        }
    }
    return boundsOutsideViewport(viewport, transform, x, y, width, height);
}

function hasDynamicGridContent(node: SceneNode): boolean {
    for (const child of node.children) {
        if (
            child.type === 'video' ||
            child.type === 'image' ||
            child.type === 'customDraw' ||
            child.type === 'canvasView' ||
            child.type === 'glassButton' ||
            hasDynamicGridContent(child)
        )
            return true;
    }
    return false;
}

function drawGridItemBackground(context: CanvasRenderingContext2D, node: SceneNode): void {
    context.fillStyle = node.props.backgroundColor as string;
    context.fillRect(
        0,
        0,
        number(node.props._gridItemWidth, 0),
        number(node.props._gridItemHeight, 0),
    );
}

function drawGridScrollbar(context: CanvasRenderingContext2D, node: SceneNode): void {
    const height = number(node.props.height, 0);
    const contentHeight = number(node.props._gridContentHeight, height);
    if (height <= 0 || contentHeight <= height) return;
    const width = number(node.props._gridWidth, number(node.props.width, 0));
    const trackWidth = 6;
    const trackX = Math.max(0, width - trackWidth);
    const thumbHeight = Math.min(height, Math.max(18, (height * height) / contentHeight));
    const maxScroll = contentHeight - height;
    const thumbY = ((height - thumbHeight) * number(node.props._scrollTop, 0)) / maxScroll;
    context.fillStyle = 'rgba(0, 0, 0, 0.08)';
    context.fillRect(trackX, 0, trackWidth, height);
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.beginPath();
    context.roundRect(trackX + 1, thumbY, trackWidth - 2, thumbHeight, 3);
    context.fill();
}

function number(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
