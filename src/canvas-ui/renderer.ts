import { drawButton } from './components/Button';
import { drawGlassButton } from './glass-components/GlassButton';
import type { GlassButtonDrawProps } from './glass-components/GlassButton';
import { drawGlassTabs, glassTabsSize } from './glass-components/GlassTabs';
import type { GlassTabsDrawProps } from './glass-components/GlassTabs';
import { drawGlassCard } from './glass-components/GlassCard';
import type { GlassCardProps } from './glass-components/GlassCard';
import { drawGlassSlider } from './glass-components/GlassSlider';
import type { GlassSliderDrawProps } from './glass-components/GlassSlider';
import { drawGlassSwitch } from './glass-components/GlassSwitch';
import type { GlassSwitchDrawProps } from './glass-components/GlassSwitch';
import { drawGlassRadio, drawGlassCheckbox } from './glass-components/GlassChoice';
import type { GlassRadioDrawProps, GlassCheckboxDrawProps } from './glass-components/GlassChoice';
import { drawGlassInput } from './glass-components/GlassInput';
import type { GlassInputDrawProps } from './glass-components/GlassInput';
import { alertSize, drawAlert } from './components/Alert';
import { drawDialog } from './components/Dialog';
import { drawCircle } from './components/Circle';
import { characterLayers, characterPose, drawCharacter } from './components/Character';
import { drawCustomDraw } from './components/CustomDraw';
import { drawCanvasView } from './components/CanvasView';
import { drawCollapseItem } from './components/Collapse';
import { collapseHeaderLayout } from './components/Collapse/logic';
import {
    drawDropdown,
    drawDropdownOptions,
    dropdownMetrics,
    normalizeDropdownOptions,
} from './components/Dropdown';
import { drawMenu } from './components/Menu';
import { drawImage } from './components/Image';
import { drawProgress } from './components/Progress';
import { circleProgressGeometry, progressRatio } from './components/Progress/logic';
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
import { drawSwitch, SWITCH_HEIGHT, SWITCH_WIDTH } from './components/Switch';
import {
    drawVideo,
    formatVideoTime,
    videoControlsLayout,
    VIDEO_CONTROLS_FONT,
} from './components/Video';
import { drawTabs } from './components/Tabs';
import { drawText, measureTextBox } from './components/Text';
import { drawTextarea } from './components/Textarea';
import { SceneNode, sceneNodesByType } from './scene';
import { controlSize } from './engine/nodes';
import { nodeTransform } from './engine/transform';
import { gridScrollbarMetrics } from './engine/vnodes';
import {
    drawVerticalScrollbar,
    scrollbarGeometry,
    scrollbarThumbVisual,
} from './components/Scrollbar';
import { menuMetrics } from './components/Menu/logic';
import type { CanvasRenderStats, ComponentKind, Transform } from './types';
import { choiceOptions, optionLayoutWidth } from './components/ChoiceGroup';
import type { RectProps } from './components/Rect';
import type { CircleProps } from './components/Circle';
import type {
    CharacterAnimation,
    CharacterParts,
    CharacterProps,
    CharacterWeapons,
} from './components/Character';
import type { CustomDrawProps } from './components/CustomDraw';
import type { CanvasViewProps } from './components/CanvasView';
import type { TextDrawProps, TextProps } from './components/Text';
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
import {
    roundRectPath,
    canvasFont,
    DEFAULT_FONT_FAMILY,
    fitText,
    glyphCenteredMetricsY,
    measureTextWidth,
    paint,
    setThemeCanvasSource,
    TEXT_LINE_HEIGHT,
    themeColor,
} from './components/draw-utils';
import { inputClearBounds, textInputHeight } from './components/Input/size';
import { transformBounds } from './engine/spatial-index';
import type { Bounds } from './engine/spatial-index';
import { multiplyTransform } from './engine/transform';
import { nullishPropMessage, nullishPropProblem } from './engine/nullish-props';

