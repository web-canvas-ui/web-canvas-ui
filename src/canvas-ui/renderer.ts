import { drawButton } from './components/Button';
import { drawAlert } from './components/Alert';
import { drawDialog } from './components/Dialog';
import { drawCircle } from './components/Circle';
import { drawCustomDraw } from './components/CustomDraw';
import { drawCanvasView } from './components/CanvasView';
import { drawCollapseItem } from './components/Collapse';
import { drawDropdown, drawDropdownOptions } from './components/Dropdown';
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
import { SceneNode } from './scene';
import type { ComponentKind } from './types';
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
import { setThemeCanvasSource } from './components/draw-utils';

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
    slider: SliderProps;
    switch: SwitchProps;
    button: ButtonDrawProps;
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
    slider: drawSlider,
    switch: drawSwitch,
    button: drawButton,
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
    canvas: HTMLCanvasElement;
    sourceCanvas: HTMLCanvasElement;
    width: number;
    height: number;
    scaleX: number;
    scaleY: number;
    offsetX: number;
    offsetY: number;
}

export class CanvasRenderer {
    private gridCaches = new WeakMap<SceneNode, GridCache>();
    private cacheEnabled = true;

    invalidateGridCache(): void {
        this.gridCaches = new WeakMap();
    }

    render(context: CanvasRenderingContext2D, root: SceneNode, cacheEnabled = true): void {
        this.cacheEnabled = cacheEnabled;
        if (!cacheEnabled) this.invalidateGridCache();
        const canvas = context.canvas;
        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.restore();
        this.drawNode(context, root);
        this.drawDialogs(context, root);
        this.drawDropdownOverlays(context, root);
        this.drawPopups(context, root);
        root.traverse((node) => {
            node.dirty = false;
        });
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
            console.error(
                `[canvas-ui] Skipped drawing <${node.type}> after a render error:`,
                error,
            );
        } finally {
            context.restore();
        }
    }

    private drawNode(context: CanvasRenderingContext2D, node: SceneNode): void {
        if (node.props.visible === false) return;
        if (node.type === 'dialog' || node.type === 'popoverContent') return;
        context.save();
        context.translate(number(node.props.x, 0), number(node.props.y, 0));
        context.rotate(number(node.props.rotation, 0));
        context.scale(number(node.props.scaleX, 1), number(node.props.scaleY, 1));
        if (node.props.disabled === true) context.globalAlpha *= DISABLED_OPACITY;

        if (node.type === 'gridItem' && typeof node.props.backgroundColor === 'string') {
            drawGridItemBackground(context, node);
        }
        if (node.type !== 'root') this.safeDraw(context, looseDrawComponent[node.type], node);
        if (
            node.type === 'scrollView' ||
            (node.type === 'grid' && typeof node.props.height === 'number')
        ) {
            if (node.type === 'scrollView' || !this.drawCachedGrid(context, node))
                this.drawGrid(context, node);
        } else if (node.type === 'tabs') {
            const width = number(node.props.width, 300);
            const height = number(node.props.height, 200);
            const headerHeight = number(node.props.headerHeight, 40);
            context.save();
            context.beginPath();
            context.rect(0, headerHeight, width, Math.max(0, height - headerHeight));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child));
            context.restore();
        } else if (node.type === 'carousel') {
            context.save();
            context.beginPath();
            context.rect(0, 0, number(node.props.width, 300), number(node.props.height, 180));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child));
            context.restore();
            this.safeDraw(context, eraseDraw(drawCarouselControls), node);
        } else {
            node.children.forEach((child) => this.drawNode(context, child));
        }
        context.restore();
    }

    private drawGrid(context: CanvasRenderingContext2D, node: SceneNode): void {
        context.save();
        context.beginPath();
        context.rect(
            0,
            0,
            number(node.props._gridWidth, number(node.props.width, 0)),
            number(node.props.height, 0),
        );
        context.clip();
        node.children.forEach((child) => this.drawNode(context, child));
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
            const canvas = cached?.canvas ?? context.canvas.ownerDocument.createElement('canvas');
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
            const cachedContext = canvas.getContext('2d');
            if (!cachedContext) {
                this.gridCaches.delete(node);
                return false;
            }
            setThemeCanvasSource(canvas, context.canvas);
            cachedContext.setTransform(transform.a, 0, 0, transform.d, offsetX, offsetY);
            this.drawGrid(cachedContext, node);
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

    private drawDialogs(context: CanvasRenderingContext2D, node: SceneNode): void {
        if (node.props.visible === false) return;
        if (node.type === 'dialog') {
            if (!node.props.open) return;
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
            return;
        }
        node.children.forEach((child) => this.drawDialogs(context, child));
    }

    private drawDropdownOverlays(context: CanvasRenderingContext2D, node: SceneNode): void {
        if (node.props.visible === false) return;
        if (node.type === 'popoverContent') return;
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

    private drawPopups(context: CanvasRenderingContext2D, root: SceneNode): void {
        root.traverse((node) => {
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

function hasDynamicGridContent(node: SceneNode): boolean {
    for (const child of node.children) {
        if (
            child.type === 'video' ||
            child.type === 'image' ||
            child.type === 'customDraw' ||
            child.type === 'canvasView' ||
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