/** Maps every drawable component kind to the exact props type its draw function consumes. */
interface DrawPropsMap {
    alert: AlertProps;
    rect: RectProps;
    circle: CircleProps;
    character: CharacterProps;
    customDraw: CustomDrawProps;
    canvasView: CanvasViewProps;
    text: TextProps;
    input: InputDrawProps;
    glassInput: GlassInputDrawProps;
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
    glassTabs: GlassTabsDrawProps;
    glassCard: GlassCardProps;
    glassSlider: GlassSliderDrawProps;
    glassSwitch: GlassSwitchDrawProps;
    glassRadio: GlassRadioDrawProps;
    glassCheckbox: GlassCheckboxDrawProps;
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
    character: drawCharacter,
    customDraw: drawCustomDraw,
    canvasView: drawCanvasView,
    text: drawText,
    input: drawInput,
    glassInput: drawGlassInput,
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
    glassTabs: drawGlassTabs,
    glassCard: drawGlassCard,
    glassSlider: drawGlassSlider,
    glassSwitch: drawGlassSwitch,
    glassRadio: drawGlassRadio,
    glassCheckbox: drawGlassCheckbox,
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
const TABLE_HOVER_PARTIAL_PROPS = new Set(['color']);
const WORKER_CUSTOM_DRAW_PARTIAL_PROPS = new Set([
    '_workerDrawBitmap',
    '_workerHitTestId',
    'hitTest',
]);
const PARTIAL_REPAINT_TYPES = new Set<SceneNode['type']>([
    'character',
    'glassButton',
    'glassTabs',
    'glassSlider',
    'glassSwitch',
    'glassRadio',
    'glassCheckbox',
    'glassInput',
    'input',
    'inputNumber',
    'datePicker',
    'textarea',
    'text',
    'button',
    'switch',
    'slider',
    'progress',
    'radio',
    'checkbox',
    'menu',
    'circle',
]);
const PARTIAL_RENDER_AREA_RATIO = 0.45;
const MAX_PARTIAL_REGIONS = 8;
const GLASS_BACKDROP_TYPES = new Set<SceneNode['type']>([
    'glassButton',
    'glassTabs',
    'glassCard',
    'glassSlider',
    'glassSwitch',
    'glassRadio',
    'glassCheckbox',
    'glassInput',
]);

function isStaticSubtree(node: SceneNode): boolean {
    return (
        STATIC_LAYER_TYPES.has(node.type) && node.children.every((child) => isStaticSubtree(child))
    );
}

interface LocalPaintBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

function switchPaintBounds(node: SceneNode, transform: Transform): Bounds | null {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let shadowPadding = 0;
    for (const props of [node.previousProps ?? node.props, node.props]) {
        const width = number(props.width, SWITCH_WIDTH);
        const height = number(props.height, SWITCH_HEIGHT);
        if (width <= 0 || height <= 0) return null;
        if (node.type === 'glassSwitch') {
            const radius = Math.min(width, height) / 2;
            const thumbRadius = radius - Math.min(3, radius / 2);
            // The thumb can enlarge during its transition and its hover spring.
            const thumbExtent = thumbRadius * 1.75 * 1.188;
            left = Math.min(left, 0, radius - thumbExtent);
            top = Math.min(top, 0, height / 2 - thumbExtent - 1.75);
            right = Math.max(right, width, width - radius + thumbExtent);
            bottom = Math.max(bottom, height, height / 2 + thumbExtent);
            const trackElevation = Math.min(1, height / 36);
            const thumbElevation = Math.min(1, (thumbRadius * 2) / 36);
            // GlassButton shadows use device-space blur and offset, including on uni-app.
            shadowPadding = Math.max(
                shadowPadding,
                (2 * 10 + 3) * trackElevation + 2,
                (2 * 15 + 4) * thumbElevation + 2,
            );
        } else {
            const radius = height / 2;
            const thumbRadius = Math.max(1, radius - 3);
            const thumbX = props.checked ? width - radius : radius;
            left = Math.min(left, 0, thumbX - thumbRadius);
            top = Math.min(top, 0, radius - thumbRadius);
            right = Math.max(right, width, thumbX + thumbRadius);
            bottom = Math.max(bottom, height, radius + thumbRadius);
        }
    }
    const bounds = transformBounds(transform, left, top, right - left, bottom - top);
    if (!bounds) return null;
    const padding = Math.ceil(shadowPadding) + 2;
    return {
        left: bounds.left - padding,
        top: bounds.top - padding,
        right: bounds.right + padding,
        bottom: bounds.bottom + padding,
    };
}

function glassTabsPaintBounds(node: SceneNode, transform: Transform): Bounds | null {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let shadowPadding = 0;
    for (const props of [node.previousProps ?? node.props, node.props]) {
        const options = choiceOptions(props.options);
        const { width, height } = glassTabsSize(props);
        if (!options.length || width <= 0 || height <= 0) return null;
        left = Math.min(left, 0);
        top = Math.min(top, 0);
        right = Math.max(right, width);
        bottom = Math.max(bottom, height);
        const selected = options.findIndex((option) => option.value === props.value);
        const position = props._glassDragPosition ?? props._glassPosition ?? selected;
        if (typeof position !== 'number' || !Number.isFinite(position)) return null;
        if ((selected >= 0 || props._glassDragPosition !== undefined) && position >= 0) {
            const itemWidth = width / options.length;
            const inset = Math.min(3, height / 4, itemWidth / 4);
            const lensWidth = Math.max(0, itemWidth - inset * 2);
            const lensHeight = Math.max(0, height - inset * 2);
            const centerX = position * itemWidth + inset + lensWidth / 2;
            const centerY = inset + lensHeight / 2;
            // The lens hover spring can enlarge it and lift it by one pixel.
            left = Math.min(left, centerX - (lensWidth * 1.188) / 2);
            top = Math.min(top, centerY - (lensHeight * 1.188) / 2 - 1);
            right = Math.max(right, centerX + (lensWidth * 1.188) / 2);
            bottom = Math.max(bottom, centerY + (lensHeight * 1.188) / 2);
        }
        shadowPadding = Math.max(shadowPadding, (2 * 10 + 3) * Math.min(1, height / 36) + 2, 9);
    }
    const bounds = transformBounds(transform, left, top, right - left, bottom - top);
    if (!bounds) return null;
    const padding = Math.ceil(shadowPadding) + 2;
    return {
        left: bounds.left - padding,
        top: bounds.top - padding,
        right: bounds.right + padding,
        bottom: bounds.bottom + padding,
    };
}

function glassInputPaintBounds(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    transform: Transform,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
    includeClearChanges: boolean,
): Bounds | null {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let shadowPadding = 0;
    const before = node.previousProps ?? node.props;
    const showsClear = (props: Record<string, unknown>): boolean =>
        Boolean(props.clearable && String(props.value ?? '') && !props.disabled && !props.readOnly);
    // The clear glyph is outside the text clip; unchanged ink does not need repainting.
    const clearChanged =
        includeClearChanges &&
        (showsClear(before) !== showsClear(node.props) ||
            (showsClear(node.props) && before.color !== node.props.color));
    for (const props of [before, node.props]) {
        const width = number(props.width, 200);
        const fontSize = number(props.fontSize, 14);
        const padding = number(props.padding, 8);
        if (
            width <= 0 ||
            (props.fontSize !== undefined && (props.fontSize !== fontSize || fontSize <= 0)) ||
            (props.padding !== undefined && (props.padding !== padding || padding < 0))
        )
            return null;
        const height = textInputHeight(props, false);
        left = Math.min(left, -0.5);
        top = Math.min(top, -0.5);
        right = Math.max(right, width + 0.5);
        bottom = Math.max(bottom, height + 0.5);
        shadowPadding = Math.max(shadowPadding, (2 * 10 + 3) * Math.min(1, height / 36) + 2);
        if (clearChanged && showsClear(props)) {
            if (typeof context.measureText !== 'function' || typeof context.font !== 'string')
                return null;
            const metrics = cachedPaintMetrics(
                context,
                '×',
                context.font,
                'center',
                'middle',
                cache,
            );
            const {
                actualBoundingBoxLeft: inkLeft,
                actualBoundingBoxRight: inkRight,
                actualBoundingBoxAscent: inkAscent,
                actualBoundingBoxDescent: inkDescent,
            } = metrics;
            if (![inkLeft, inkRight, inkAscent, inkDescent].every(Number.isFinite)) return null;
            const clear = inputClearBounds(width);
            const x = clear.x + clear.width / 2;
            left = Math.min(left, x - inkLeft);
            top = Math.min(top, height / 2 - inkAscent);
            right = Math.max(right, x + inkRight);
            bottom = Math.max(bottom, height / 2 + inkDescent);
        }
    }
    const bounds = transformBounds(transform, left, top, right - left, bottom - top);
    if (!bounds) return null;
    const padding = Math.ceil(shadowPadding) + 2;
    return {
        left: bounds.left - padding,
        top: bounds.top - padding,
        right: bounds.right + padding,
        bottom: bounds.bottom + padding,
    };
}

function sliderThumbBounds(
    props: Record<string, unknown>,
    glassSlider: boolean,
): LocalPaintBounds | null {
    const width = number(props.width, 160);
    const height = number(props.height, 32);
    const min = number(props.min, 0);
    const max = number(props.max, 100);
    const value = number(props.value, min);
    const radius = Math.max(0, Math.min(8, height / 3));
    const ratio = max <= min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
    const x = radius + ratio * Math.max(0, width - radius * 2);
    const dragScale = glassSlider
        ? 1 + 0.75 * Math.max(0, Math.min(1, number(props._dragProgress, 0)))
        : 1;
    const extent = glassSlider
        ? Math.max(radius * dragScale * 2 + 24, 48)
        : Math.max(radius * 2, 6) + 4;
    return {
        x: x - extent / 2,
        y: height / 2 - extent / 2,
        width: extent,
        height: extent,
    };
}

function choicePaintBounds(
    props: Record<string, unknown>,
    previous: Record<string, unknown>,
    iconOnly = false,
): LocalPaintBounds | null {
    const options = choiceOptions(props.options);
    if (!options.length) return null;
    const previousValues = previous.value;
    const currentValues = props.value;
    const previousSet = new Set(Array.isArray(previousValues) ? previousValues : []);
    const currentSet = new Set(Array.isArray(currentValues) ? currentValues : []);
    const hoverChanged =
        previous._glassHoverIndex !== props._glassHoverIndex ||
        previous._hoverProgress !== props._hoverProgress ||
        previous._hoverVelocity !== props._hoverVelocity;
    const changed = new Set<number>();
    options.forEach((option, index) => {
        if (
            previousSet.has(option.value) !== currentSet.has(option.value) ||
            (typeof previousValues === 'string' &&
                typeof currentValues === 'string' &&
                (previousValues === option.value || currentValues === option.value)) ||
            (hoverChanged &&
                (index === previous._glassHoverIndex || index === props._glassHoverIndex))
        )
            changed.add(index);
    });
    if (!changed.size) return null;
    const horizontal = props.direction !== 'vertical';
    const gap = number(props.gap, 12);
    const fontSize = number(props.fontSize, 14);
    const optionHeight = number(props.optionHeight, 28);
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    let offsetX = 0;
    let offsetY = 0;
    for (let index = 0; index < options.length; index++) {
        const option = options[index];
        if (changed.has(index)) {
            const x = horizontal ? offsetX : 0;
            const y = horizontal ? 0 : offsetY;
            if (iconOnly) {
                const centerY = y + optionHeight / 2;
                left = Math.min(left, x - 1);
                top = Math.min(top, centerY - 10);
                right = Math.max(right, x + 19);
                bottom = Math.max(bottom, centerY + 10);
            } else {
                left = Math.min(left, x);
                top = Math.min(top, y);
                right = Math.max(
                    right,
                    horizontal
                        ? x + 23 + optionLayoutWidth(option.label, fontSize)
                        : 23 + optionLayoutWidth(option.label, fontSize),
                );
                bottom = Math.max(bottom, y + optionHeight);
            }
        }
        if (horizontal) offsetX += optionLayoutWidth(option.label, fontSize) + gap;
        else offsetY += optionHeight + gap;
    }
    if (!Number.isFinite(left)) return null;
    if (iconOnly) return { x: left, y: top, width: right - left, height: bottom - top };
    return { x: left - 8, y: top - 8, width: right - left + 16, height: bottom - top + 16 };
}

function paintLocalBounds(node: SceneNode): LocalPaintBounds | null {
    if (!node.previousProps) return null;
    if (node.type === 'character') {
        const bounds: Bounds[] = [];
        for (const props of [node.previousProps, node.props]) {
            const parts = props.parts as CharacterParts;
            const weapons = props.weapons as CharacterWeapons | undefined;
            const animation = props.animation as CharacterAnimation | undefined;
            const animationTime = number(props._characterAnimationTime, 0);
            const action =
                props.action === 'walk' ||
                props.action === 'run' ||
                props.action === 'jump' ||
                props.action === 'fall'
                    ? props.action
                    : 'idle';
            const direction = props.direction;
            const pose = characterPose(
                action,
                number(props._characterTime, 0),
                direction === 'backward' ? 'backward' : 'forward',
            );
            const facingTransform: Transform =
                props.facing === 'left'
                    ? [-1, 0, 0, 1, number(props.width, 0), 0]
                    : [1, 0, 0, 1, 0, 0];
            for (const layer of characterLayers(
                parts,
                pose,
                weapons,
                props.facing === 'left' ? 'left' : 'right',
                animation,
                animationTime,
                { width: number(props.width, 0), height: number(props.height, 0) },
                props.combat === true,
                action,
            )) {
                let transform = facingTransform;
                for (const step of layer.transforms) transform = multiplyTransform(transform, step);
                transform = multiplyTransform(transform, {
                    x: -layer.part.pivotX,
                    y: -layer.part.pivotY,
                });
                const partBounds = transformBounds(
                    transform,
                    0,
                    0,
                    layer.part.width,
                    layer.part.height,
                );
                if (!partBounds) return null;
                bounds.push(partBounds);
            }
        }
        if (!bounds.length) return null;
        const left = Math.min(...bounds.map((bound) => bound.left)) - 2;
        const top = Math.min(...bounds.map((bound) => bound.top)) - 2;
        const right = Math.max(...bounds.map((bound) => bound.right)) + 2;
        const bottom = Math.max(...bounds.map((bound) => bound.bottom)) + 2;
        return { x: left, y: top, width: right - left, height: bottom - top };
    }
    if (node.type === 'menu') {
        return scrollbarPaintBounds(
            node,
            number(node.props.width, 240),
            number(node.props.height, 320),
        );
    }
    if (node.type === 'glassSlider' || node.type === 'slider') {
        const glassSlider = node.type === 'glassSlider';
        if (!glassSlider && node.previousProps.value !== node.props.value) {
            return {
                x: -2,
                y: -2,
                width: number(node.props.width, 160) + 4,
                height: number(node.props.height, 32) + 4,
            };
        }
        const before = sliderThumbBounds(node.previousProps, glassSlider);
        const after = sliderThumbBounds(node.props, glassSlider);
        if (!before || !after) return null;
        const left = Math.min(before.x, after.x);
        const top = Math.min(before.y, after.y);
        const right = Math.max(before.x + before.width, after.x + after.width);
        const bottom = Math.max(before.y + before.height, after.y + after.height);
        return { x: left, y: top, width: right - left, height: bottom - top };
    }
    if (node.type === 'inputNumber') {
        const { width, height } = controlSize(node);
        return { x: -2, y: -2, width: width + 4, height: height + 4 };
    }
    if (
        node.type === 'glassCheckbox' ||
        node.type === 'checkbox' ||
        node.type === 'glassRadio' ||
        node.type === 'radio'
    ) {
        return choicePaintBounds(
            node.props,
            node.previousProps,
            node.type === 'checkbox' || node.type === 'radio',
        );
    }
    if (node.type === 'text') {
        const beforeWidth = number(node.previousProps._textWidth, controlSize(node).width);
        const afterWidth = number(node.props._textWidth, controlSize(node).width);
        const beforeHeight = number(node.previousProps._textHeight, controlSize(node).height);
        const afterHeight = number(node.props._textHeight, controlSize(node).height);
        const left = 0;
        const top = 0;
        return {
            x: left - 8,
            y: top - 8,
            width: Math.max(beforeWidth, afterWidth) + 16,
            height: Math.max(beforeHeight, afterHeight) + 16,
        };
    }
    return null;
}

function scrollbarPaintBounds(node: SceneNode, width: number, height: number): LocalPaintBounds {
    let left = -2;
    let top = -2;
    let right = width + 2;
    let bottom = height + 2;
    for (const props of [node.previousProps, node.props]) {
        if (!props || number(props._scrollbarDragProgress, 0) <= 0) continue;
        const geometry =
            node.type === 'menu'
                ? (() => {
                      const metrics = menuMetrics(props as unknown as MenuDrawProps);
                      return scrollbarGeometry(
                          metrics.width,
                          metrics.height,
                          metrics.contentHeight,
                          metrics.scrollTop,
                          props,
                      );
                  })()
                : gridScrollbarMetrics(props);
        const thumb = scrollbarThumbVisual(
            geometry,
            props,
            number(props._scrollbarDragProgress, 0),
        );
        left = Math.min(left, thumb.x - 2);
        top = Math.min(top, thumb.y - 2);
        right = Math.max(right, thumb.x + thumb.width + 2);
        bottom = Math.max(bottom, thumb.y + thumb.height + 2);
    }
    return { x: left, y: top, width: right - left, height: bottom - top };
}

function changedOnly(node: SceneNode, allowed: ReadonlySet<string>): boolean {
    if (!node.previousProps) return !node.selfDirty;
    return Object.keys({ ...node.previousProps, ...node.props }).every(
        (key) =>
            node.previousProps?.[key] === node.props[key] ||
            allowed.has(key) ||
            (key === '_tooltipLines' &&
                sameTooltipLines(node.previousProps?.[key], node.props[key])) ||
            (key.startsWith('on') &&
                typeof node.previousProps?.[key] === 'function' &&
                typeof node.props[key] === 'function'),
    );
}

function sameTooltipLines(before: unknown, after: unknown): boolean {
    return (
        Array.isArray(before) &&
        Array.isArray(after) &&
        before.length === after.length &&
        before.every((line: unknown, index: number) => line === after[index])
    );
}

const DROPDOWN_PARTIAL_PROPS = new Set([
    'open',
    'value',
    '_search',
    '_optionScroll',
    '_activeOption',
    '_hoverOption',
    'focused',
]);
const TABS_PARTIAL_PROPS = new Set(['activeKey', '_activeKey', '_tabItems']);
const TOOLTIP_PARTIAL_PROPS = new Set(['open', '_popupOpen']);
const ALERT_PARTIAL_PROPS = new Set(['visible', '_userVisible', '_alertClosed']);
const VIDEO_PARTIAL_PROPS = new Set([
    'paused',
    'currentTime',
    '_videoControlsVisible',
    '_videoScrubRatio',
    '_videoFrame',
]);
const POPUP_CONTENT_PARTIAL_PROPS = new Set([
    'visible',
    '_userVisible',
    '_popupX',
    '_popupY',
    '_popupLayer',
]);
const VISIBILITY_PARTIAL_PROPS = new Set(['visible']);
const SCROLL_SUBTREE_PARTIAL_PROPS = new Set(['visible', '_gridContentHeight', '_scrollTop']);
const COLLAPSE_PARTIAL_PROPS = new Set(['activeKeys', '_activeKeys']);
const COLLAPSE_ITEM_PARTIAL_PROPS = new Set(['y', '_expanded']);
const COUNTER_PARTIAL_PROPS = new Set(['value']);
const COUNTER_BUTTON_PARTIAL_PROPS = new Set(['disabled', 'pressed']);
const COUNTER_TEXT_PARTIAL_PROPS = new Set(['text', '_textWidth', '_textHeight']);
const LAYOUT_SIZE_PARTIAL_PROPS = new Set([
    '_flexWidth',
    '_flexHeight',
    '_stackWidth',
    '_stackHeight',
]);
const LAYOUT_POSITION_PARTIAL_PROPS = new Set(['x', 'y', '_stackLayoutX', '_stackLayoutY']);

function stableLayoutAncestors(node: SceneNode | null): boolean {
    for (let ancestor = node; ancestor; ancestor = ancestor.parent) {
        if (
            ancestor.selfDirty &&
            ((ancestor.type !== 'flex' && ancestor.type !== 'stack') ||
                !changedOnly(ancestor, LAYOUT_SIZE_PARTIAL_PROPS))
        )
            return false;
    }
    return true;
}

function subtreePaintBounds(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    parentTransform: Transform,
    previous: boolean,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
    movedRoot = false,
    counterRoot = false,
): { bounds: Bounds | null } | null {
    if (
        context.globalCompositeOperation !== 'source-over' ||
        context.filter !== 'none' ||
        context.shadowBlur !== 0 ||
        context.shadowOffsetX !== 0 ||
        context.shadowOffsetY !== 0 ||
        context.shadowColor !== 'rgba(0, 0, 0, 0)'
    )
        return null;
    let bounds: Bounds | null = null;
    const add = (next: Bounds | null): boolean => {
        if (!next) return false;
        if (!bounds) bounds = next;
        else {
            bounds.left = Math.min(bounds.left, next.left);
            bounds.top = Math.min(bounds.top, next.top);
            bounds.right = Math.max(bounds.right, next.right);
            bounds.bottom = Math.max(bounds.bottom, next.bottom);
        }
        return true;
    };
    const addText = (
        text: string,
        font: string,
        align: CanvasTextAlign,
        baseline: CanvasTextBaseline,
        transform: Transform,
        x: number,
        y: number,
        centeredLineHeight?: number,
    ): boolean => {
        const metrics = cachedPaintMetrics(context, text, font, align, baseline, cache);
        const {
            actualBoundingBoxLeft: left,
            actualBoundingBoxRight: right,
            actualBoundingBoxAscent: ascent,
            actualBoundingBoxDescent: descent,
        } = metrics;
        const textY =
            centeredLineHeight === undefined
                ? y
                : glyphCenteredMetricsY(metrics, y + centeredLineHeight / 2, y);
        return (
            [left, right, ascent, descent].every(Number.isFinite) &&
            add(
                transformBounds(
                    transform,
                    x - left - 2,
                    textY - ascent - 2,
                    left + right + 4,
                    ascent + descent + 4,
                ),
            )
        );
    };
    const visit = (item: SceneNode, parent: Transform, root: boolean): boolean => {
        const allowed =
            counterRoot && root
                ? COUNTER_PARTIAL_PROPS
                : counterRoot && item.type === 'button' && item.props._counterButton === true
                  ? COUNTER_BUTTON_PARTIAL_PROPS
                  : counterRoot && item.type === 'text' && item.props._counterValue === true
                    ? COUNTER_TEXT_PARTIAL_PROPS
                    : root && movedRoot
                      ? LAYOUT_POSITION_PARTIAL_PROPS
                      : item.type === 'scrollView'
                        ? SCROLL_SUBTREE_PARTIAL_PROPS
                        : VISIBILITY_PARTIAL_PROPS;
        if (item.selfDirty && !changedOnly(item, allowed)) return false;
        const props = previous ? (item.previousProps ?? item.props) : item.props;
        if (props.visible === false) return true;
        const transform = multiplyTransform(parent, props);
        if (item.type === 'text') {
            const size = number(props.fontSize, 16);
            if (size <= 0 || !Number.isFinite(size)) return false;
            const font = canvasFont(
                size,
                typeof props.fontFamily === 'string' ? props.fontFamily : DEFAULT_FONT_FAMILY,
                props.fontWeight === 'bold' ? 'bold' : undefined,
            );
            const align =
                props.textAlign === 'center' || props.textAlign === 'right'
                    ? props.textAlign
                    : 'left';
            const baseline = (
                props._counterValue ? 'alphabetic' : (props.baseline ?? 'top')
            ) as CanvasTextBaseline;
            const box = measureTextBox(props as unknown as TextDrawProps);
            const anchorX = align === 'center' ? box.width / 2 : align === 'right' ? box.width : 0;
            for (const [index, line] of box.lines.entries())
                if (
                    !addText(
                        line,
                        font,
                        align,
                        baseline,
                        transform,
                        anchorX,
                        index * size * TEXT_LINE_HEIGHT,
                        props._counterValue === true
                            ? number(props.height, box.height)
                            : props._tableBodyCell === true
                              ? size * TEXT_LINE_HEIGHT
                              : undefined,
                    )
                )
                    return false;
        } else if (item.type === 'radio' || item.type === 'checkbox') {
            const fontSize = number(props.fontSize, 14);
            const optionHeight = number(props.optionHeight, 28);
            const gap = number(props.gap, 12);
            if (![fontSize, optionHeight, gap].every(Number.isFinite) || fontSize <= 0)
                return false;
            let x = 0;
            let y = 0;
            for (const option of choiceOptions(props.options)) {
                const centerY = y + optionHeight / 2;
                if (
                    !add(transformBounds(transform, x - 1, centerY - 10, 20, 20)) ||
                    !addText(
                        option.label,
                        canvasFont(fontSize),
                        context.textAlign || 'start',
                        'middle',
                        transform,
                        x + 23,
                        centerY,
                        0,
                    )
                )
                    return false;
                if (props.direction !== 'vertical')
                    x += optionLayoutWidth(option.label, fontSize) + gap;
                else y += optionHeight + gap;
            }
        } else if (item.type === 'textarea' || item.type === 'inputNumber') {
            const width = number(props.width, 200);
            const height =
                item.type === 'textarea'
                    ? textInputHeight({ ...props, rows: props.rows ?? 4 }, true)
                    : textInputHeight(props, false);
            if (
                width <= 0 ||
                height <= 0 ||
                !add(transformBounds(transform, -8, -8, width + 16, height + 16))
            )
                return false;
        } else if (
            item.type === 'dialog' ||
            item.type === 'popoverContent' ||
            item.type === 'customDraw' ||
            item.type === 'canvasView'
        ) {
            return false;
        } else if (
            item.type === 'scrollView' ||
            (item.type === 'grid' && typeof props.height === 'number')
        ) {
            let safe = true;
            item.traverse((child) => {
                if (
                    child !== item &&
                    ((child.selfDirty && !changedOnly(child, VISIBILITY_PARTIAL_PROPS)) ||
                        child.type === 'customDraw' ||
                        child.type === 'canvasView' ||
                        child.type === 'dialog' ||
                        child.type === 'popoverContent')
                )
                    safe = false;
            });
            const width = number(props._gridWidth, number(props.width, 0));
            const height = number(props.height, 0);
            return (
                safe &&
                width > 0 &&
                height > 0 &&
                add(transformBounds(transform, -1, -1, width + 2, height + 2))
            );
        } else if (item.type === 'gridItem' && props.backgroundColor) {
            const width = number(props._gridItemWidth, 0);
            const height = number(props._gridItemHeight, 0);
            if (width < 0 || height < 0 || !add(transformBounds(transform, 0, 0, width, height)))
                return false;
        } else if (item.type !== 'root' && looseDrawComponent[item.type]) {
            const width = context.canvas.width;
            const height = context.canvas.height;
            const viewport = { left: 0, top: 0, right: width, bottom: height };
            if (!nodeOutsideViewport(context, item, transform, viewport, cache)) {
                // Reuse conservative culling to bound paint; unknown types cover the whole canvas.
                const edge = (horizontal: boolean, start: boolean): number => {
                    let low = 0;
                    let high = horizontal ? width : height;
                    while (high - low > 1) {
                        const mid = (low + high) / 2;
                        const region = horizontal
                            ? { ...viewport, left: start ? 0 : mid, right: start ? mid : width }
                            : { ...viewport, top: start ? 0 : mid, bottom: start ? mid : height };
                        const outside = nodeOutsideViewport(
                            context,
                            item,
                            transform,
                            region,
                            cache,
                        );
                        if (outside === start) low = mid;
                        else high = mid;
                    }
                    return start ? low : high;
                };
                const next = {
                    left: edge(true, true),
                    top: edge(false, true),
                    right: edge(true, false),
                    bottom: edge(false, false),
                };
                if (!add(next)) return false;
            }
        }
        return item.children.every((child) => visit(child, transform, false));
    };
    return visit(node, parentTransform, true) ? { bounds } : null;
}

function collapsePaintBounds(
    context: CanvasRenderingContext2D,
    node: SceneNode,
    canvasTransform: Transform,
    cache: WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>,
): Bounds | null {
    if (
        context.globalCompositeOperation !== 'source-over' ||
        context.filter !== 'none' ||
        context.shadowBlur !== 0 ||
        context.shadowOffsetX !== 0 ||
        context.shadowOffsetY !== 0 ||
        context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
        !Number.isFinite(context.lineWidth)
    )
        return null;
    let bounds: Bounds | null = null;
    const add = (next: Bounds | null): boolean => {
        if (!next) return false;
        if (!bounds) bounds = next;
        else {
            bounds.left = Math.min(bounds.left, next.left);
            bounds.top = Math.min(bounds.top, next.top);
            bounds.right = Math.max(bounds.right, next.right);
            bounds.bottom = Math.max(bounds.bottom, next.bottom);
        }
        return true;
    };
    const addText = (
        text: string,
        font: string,
        align: CanvasTextAlign,
        baseline: CanvasTextBaseline,
        transform: Transform,
        x: number,
        y: number,
    ): boolean => {
        const metrics = cachedPaintMetrics(context, text, font, align, baseline, cache);
        const {
            actualBoundingBoxLeft: left,
            actualBoundingBoxRight: right,
            actualBoundingBoxAscent: ascent,
            actualBoundingBoxDescent: descent,
        } = metrics;
        if (![left, right, ascent, descent].every(Number.isFinite)) return false;
        const textY = glyphCenteredMetricsY(metrics, y);
        return add(
            transformBounds(
                transform,
                x - left - 2,
                textY - ascent - 2,
                left + right + 4,
                ascent + descent + 4,
            ),
        );
    };
    const transform = composeTransform(canvasTransform, nodeTransform(node));
    for (const item of node.children) {
        if (item.type !== 'collapseItem' || !changedOnly(item, COLLAPSE_ITEM_PARTIAL_PROPS))
            return null;
        for (const previous of [true, false]) {
            const props = previous ? (item.previousProps ?? item.props) : item.props;
            if (props.visible === false) continue;
            const itemTransform = multiplyTransform(transform, props);
            const width = number(props._collapseWidth, 300);
            const height = number(props._collapseHeaderHeight, 40);
            const padding = Math.max(2, context.lineWidth / 2 + 1);
            if (
                width <= 0 ||
                height <= 0 ||
                !add(
                    transformBounds(
                        itemTransform,
                        -padding,
                        -padding,
                        width + 2 * padding,
                        height + 2 * padding,
                    ),
                )
            )
                return null;
            context.save();
            context.font = canvasFont(14);
            const { textX, textWidth } = collapseHeaderLayout(width, height);
            const title =
                textWidth > 0 ? fitText(context, String(props.title ?? ''), textWidth) : '';
            context.restore();
            if (
                title &&
                !addText(title, canvasFont(14), 'left', 'middle', itemTransform, textX, height / 2)
            )
                return null;
            if (props._expanded) {
                const bodyHeight = number(props._collapseBodyHeight, number(props.height, 100));
                if (
                    bodyHeight <= 0 ||
                    !add(
                        transformBounds(
                            itemTransform,
                            -padding,
                            height - padding,
                            width + 2 * padding,
                            bodyHeight + 2 * padding,
                        ),
                    )
                )
                    return null;
            }
            for (const child of item.children) {
                const childBounds = subtreePaintBounds(
                    context,
                    child,
                    itemTransform,
                    previous,
                    cache,
                );
                if (!childBounds || (childBounds.bounds && !add(childBounds.bounds))) return null;
            }
        }
    }
    return bounds;
}

function now(): number {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
}

export class CanvasRenderer {
    private gridCaches = new WeakMap<SceneNode, GridCache>();
    private dropdownSubtrees = new WeakMap<SceneNode, { revision: number; hasOpen: boolean }>();
    private staticLayers: StaticLayer[] = [];
    private staticCacheEnabled = false;
    private buildingStaticLayer = false;
    private staticLayerDrawFailed = false;
    private fontIds = new WeakMap<FontFace, number>();
    private nextFontId = 0;
    private lastRoot: SceneNode | null = null;
    private lastStructureRevision = -1;
    private cacheEnabled = true;
    private paintMetrics = new WeakMap<CanvasRenderingContext2D, Map<string, TextMetrics>>();
    private lastRenderStats: CanvasRenderStats | null = null;
    private renderId = 0;
    private drawCalls = 0;

    getLastRenderStats(): CanvasRenderStats | null {
        return this.lastRenderStats;
    }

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
        const startedAt = now();
        this.drawCalls = 0;
        this.cacheEnabled = cacheEnabled;
        this.paintMetrics = new WeakMap();
        if (!cacheEnabled) this.invalidateGridCache();
        const canvas = context.canvas;
        const viewports = this.partialRenderViewport(context, root);
        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        if (viewports) {
            for (const viewport of viewports) {
                context.clearRect(
                    viewport.left,
                    viewport.top,
                    viewport.right - viewport.left,
                    viewport.bottom - viewport.top,
                );
            }
        } else {
            context.setTransform(1, 0, 0, 1, 0, 0);
            context.clearRect(0, 0, canvas.width, canvas.height);
        }
        context.restore();
        context.save();
        if (viewports) {
            const originalTransform = context.getTransform();
            context.setTransform(1, 0, 0, 1, 0, 0);
            context.beginPath();
            for (const viewport of viewports) {
                context.rect(
                    viewport.left,
                    viewport.top,
                    viewport.right - viewport.left,
                    viewport.bottom - viewport.top,
                );
            }
            context.clip();
            context.setTransform(
                originalTransform.a,
                originalTransform.b,
                originalTransform.c,
                originalTransform.d,
                originalTransform.e,
                originalTransform.f,
            );
        }
        if (!this.drawStaticLayers(context, root, viewports ?? undefined))
            this.drawNode(context, root, undefined, viewports ?? undefined);
        this.drawDialogs(context, root);
        if (sceneNodesByType(root, 'dropdown').some((node) => node.props.open))
            this.drawDropdownOverlays(context, root);
        this.drawPopups(context, root);
        context.restore();
        root.traverse((node) => {
            node.dirty = false;
            node.selfDirty = false;
            node.paintOnlyDirty = false;
            node.previousProps = null;
        });
        this.lastRoot = root;
        this.lastStructureRevision = root.structureRevision;
        this.lastRenderStats = {
            renderId: ++this.renderId,
            mode: viewports ? 'partial' : 'full',
            duration: now() - startedAt,
            paintPixels: viewports
                ? viewports.reduce(
                      (sum, viewport) =>
                          sum + (viewport.right - viewport.left) * (viewport.bottom - viewport.top),
                      0,
                  )
                : canvas.width * canvas.height,
            canvasPixels: canvas.width * canvas.height,
            drawCalls: this.drawCalls,
        };
    }

    private partialRenderViewport(
        context: CanvasRenderingContext2D,
        root: SceneNode,
    ): Bounds[] | null {
        if (
            !this.staticCacheEnabled ||
            typeof context.getTransform !== 'function' ||
            root.dirty !== true ||
            root.selfDirty ||
            !root.children.length
        )
            return null;
        if (
            sceneNodesByType(root, 'dialog').some((node) => node.props.open === true) ||
            sceneNodesByType(root, 'popoverContent').some(
                (node) => node.parent?.type !== 'tooltip' && isVisiblePopup(node),
            )
        )
            return null;
        const dirty: SceneNode[] = [];
        root.traverse((node) => {
            if (node.dirty && !node.children.some((child) => child.dirty)) dirty.push(node);
        });
        if (!dirty.length) return null;
        const repaintNodes = new Set<SceneNode>();
        const movedLayoutNodes = new Set<SceneNode>();
        const counterNodes = new Set<SceneNode>();
        for (const node of dirty) {
            if (
                node.type === 'customDraw' &&
                node.props._workerDrawBitmap &&
                node.previousProps?._workerDrawBitmap &&
                node.children.length === 0 &&
                changedOnly(node, WORKER_CUSTOM_DRAW_PARTIAL_PROPS)
            ) {
                for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                repaintNodes.add(node);
                continue;
            }
            if (node.type === 'alert' || node.type === 'video') {
                if (
                    node.children.length ||
                    (node.type === 'alert'
                        ? !node.previousProps || !changedOnly(node, ALERT_PARTIAL_PROPS)
                        : !node.paintOnlyDirty ||
                          (node.previousProps !== null && !changedOnly(node, VIDEO_PARTIAL_PROPS)))
                )
                    return null;
                for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                repaintNodes.add(node);
                continue;
            }
            if (node.type === 'popoverContent') {
                if (
                    node.parent?.type !== 'tooltip' ||
                    !changedOnly(node, POPUP_CONTENT_PARTIAL_PROPS) ||
                    !changedOnly(node.parent, TOOLTIP_PARTIAL_PROPS)
                )
                    return null;
                for (let ancestor = node.parent.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                repaintNodes.add(node);
                continue;
            }
            if (
                node.type === 'dropdown' &&
                (node.parent?.type !== 'pagination' ||
                    node.props.open === true ||
                    node.previousProps?.open === true)
            ) {
                if (!changedOnly(node, DROPDOWN_PARTIAL_PROPS)) return null;
                for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty || ancestor.type === 'popoverContent') return null;
                }
                repaintNodes.add(node);
                continue;
            }
            const counter =
                node.type === 'counter'
                    ? node
                    : node.parent?.type === 'counter'
                      ? node.parent
                      : null;
            if (
                counter &&
                typeof counter.props._counterStateKey === 'string' &&
                (counter.selfDirty ||
                    !node.paintOnlyDirty ||
                    (node.type === 'text' && node.props._counterValue === true))
            ) {
                if (
                    root !== this.lastRoot ||
                    root.structureRevision !== this.lastStructureRevision ||
                    !stableLayoutAncestors(counter.parent)
                )
                    return null;
                repaintNodes.add(counter);
                counterNodes.add(counter);
                continue;
            }
            let tabs: SceneNode | null = node;
            while (tabs && tabs.type !== 'tabs') tabs = tabs.parent;
            if (tabs?.selfDirty && changedOnly(tabs, TABS_PARTIAL_PROPS)) {
                let safe = true;
                tabs.traverse((child) => {
                    if (
                        child !== tabs &&
                        child.selfDirty &&
                        !changedOnly(child, VISIBILITY_PARTIAL_PROPS)
                    )
                        safe = false;
                });
                for (let ancestor = tabs.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) safe = false;
                }
                if (!safe) return null;
                repaintNodes.add(tabs);
                continue;
            }
            let collapse: SceneNode | null = node;
            while (collapse && collapse.type !== 'collapse') collapse = collapse.parent;
            if (collapse?.selfDirty && changedOnly(collapse, COLLAPSE_PARTIAL_PROPS)) {
                if (
                    root !== this.lastRoot ||
                    root.structureRevision !== this.lastStructureRevision ||
                    !stableLayoutAncestors(collapse.parent)
                )
                    return null;
                repaintNodes.add(collapse);
                continue;
            }
            let moved: SceneNode | null = node;
            while (
                moved &&
                !(
                    (moved.parent?.type === 'flex' || moved.parent?.type === 'stack') &&
                    moved.selfDirty &&
                    moved.previousProps &&
                    changedOnly(moved, LAYOUT_POSITION_PARTIAL_PROPS)
                )
            )
                moved = moved.parent;
            if (
                moved &&
                root === this.lastRoot &&
                root.structureRevision === this.lastStructureRevision &&
                stableLayoutAncestors(moved.parent)
            ) {
                repaintNodes.add(moved);
                movedLayoutNodes.add(moved);
                continue;
            }
            let pagination: SceneNode | null = node;
            while (pagination && pagination.type !== 'pagination') pagination = pagination.parent;
            if (pagination && typeof pagination.props._paginationStateKey === 'string') {
                for (let ancestor = pagination.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                if (
                    pagination.previousProps &&
                    Object.keys({ ...pagination.previousProps, ...pagination.props }).some(
                        (key) =>
                            key !== 'current' &&
                            key !== 'pageSize' &&
                            key !== '_paginationWidth' &&
                            pagination.previousProps?.[key] !== pagination.props[key] &&
                            !(
                                key.startsWith('on') &&
                                typeof pagination.previousProps?.[key] === 'function' &&
                                typeof pagination.props[key] === 'function'
                            ),
                    )
                )
                    return null;
                const width = Math.max(
                    number(pagination.props._paginationWidth, 0),
                    number(pagination.previousProps?._paginationWidth, 0),
                );
                if (
                    width <= 0 ||
                    pagination.children.some((child) =>
                        [child.props, child.previousProps].some(
                            (props) =>
                                props &&
                                ((child.type === 'dropdown' && props.open === true) ||
                                    number(props.rotation, 0) !== 0 ||
                                    number(props.scaleX, 1) !== 1 ||
                                    number(props.scaleY, 1) !== 1 ||
                                    number(props.x, 0) < 0 ||
                                    number(props.y, 0) < 0 ||
                                    number(props.x, 0) + number(props.width, 0) > width ||
                                    number(props.y, 0) +
                                        number(props.height, number(props._textHeight, 0)) >
                                        36),
                        ),
                    )
                )
                    return null;
                repaintNodes.add(pagination);
                continue;
            }
            let scrollView: SceneNode | null = null;
            for (let ancestor: SceneNode | null = node; ancestor; ancestor = ancestor.parent) {
                if (
                    (ancestor.type === 'scrollView' ||
                        (ancestor.type === 'grid' && typeof ancestor.props.height === 'number')) &&
                    ancestor.selfDirty &&
                    ancestor.previousProps
                )
                    scrollView = ancestor;
            }
            if (scrollView) {
                for (let ancestor = scrollView.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                if (
                    Object.keys({ ...scrollView.previousProps, ...scrollView.props }).some(
                        (key) =>
                            key !== '_scrollTop' &&
                            key !== '_scrollbarDragProgress' &&
                            scrollView.previousProps?.[key] !== scrollView.props[key],
                    )
                )
                    return null;
                repaintNodes.add(scrollView);
                continue;
            }
            let carousel: SceneNode | null = node;
            while (carousel && carousel.type !== 'carousel') carousel = carousel.parent;
            if (carousel) {
                for (let ancestor = carousel.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                if (
                    carousel.previousProps &&
                    Object.keys({ ...carousel.previousProps, ...carousel.props }).some(
                        (key) =>
                            key !== '_activeIndex' &&
                            key !== '_transitionProgress' &&
                            carousel.previousProps?.[key] !== carousel.props[key],
                    )
                )
                    return null;
                repaintNodes.add(carousel);
            } else {
                const tableHover = node.type === 'rect' && node.props._tablePart === 'hover';
                if (!node.paintOnlyDirty || (!PARTIAL_REPAINT_TYPES.has(node.type) && !tableHover))
                    return null;
                if (tableHover && !changedOnly(node, TABLE_HOVER_PARTIAL_PROPS)) return null;
                for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.selfDirty) return null;
                }
                repaintNodes.add(node);
            }
        }
        for (const node of repaintNodes) {
            if (node.parent && counterNodes.has(node.parent)) repaintNodes.delete(node);
        }
        const canvasTransform = contextTransform(context);
        if (!canvasTransform) return null;
        const regions: Bounds[] = [];
        for (const node of repaintNodes) {
            if (node.type === 'customDraw') {
                if (
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0 ||
                    context.shadowOffsetX !== 0 ||
                    context.shadowOffsetY !== 0
                )
                    return null;
                const width = number(node.props.width, 0);
                const height = number(node.props.height, 0);
                if (width <= 0 || height <= 0) return null;
                const transform = composeTransform(canvasTransform, nodeTransform(node));
                const bounds = transformBounds(transform, 0, 0, width, height);
                if (!bounds) return null;
                regions.push({
                    left: bounds.left - 2,
                    top: bounds.top - 2,
                    right: bounds.right + 2,
                    bottom: bounds.bottom + 2,
                });
                continue;
            }
            if (
                node.type === 'switch' ||
                node.type === 'glassSwitch' ||
                node.type === 'glassTabs' ||
                node.type === 'glassInput'
            ) {
                if (
                    node.children.length ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0 ||
                    context.shadowOffsetX !== 0 ||
                    context.shadowOffsetY !== 0
                )
                    return null;
                const transform = composeTransform(canvasTransform, nodeTransform(node));
                const bounds =
                    node.type === 'glassInput'
                        ? glassInputPaintBounds(context, node, transform, this.paintMetrics, true)
                        : node.type === 'glassTabs'
                          ? glassTabsPaintBounds(node, transform)
                          : switchPaintBounds(node, transform);
                if (!bounds) return null;
                regions.push(bounds);
                continue;
            }
            if (node.type === 'collapse') {
                const bounds = collapsePaintBounds(
                    context,
                    node,
                    canvasTransform,
                    this.paintMetrics,
                );
                if (!bounds) return null;
                regions.push(bounds);
                continue;
            }
            if (movedLayoutNodes.has(node) || counterNodes.has(node)) {
                if (!node.parent) return null;
                let left = Infinity;
                let top = Infinity;
                let right = -Infinity;
                let bottom = -Infinity;
                const parentTransform = composeTransform(
                    canvasTransform,
                    nodeTransform(node.parent),
                );
                for (const previous of [true, false]) {
                    const result = subtreePaintBounds(
                        context,
                        node,
                        parentTransform,
                        previous,
                        this.paintMetrics,
                        movedLayoutNodes.has(node),
                        counterNodes.has(node),
                    );
                    if (!result) return null;
                    if (!result.bounds) continue;
                    left = Math.min(left, result.bounds.left);
                    top = Math.min(top, result.bounds.top);
                    right = Math.max(right, result.bounds.right);
                    bottom = Math.max(bottom, result.bounds.bottom);
                }
                if (Number.isFinite(left)) regions.push({ left, top, right, bottom });
                continue;
            }
            let boundsLocal: LocalPaintBounds | null = null;
            let transform = composeTransform(canvasTransform, nodeTransform(node));
            if (node.type === 'alert') {
                const { width, height } = alertSize(node.previousProps ?? node.props);
                if (
                    width <= 0 ||
                    height <= 0 ||
                    !Number.isFinite(context.lineWidth) ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0
                )
                    return null;
                const padding = Math.max(2, context.lineWidth / 2 + 1);
                boundsLocal = {
                    x: -padding,
                    y: -padding,
                    width: width + padding * 2,
                    height: height + padding * 2,
                };
            } else if (node.type === 'video') {
                const { width, height } = node.props;
                if (
                    typeof width !== 'number' ||
                    !Number.isFinite(width) ||
                    width <= 0 ||
                    typeof height !== 'number' ||
                    !Number.isFinite(height) ||
                    height <= 0 ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0
                )
                    return null;
                const padding = 48;
                const video = node.props._videoElement as
                    { duration: number; currentTime: number } | undefined;
                if (
                    node.props.controls === true &&
                    (node.props.controlsOnHover !== true ||
                        node.props._videoControlsVisible === true) &&
                    video
                ) {
                    const duration =
                        Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
                    const currentTime =
                        typeof node.props._videoScrubRatio === 'number'
                            ? duration * Math.min(1, Math.max(0, node.props._videoScrubRatio))
                            : duration > 0
                              ? Math.min(Math.max(0, video.currentTime), duration)
                              : 0;
                    const text = `${formatVideoTime(currentTime)} / ${formatVideoTime(duration)}`;
                    const textWidth = measureTextWidth(text, VIDEO_CONTROLS_FONT);
                    const layout = videoControlsLayout(width, height, textWidth);
                    if (layout.track.width > 0) {
                        const metrics = cachedPaintMetrics(
                            context,
                            text,
                            VIDEO_CONTROLS_FONT,
                            'left',
                            'middle',
                            this.paintMetrics,
                        );
                        const {
                            actualBoundingBoxLeft,
                            actualBoundingBoxRight,
                            actualBoundingBoxAscent,
                            actualBoundingBoxDescent,
                        } = metrics;
                        const x = width - 36 - textWidth;
                        const y = layout.track.y + layout.track.height / 2;
                        if (
                            ![
                                actualBoundingBoxLeft,
                                actualBoundingBoxRight,
                                actualBoundingBoxAscent,
                                actualBoundingBoxDescent,
                            ].every(Number.isFinite) ||
                            x - actualBoundingBoxLeft < -padding ||
                            x + actualBoundingBoxRight > width + padding ||
                            y - actualBoundingBoxAscent < -padding ||
                            y + actualBoundingBoxDescent > height + padding
                        )
                            return null;
                    }
                }
                boundsLocal = {
                    x: -padding,
                    y: -padding,
                    width: width + padding * 2,
                    height: height + padding * 2,
                };
            } else if (node.type === 'rect' && node.props._tablePart === 'hover') {
                const width = number(node.props.width, 0);
                const height = number(node.props.height, 0);
                if (width <= 0 || height <= 0) return null;
                boundsLocal = { x: -1, y: -1, width: width + 2, height: height + 2 };
            } else if (node.type === 'pagination') {
                const width = Math.max(
                    number(node.props._paginationWidth, 0),
                    number(node.previousProps?._paginationWidth, 0),
                );
                boundsLocal = { x: -4, y: -4, width: width + 8, height: 44 };
            } else if (node.type === 'scrollView' || node.type === 'grid') {
                const width = number(node.props._gridWidth, number(node.props.width, 0));
                const height = number(node.props.height, 0);
                if (width <= 0 || height <= 0) return null;
                boundsLocal = scrollbarPaintBounds(node, width, height);
            } else if (node.type === 'carousel') {
                const width = number(node.props.width, 300);
                const height = number(node.props.height, 180);
                if (width <= 0 || height <= 0) return null;
                const count = number(node.props._itemCount, 0);
                const padding = Math.max(20, ((count - 1) * 14 - width) / 2 + 6);
                boundsLocal = {
                    x: -padding,
                    y: -padding,
                    width: width + padding * 2,
                    height: height + padding * 2,
                };
            } else if (node.type === 'tabs') {
                const width = number(node.props.width, 300);
                const height = number(node.props.height, 200);
                const headerHeight = number(node.props.headerHeight, 40);
                if (width <= 0 || height <= 0 || headerHeight < 0) return null;
                boundsLocal = {
                    x: -20,
                    y: -20,
                    width: width + 40,
                    height: Math.max(height, headerHeight) + 40,
                };
            } else if (node.type === 'dropdown') {
                const before = node.previousProps ?? node.props;
                const height = number(node.props.height, 36);
                const width = number(node.props.width, 200);
                if (
                    width <= 0 ||
                    height <= 0 ||
                    !Number.isFinite(context.lineWidth) ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0
                )
                    return null;
                const popupHeight = Math.max(
                    before.open ? dropdownMetrics(before).popupHeight : 0,
                    node.props.open ? dropdownMetrics(node.props).popupHeight : 0,
                );
                const padding = Math.max(2, context.lineWidth / 2 + 1);
                let left = Math.min(0, width - 18) - padding;
                let top = Math.min(0, height / 2 - 3) - padding;
                let right = width + padding;
                let bottom = Math.max(height + popupHeight, height / 2 + 3) + padding;
                for (const props of [before, node.props]) {
                    const selected = normalizeDropdownOptions(props.options).find(
                        (option) => option.value === String(props.value ?? ''),
                    );
                    const label =
                        selected?.label ??
                        (typeof props.placeholder === 'string' ? props.placeholder : 'Select...');
                    const font = canvasFont(number(props.fontSize, 14));
                    context.save();
                    context.font = font;
                    const text = fitText(
                        context,
                        label,
                        Math.max(0, width - (props.clearable && props.value ? 56 : 34)),
                    );
                    context.restore();
                    const labels = [{ text, x: 8 }];
                    if (props.clearable && props.value) labels.push({ text: '×', x: width - 38 });
                    for (const label of labels) {
                        const metrics = cachedPaintMetrics(
                            context,
                            label.text,
                            font,
                            context.textAlign || 'start',
                            'middle',
                            this.paintMetrics,
                        );
                        const {
                            actualBoundingBoxLeft,
                            actualBoundingBoxRight,
                            actualBoundingBoxAscent,
                            actualBoundingBoxDescent,
                        } = metrics;
                        if (
                            ![
                                actualBoundingBoxLeft,
                                actualBoundingBoxRight,
                                actualBoundingBoxAscent,
                                actualBoundingBoxDescent,
                            ].every(Number.isFinite)
                        )
                            return null;
                        const textY = glyphCenteredMetricsY(metrics, height / 2);
                        left = Math.min(left, label.x - actualBoundingBoxLeft - 2);
                        top = Math.min(top, textY - actualBoundingBoxAscent - 2);
                        right = Math.max(right, label.x + actualBoundingBoxRight + 2);
                        bottom = Math.max(bottom, textY + actualBoundingBoxDescent + 2);
                    }
                }
                boundsLocal = {
                    x: left,
                    y: top,
                    width: right - left,
                    height: bottom - top,
                };
            } else if (node.type === 'popoverContent') {
                const before = node.previousProps ?? node.props;
                const boxes = [before, node.props]
                    .filter((props) => props.visible !== false)
                    .map((props) => ({
                        x: props._popupX,
                        y: props._popupY,
                        width: props.width,
                        height: props.height,
                    }));
                if (
                    !boxes.length ||
                    boxes.some(
                        (box) =>
                            typeof box.x !== 'number' ||
                            typeof box.y !== 'number' ||
                            typeof box.width !== 'number' ||
                            typeof box.height !== 'number',
                    )
                )
                    return null;
                const left = Math.min(...boxes.map((box) => Number(box.x)));
                const top = Math.min(...boxes.map((box) => Number(box.y)));
                const right = Math.max(...boxes.map((box) => Number(box.x) + Number(box.width)));
                const bottom = Math.max(...boxes.map((box) => Number(box.y) + Number(box.height)));
                if (
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0
                )
                    return null;
                let textLeft = left;
                let textTop = top;
                let textRight = right;
                let textBottom = bottom;
                for (const props of [before, node.props]) {
                    if (props.visible === false) continue;
                    if (!Array.isArray(props._tooltipLines)) return null;
                    for (const [index, line] of props._tooltipLines.entries()) {
                        if (typeof line !== 'string') return null;
                        const metrics = cachedPaintMetrics(
                            context,
                            line,
                            canvasFont(14),
                            context.textAlign || 'start',
                            'middle',
                            this.paintMetrics,
                        );
                        const {
                            actualBoundingBoxLeft,
                            actualBoundingBoxRight,
                            actualBoundingBoxAscent,
                            actualBoundingBoxDescent,
                        } = metrics;
                        if (
                            ![
                                actualBoundingBoxLeft,
                                actualBoundingBoxRight,
                                actualBoundingBoxAscent,
                                actualBoundingBoxDescent,
                            ].every(Number.isFinite)
                        )
                            return null;
                        const x = number(props._popupX, 0) + 8;
                        const y = number(props._popupY, 0) + 17 + index * 18;
                        textLeft = Math.min(textLeft, x - actualBoundingBoxLeft);
                        textTop = Math.min(textTop, y - actualBoundingBoxAscent);
                        textRight = Math.max(textRight, x + actualBoundingBoxRight);
                        textBottom = Math.max(textBottom, y + actualBoundingBoxDescent);
                    }
                }
                boundsLocal = {
                    x: textLeft - 2,
                    y: textTop - 2,
                    width: textRight - textLeft + 4,
                    height: textBottom - textTop + 4,
                };
                transform = canvasTransform;
            } else if (node.type === 'progress') {
                if (
                    node.props.type === 'circle' ||
                    node.previousProps?.type === 'circle' ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0 ||
                    context.shadowOffsetX !== 0 ||
                    context.shadowOffsetY !== 0
                )
                    return null;
                const width = number(node.props.width, 200);
                const height = number(node.props.height, 12);
                if (width <= 0 || height <= 0) return null;
                let left = 0;
                let top = 0;
                let right = width;
                let bottom = height;
                if (node.props.showText) {
                    for (const props of [node.previousProps ?? node.props, node.props]) {
                        const text = `${Math.round(progressRatio(props.value, props.min, props.max) * 100)}%`;
                        const metrics = cachedPaintMetrics(
                            context,
                            text,
                            canvasFont(Math.max(10, height)),
                            context.textAlign || 'start',
                            'middle',
                            this.paintMetrics,
                        );
                        const {
                            actualBoundingBoxLeft,
                            actualBoundingBoxRight,
                            actualBoundingBoxAscent,
                            actualBoundingBoxDescent,
                        } = metrics;
                        if (
                            ![
                                actualBoundingBoxLeft,
                                actualBoundingBoxRight,
                                actualBoundingBoxAscent,
                                actualBoundingBoxDescent,
                            ].every(Number.isFinite)
                        )
                            return null;
                        left = Math.min(left, width + 8 - actualBoundingBoxLeft);
                        top = Math.min(top, height / 2 - actualBoundingBoxAscent);
                        right = Math.max(right, width + 8 + actualBoundingBoxRight);
                        bottom = Math.max(bottom, height / 2 + actualBoundingBoxDescent);
                    }
                }
                boundsLocal = {
                    x: left - 2,
                    y: top - 2,
                    width: right - left + 4,
                    height: bottom - top + 4,
                };
            } else if (node.type === 'datePicker') {
                const { width, height } = controlSize(node);
                const padding = Math.max(48, width * 0.2, height * 0.25);
                if (
                    width <= 0 ||
                    height <= 0 ||
                    !Number.isFinite(context.lineWidth) ||
                    context.lineWidth > padding * 2 ||
                    context.globalCompositeOperation !== 'source-over' ||
                    context.filter !== 'none' ||
                    context.shadowColor !== 'rgba(0, 0, 0, 0)' ||
                    context.shadowBlur !== 0
                )
                    return null;
                for (const props of [node.previousProps ?? node.props, node.props]) {
                    const value = String(props.value ?? '');
                    const text =
                        value ||
                        (typeof props.placeholder === 'string' ? props.placeholder : 'Select date');
                    const metrics = cachedPaintMetrics(
                        context,
                        text,
                        canvasFont(number(props.fontSize, 14)),
                        context.textAlign || 'start',
                        'middle',
                        this.paintMetrics,
                    );
                    const {
                        actualBoundingBoxLeft,
                        actualBoundingBoxRight,
                        actualBoundingBoxAscent,
                        actualBoundingBoxDescent,
                    } = metrics;
                    if (
                        ![
                            actualBoundingBoxLeft,
                            actualBoundingBoxRight,
                            actualBoundingBoxAscent,
                            actualBoundingBoxDescent,
                        ].every(Number.isFinite) ||
                        8 - actualBoundingBoxLeft < -padding ||
                        8 + actualBoundingBoxRight > width + padding ||
                        height / 2 - actualBoundingBoxAscent < -padding ||
                        height / 2 + actualBoundingBoxDescent > height + padding
                    )
                        return null;
                }
            } else {
                boundsLocal = paintLocalBounds(node);
            }
            if (!boundsLocal) {
                const { width, height } = controlSize(node);
                if (width <= 0 || height <= 0) return null;
                const padding = Math.max(48, width * 0.2, height * 0.25);
                boundsLocal = {
                    x: -padding,
                    y: -padding,
                    width: width + padding * 2,
                    height: height + padding * 2,
                };
            }
            const bounds = transformBounds(
                transform,
                boundsLocal.x,
                boundsLocal.y,
                boundsLocal.width,
                boundsLocal.height,
            );
            if (!bounds) return null;
            regions.push(bounds);
        }
        const viewports = regions
            .map((bounds) => ({
                left: Math.max(0, Math.floor(bounds.left)),
                top: Math.max(0, Math.floor(bounds.top)),
                right: Math.min(context.canvas.width, Math.ceil(bounds.right)),
                bottom: Math.min(context.canvas.height, Math.ceil(bounds.bottom)),
            }))
            .filter((bounds) => bounds.right > bounds.left && bounds.bottom > bounds.top);
        if (!viewports.length || viewports.length > MAX_PARTIAL_REGIONS) return null;
        const glassBounds: Bounds[] = [];
        let invalidGlassBounds = false;
        let transformed =
            canvasTransform[0] !== 1 ||
            canvasTransform[1] !== 0 ||
            canvasTransform[2] !== 0 ||
            canvasTransform[3] !== 1 ||
            !Number.isInteger(canvasTransform[4]) ||
            !Number.isInteger(canvasTransform[5]);
        root.traverse((node) => {
            if (
                number(node.props.rotation, 0) !== 0 ||
                number(node.props.scaleX, 1) !== 1 ||
                number(node.props.scaleY, 1) !== 1
            )
                transformed = true;
            if (!GLASS_BACKDROP_TYPES.has(node.type)) return;
            if (
                node.type === 'glassSwitch' ||
                node.type === 'glassTabs' ||
                node.type === 'glassInput'
            ) {
                if (
                    node.type === 'glassInput' &&
                    number(node.props.width, 200) <= 0 &&
                    number((node.previousProps ?? node.props).width, 200) <= 0
                )
                    return;
                if (
                    node.type === 'glassTabs' &&
                    !choiceOptions(node.props.options).length &&
                    !choiceOptions(node.previousProps?.options).length
                )
                    return;
                const transform = composeTransform(canvasTransform, nodeTransform(node));
                const bounds =
                    node.type === 'glassInput'
                        ? glassInputPaintBounds(context, node, transform, this.paintMetrics, false)
                        : node.type === 'glassTabs'
                          ? glassTabsPaintBounds(node, transform)
                          : switchPaintBounds(node, transform);
                if (bounds) glassBounds.push(bounds);
                else invalidGlassBounds = true;
                return;
            }
            const { width, height } = controlSize(node);
            if (width <= 0 || height <= 0) return;
            const padding = node.type === 'glassCard' ? 0 : Math.max(4, width * 0.1, height * 0.2);
            const bounds = transformBounds(
                composeTransform(canvasTransform, nodeTransform(node)),
                -padding,
                -padding,
                width + padding * 2,
                height + padding * 2,
            );
            if (bounds) glassBounds.push(bounds);
        });
        if (invalidGlassBounds) return null;
        // Complex clips can rasterize transformed content differently from a full frame.
        if (transformed && viewports.length > 1) {
            const first = viewports[0];
            for (const viewport of viewports.slice(1)) {
                first.left = Math.min(first.left, viewport.left);
                first.top = Math.min(first.top, viewport.top);
                first.right = Math.max(first.right, viewport.right);
                first.bottom = Math.max(first.bottom, viewport.bottom);
            }
            viewports.length = 1;
        }
        // A glass surface must sample a fully repainted backdrop, not its previous frame.
        let expanded: boolean;
        do {
            expanded = false;
            for (const viewport of viewports) {
                for (const bounds of glassBounds) {
                    if (
                        bounds.right <= viewport.left ||
                        bounds.left >= viewport.right ||
                        bounds.bottom <= viewport.top ||
                        bounds.top >= viewport.bottom
                    )
                        continue;
                    const nextLeft = Math.max(0, Math.floor(bounds.left));
                    const nextTop = Math.max(0, Math.floor(bounds.top));
                    const nextRight = Math.min(context.canvas.width, Math.ceil(bounds.right));
                    const nextBottom = Math.min(context.canvas.height, Math.ceil(bounds.bottom));
                    if (
                        nextLeft < viewport.left ||
                        nextTop < viewport.top ||
                        nextRight > viewport.right ||
                        nextBottom > viewport.bottom
                    ) {
                        viewport.left = Math.min(viewport.left, nextLeft);
                        viewport.top = Math.min(viewport.top, nextTop);
                        viewport.right = Math.max(viewport.right, nextRight);
                        viewport.bottom = Math.max(viewport.bottom, nextBottom);
                        expanded = true;
                    }
                }
            }
            for (let i = 0; i < viewports.length; i++) {
                for (let j = i + 1; j < viewports.length; j++) {
                    const a = viewports[i];
                    const b = viewports[j];
                    if (
                        a.right < b.left ||
                        b.right < a.left ||
                        a.bottom < b.top ||
                        b.bottom < a.top
                    )
                        continue;
                    a.left = Math.min(a.left, b.left);
                    a.top = Math.min(a.top, b.top);
                    a.right = Math.max(a.right, b.right);
                    a.bottom = Math.max(a.bottom, b.bottom);
                    viewports.splice(j--, 1);
                    expanded = true;
                }
            }
        } while (expanded);
        const area = viewports.reduce(
            (sum, viewport) =>
                sum + (viewport.right - viewport.left) * (viewport.bottom - viewport.top),
            0,
        );
        if (
            !area ||
            area > context.canvas.width * context.canvas.height * PARTIAL_RENDER_AREA_RATIO
        )
            return null;
        return viewports;
    }

    private drawStaticLayers(
        context: CanvasRenderingContext2D,
        root: SceneNode,
        viewport?: Bounds[],
    ): boolean {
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
            !root.children.some((node) => node.dirty)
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
            if (root.children[start].dirty || !isStaticSubtree(root.children[start])) {
                this.drawNode(context, root.children[start], undefined, viewport);
                start++;
                continue;
            }
            let end = start + 1;
            while (
                end < root.children.length &&
                !root.children[end].dirty &&
                isStaticSubtree(root.children[end])
            )
                end++;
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
                this.drawNode(context, root.children[index], undefined, viewport);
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
        this.drawCalls++;
        context.save();
        try {
            draw(context, node.props);
        } catch (error) {
            if (this.buildingStaticLayer) this.staticLayerDrawFailed = true;
            const problem =
                node.type === 'root'
                    ? undefined
                    : nullishPropProblem({
                          type: node.type,
                          key: null,
                          props: node.props,
                          children: [],
                      });
            if (problem)
                console.error(
                    nullishPropMessage(problem.component, problem.property, problem.value),
                    error,
                );
            else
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
        viewport?: Bounds[],
    ): void {
        if (node.props.visible === false) return;
        if (
            node.type === 'rect' &&
            node.props._tablePart === 'hover' &&
            node.props.color === 'transparent'
        )
            return;
        if (node.type === 'dialog' || node.type === 'popoverContent') return;
        const parent = parentTransform ?? contextTransform(context);
        const transform = parent ? multiplyTransform(parent, node.props) : undefined;
        if (
            node.type === 'group' &&
            transform &&
            viewport &&
            viewport.every((bounds) =>
                subtreeOutsideViewport(context, node, transform, bounds, this.paintMetrics),
            )
        )
            return;
        const culled =
            transform && viewport
                ? viewport.every((bounds) => outsideViewport(context, node, transform, bounds))
                : false;
        if (culled && node.children.length === 0) return;
        context.save();
        context.translate(number(node.props.x, 0), number(node.props.y, 0));
        context.rotate(number(node.props.rotation, 0));
        context.scale(number(node.props.scaleX, 1), number(node.props.scaleY, 1));
        if (node.props.disabled === true && node.props._paginationCurrent !== true)
            context.globalAlpha *= DISABLED_OPACITY;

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
        } else if (node.type === 'group' && node.props._tableCell === true) {
            context.save();
            context.beginPath();
            context.rect(0, 0, number(node.props.width, 0), number(node.props.height, 0));
            context.clip();
            node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
            context.restore();
        } else {
            node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
        }
        context.restore();
    }

    private drawGrid(
        context: CanvasRenderingContext2D,
        node: SceneNode,
        parentTransform?: Transform,
        parentViewport?: Bounds[],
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
                ? parentViewport
                      .map((bounds) => ({
                          left: Math.max(scrollViewport.left, bounds.left),
                          top: Math.max(scrollViewport.top, bounds.top),
                          right: Math.min(scrollViewport.right, bounds.right),
                          bottom: Math.min(scrollViewport.bottom, bounds.bottom),
                      }))
                      .filter((bounds) => bounds.left < bounds.right && bounds.top < bounds.bottom)
                : scrollViewport
                  ? [scrollViewport]
                  : parentViewport;
        node.children.forEach((child) => this.drawNode(context, child, transform, viewport));
        context.restore();
        drawGridScrollbar(context, node);
    }

    private drawCachedGrid(context: CanvasRenderingContext2D, node: SceneNode): boolean {
        if (
            !this.cacheEnabled ||
            node.props.virtual !== true ||
            number(node.props._scrollbarDragProgress, 0) > 0 ||
            typeof context.getTransform !== 'function' ||
            (!context.canvas.ownerDocument && typeof OffscreenCanvas === 'undefined') ||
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
            const headerHeight = node.props.title == null ? 0 : 56;
            context.save();
            context.beginPath();
            context.rect(
                x + 12,
                y + headerHeight,
                Math.max(0, width - 24),
                Math.max(0, height - headerHeight - (node.props.footer === null ? 0 : 56)),
            );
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
            if (!isVisiblePopup(node)) return;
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

function isVisiblePopup(node: SceneNode): boolean {
    if (
        node.type !== 'popoverContent' ||
        node.props.visible === false ||
        !node.parent ||
        (node.parent.type !== 'tooltip' && node.parent.type !== 'popover')
    )
        return false;
    let ancestor: SceneNode | null = node.parent;
    while (ancestor) {
        if (ancestor.props.visible === false) return false;
        ancestor = ancestor.parent;
    }
    return true;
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

function composeTransform(left: Transform, right: Transform): Transform {
    const [a, b, c, d, e, f] = left;
    const [g, h, i, j, k, l] = right;
    return [
        a * g + c * h,
        b * g + d * h,
        a * i + c * j,
        b * i + d * j,
        a * k + c * l + e,
        b * k + d * l + f,
    ];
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
        const fontFamily =
            typeof props.fontFamily === 'string' ? props.fontFamily : DEFAULT_FONT_FAMILY;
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
        const font = canvasFont(fontSize);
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
        const metrics = cachedPaintMetrics(context, text, font, 'center', 'middle', cache);
        return textOutsideViewport(
            context,
            transform,
            viewport,
            text,
            font,
            'center',
            'middle',
            width / 2,
            glyphCenteredMetricsY(metrics, height / 2),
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
        if (typeof context.measureText !== 'function') return false;
        const labelMetrics = cachedPaintMetrics(
            context,
            props.options[0],
            canvasFont(14),
            context.textAlign,
            'middle',
            cache,
        );
        return (
            boundsOutsideViewport(viewport, transform, 0.5, 5.5, 17, 17) &&
            textOutsideViewport(
                context,
                transform,
                viewport,
                props.options[0],
                canvasFont(14),
                context.textAlign,
                'middle',
                23,
                glyphCenteredMetricsY(labelMetrics, 14),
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
        const progressCircle =
            node.type === 'progress' && node.props.type === 'circle'
                ? circleProgressGeometry(node.props)
                : undefined;
        width = progressCircle?.width ?? number(node.props.width, defaultWidth);
        height = progressCircle?.height ?? number(node.props.height, defaultHeight);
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
            number(child.props._scrollbarDragProgress, 0) > 0 ||
            child.type === 'video' ||
            child.type === 'image' ||
            child.type === 'customDraw' ||
            child.type === 'canvasView' ||
            child.type === 'glassButton' ||
            child.type === 'glassTabs' ||
            child.type === 'glassCard' ||
            child.type === 'glassSlider' ||
            child.type === 'glassSwitch' ||
            child.type === 'glassRadio' ||
            child.type === 'glassCheckbox' ||
            child.type === 'glassInput' ||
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
    const metrics = gridScrollbarMetrics(node.props);
    drawVerticalScrollbar(
        context,
        node.props,
        metrics,
        'rgba(0, 0, 0, 0.08)',
        'rgba(0, 0, 0, 0.35)',
        '--canvas-ui-scrollbar-track',
        '--canvas-ui-scrollbar-thumb',
        number(node.props._scrollbarDragProgress, 0),
    );
}

function number(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
