import type {
    AlertProps,
    ButtonProps,
    GlassButtonProps,
    GlassTabsProps,
    GlassCardProps,
    GlassSliderProps,
    GlassSwitchProps,
    GlassRadioProps,
    GlassCheckboxProps,
    GlassInputProps,
    CarouselItemProps,
    CarouselProps,
    CheckboxProps,
    CircleProps,
    CharacterProps,
    WeaponProps,
    CollapseItemProps,
    CollapseProps,
    CounterProps,
    CustomDrawProps,
    CanvasViewProps,
    DatePickerProps,
    DialogProps,
    DropdownProps,
    GridItemProps,
    GridProps,
    ScrollViewProps,
    StackProps,
    FlexProps,
    GroupProps,
    FormProps,
    FormItemProps,
    IconProps,
    ImageProps,
    InputProps,
    InputNumberProps,
    MenuProps,
    ProgressProps,
    TableProps,
    PaginationProps,
    TooltipProps,
    PopoverProps,
    PopoverContentProps,
    RadioProps,
    RectProps,
    SliderProps,
    SwitchProps,
    TabItemProps,
    TabsProps,
    TextProps,
    TextareaProps,
    UploadProps,
    VideoProps,
} from './components/types';

export type ComponentKind =
    | 'alert'
    | 'group'
    | 'form'
    | 'formItem'
    | 'grid'
    | 'scrollView'
    | 'stack'
    | 'flex'
    | 'gridItem'
    | 'rect'
    | 'circle'
    | 'character'
    | 'weapon'
    | 'text'
    | 'input'
    | 'glassInput'
    | 'inputNumber'
    | 'datePicker'
    | 'menu'
    | 'radio'
    | 'checkbox'
    | 'counter'
    | 'upload'
    | 'carousel'
    | 'carouselItem'
    | 'textarea'
    | 'dropdown'
    | 'slider'
    | 'switch'
    | 'button'
    | 'glassButton'
    | 'glassTabs'
    | 'glassCard'
    | 'glassSlider'
    | 'glassSwitch'
    | 'glassRadio'
    | 'glassCheckbox'
    | 'image'
    | 'icon'
    | 'dialog'
    | 'progress'
    | 'table'
    | 'pagination'
    | 'tooltip'
    | 'popover'
    | 'popoverContent'
    | 'tabs'
    | 'tabItem'
    | 'collapse'
    | 'collapseItem'
    | 'customDraw'
    | 'canvasView'
    | 'video';

export type Transform = readonly [number, number, number, number, number, number];

export interface TransformProps {
    x?: number;
    y?: number;
    rotation?: number;
    scaleX?: number;
    scaleY?: number;
    visible?: boolean;
    flexGrow?: number;
    flexShrink?: number;
    /** Accessible name for interactive controls. */
    ariaLabel?: string;
}

export interface CanvasEventTarget {
    readonly width: number;
    readonly height: number;
    getBoundingClientRect(): Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;
    setPointerCapture(pointerId: number): void;
    hasPointerCapture(pointerId: number): boolean;
    releasePointerCapture(pointerId: number): void;
}

export interface CanvasWheelEvent {
    currentTarget: CanvasEventTarget;
    clientX: number;
    clientY: number;
    deltaY: number;
    preventDefault(): void;
}

export interface CanvasGradientPoint {
    x: number;
    y: number;
}

export interface CanvasLinearGradient {
    type: 'linear';
    direction?: 'vertical' | 'horizontal' | 'diagonal';
    from?: CanvasGradientPoint;
    to?: CanvasGradientPoint;
    stops: Array<{ offset: number; color: string }>;
}

export interface CanvasConicGradient {
    type: 'conic';
    stops: Array<{ offset: number; color: string }>;
}

export interface CanvasRadialGradient {
    type: 'radial';
    stops: Array<{ offset: number; color: string }>;
}

export type CanvasPaint = string | CanvasLinearGradient;

export type {
    AlertProps,
    AlertType,
    ButtonProps,
    GlassButtonProps,
    GlassTabsProps,
    GlassCardProps,
    GlassSliderProps,
    GlassSwitchProps,
    GlassRadioProps,
    GlassCheckboxProps,
    GlassInputProps,
    CarouselItemProps,
    CarouselProps,
    CheckboxProps,
    ChoiceOption,
    CircleProps,
    CharacterAnimation,
    CharacterAction,
    CharacterCombatStyle,
    CharacterDirection,
    CharacterFacing,
    CharacterHand,
    CharacterPart,
    CharacterParts,
    CharacterPose,
    CharacterProps,
    CharacterWeapon,
    CharacterWeapons,
    WeaponProps,
    CollapseItemProps,
    CollapseProps,
    ComponentSize,
    CustomDrawProps,
    CustomDrawSize,
    CustomDrawClickEvent,
    CustomDrawHitTest,
    CanvasViewFit,
    CanvasViewPointerEvent,
    CanvasViewPointerEventHandler,
    CanvasViewProps,
    DatePickerProps,
    DialogProps,
    DropdownOption,
    DropdownProps,
    GridItemProps,
    GridProps,
    ScrollViewProps,
    ScrollbarProps,
    StackProps,
    FlexProps,
    GroupProps,
    FormProps,
    FormItemProps,
    FormRule,
    FormErrors,
    IconName,
    IconProps,
    IconVariant,
    ImageProps,
    InputProps,
    InputNumberProps,
    MenuItemData,
    MenuProps,
    ProgressProps,
    TableColumn,
    TableProps,
    TableCellNode,
    TableCellValue,
    TableRow,
    PaginationProps,
    CounterProps,
    TooltipProps,
    PopoverProps,
    PopoverContentProps,
    PopupPlacement,
    PopoverTrigger,
    RadioProps,
    RectProps,
    SliderProps,
    SwitchProps,
    TabItemProps,
    TabsProps,
    TextProps,
    TextareaProps,
    UploadProps,
    UploadRejection,
    VideoProps,
} from './components/types';

export interface CanvasComponentProps {
    alert: AlertProps;
    group: Omit<GroupProps, 'children'>;
    form: Omit<FormProps, 'children'>;
    formItem: Omit<FormItemProps, 'children'>;
    grid: Omit<GridProps, 'children'>;
    scrollView: Omit<ScrollViewProps, 'children'>;
    stack: Omit<StackProps, 'children'>;
    flex: Omit<FlexProps, 'children'>;
    gridItem: Omit<GridItemProps, 'children'>;
    rect: RectProps;
    circle: CircleProps;
    character: CharacterProps;
    weapon: WeaponProps;
    text: TextProps;
    input: InputProps;
    glassInput: GlassInputProps;
    inputNumber: InputNumberProps;
    datePicker: DatePickerProps;
    menu: MenuProps;
    radio: RadioProps;
    checkbox: CheckboxProps;
    counter: CounterProps;
    upload: UploadProps;
    carousel: Omit<CarouselProps, 'children'>;
    carouselItem: CarouselItemProps;
    textarea: TextareaProps;
    dropdown: DropdownProps;
    slider: SliderProps;
    switch: SwitchProps;
    button: Omit<ButtonProps, 'children'>;
    glassButton: Omit<GlassButtonProps, 'children'>;
    glassTabs: GlassTabsProps;
    glassCard: Omit<GlassCardProps, 'children'>;
    glassSlider: GlassSliderProps;
    glassSwitch: GlassSwitchProps;
    glassRadio: GlassRadioProps;
    glassCheckbox: GlassCheckboxProps;
    image: ImageProps;
    icon: IconProps;
    dialog: Omit<DialogProps, 'children'>;
    progress: ProgressProps;
    table: TableProps;
    pagination: PaginationProps;
    tooltip: Omit<TooltipProps, 'children'>;
    popover: Omit<PopoverProps, 'children'>;
    popoverContent: Omit<PopoverContentProps, 'children'>;
    tabs: Omit<TabsProps, 'children'>;
    tabItem: Omit<TabItemProps, 'children'>;
    collapse: Omit<CollapseProps, 'children'>;
    collapseItem: Omit<CollapseItemProps, 'children'>;
    customDraw: CustomDrawProps;
    canvasView: CanvasViewProps;
    video: VideoProps;
}

type KeysOfUnion<T> = T extends T ? keyof T : never;

export type CanvasNodeProps = CanvasComponentProps[ComponentKind];
export type CanvasNodePropKey = KeysOfUnion<CanvasNodeProps>;
export type CanvasNodePropValue<Key extends CanvasNodePropKey> = CanvasNodeProps extends infer Props
    ? Props extends object
        ? Key extends keyof Props
            ? Props[Key]
            : never
        : never
    : never;

export interface VNode {
    type: ComponentKind;
    key: string | null;
    props: Record<string, unknown>;
    children: VNode[];
}

export interface InputLayout {
    width: number;
    height: number;
    transform: Transform;
    visible: boolean;
    clipPath?: string;
    popupLayer?: number;
    description?: string;
    expanded?: boolean;
}

export type TextControlProps = InputProps | DatePickerProps | TextareaProps;

export interface InputEvents {
    input: (value: string, cursor: number) => void;
    selection: (cursor: number, selectionEnd?: number) => void;
    focus: () => void;
    blur: () => void;
    keyDown?: (key: 'ArrowUp' | 'ArrowDown') => void;
    nativeCaret?: (enabled: boolean) => void;
    horizontalScroll?: (scrollLeft: number) => void;
    textareaLayout?: (
        snapshot: import('./components/Input/textarea-layout').TextareaLayoutSnapshot,
    ) => void;
    scroll: (
        scrollTop: number,
        scrollHeight: number,
        clientHeight: number,
        clientWidth: number,
    ) => void;
}

export interface AccessibleControl {
    id: string;
    kind: 'button' | 'switch' | 'checkbox' | 'radio' | 'slider' | 'select' | 'search';
    label: string;
    layout: InputLayout;
    disabled: boolean;
    hidePointerFocusRing?: boolean;
    checked?: boolean;
    expanded?: boolean;
    group?: string;
    value?: string | number;
    min?: number;
    max?: number;
    step?: number;
    vertical?: boolean;
    options?: Array<{ label: string; value: string; disabled?: boolean }>;
    error?: string;
    pointerInteractive?: boolean;
    pressedFeedback?: boolean;
    setPressed?: (pressed: boolean) => void;
    activate?: () => void;
    focus?: () => void;
    change?: (value: string) => void;
    blur?: () => void;
    close?: () => void;
    keyDown?: (key: 'ArrowDown' | 'ArrowUp' | 'Enter') => void;
}

export interface AccessibilitySnapshot {
    controls: AccessibleControl[];
    order: string[];
    dropdownPopups?: Array<{ id: string; layout: InputLayout }>;
    alerts?: Array<{ id: string; text: string; assertive: boolean }>;
    dialog?: { id: string; label: string; cancel: () => void };
}

export interface WebInputBridge<
    TFile extends File | import('./components/Upload/upload').UploadFileInfo = File,
> {
    readonly deferImageErrors?: boolean;
    readonly nativeEmailCaret?: boolean;
    readonly nativeTextareaWordWrap?: boolean;
    readonly nativeTextControls?: boolean;
    readonly requiresFunctionalControls?: boolean;
    readonly requiresNumberStepperControls?: boolean;
    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void;
    update(id: string, props: TextControlProps, layout: InputLayout): void;
    focus?(id: string): void;
    focusControl?(id: string): boolean;
    focusedPopupLayer?(): number | undefined;
    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: TFile[]) => void,
    ): void;
    setOverlayVisible(visible: boolean): void;
    prepareAccessibility?(dialogId: string | undefined): void;
    syncAccessibility?(snapshot: AccessibilitySnapshot): void;
    syncPopupOverlays?(
        overlays: Array<{ x: number; y: number; width: number; height: number; layer: number }>,
        handlePointer: (
            type: 'down' | 'move' | 'up' | 'cancel' | 'leave',
            event: PointerEvent,
        ) => void,
    ): void;
    mountVideo?(
        id: string,
        src: string,
        onLoad: (error: Error | null, loadFailed?: boolean) => void,
        onTime: (currentTime: number, duration: number) => void,
        onFrame: (frame: CanvasImageSource, state: CanvasVideoState) => void,
    ): CanvasVideoResource;
    destroy(): void;
}

export interface CanvasVideoState {
    readonly workerProxy?: boolean;
    readyState: number;
    seeking: boolean;
    videoWidth: number;
    videoHeight: number;
    currentTime: number;
    duration: number;
    paused: boolean;
    ended: boolean;
    muted: boolean;
    loop: boolean;
    pictureInPicture?: boolean;
    play(): Promise<void>;
    pause(): void;
}

export interface CanvasVideoResource {
    src: string;
    video: CanvasVideoState;
    frame: CanvasImageSource | undefined;
    captureFrame(): void;
    enterFullscreen?(): void;
    fullscreenCleanup?: () => void;
    pictureInPicture?: boolean;
    pictureInPicturePaused?: boolean;
    dispose(): void;
}

export interface CanvasFrameNodeTransform {
    [index: string]: unknown;
    x?: number;
    y?: number;
    rotation?: number;
    scaleX?: number;
    scaleY?: number;
    visible?: boolean;
}

export interface CanvasFrameNode {
    readonly type: ComponentKind | 'root';
    readonly props: Readonly<Record<string, unknown>>;
    readonly children: readonly CanvasFrameNode[];
}

export interface CanvasRenderStats {
    /** Monotonically increasing identifier for renders from the same renderer. */
    readonly renderId?: number;
    readonly mode: 'full' | 'partial';
    readonly duration: number;
    readonly paintPixels: number;
    readonly canvasPixels: number;
    readonly drawCalls: number;
}

export interface CanvasFrameContext {
    /** Milliseconds elapsed since the previous frame (0 on the first frame, clamped to 100ms). */
    readonly deltaTime: number;
    /** Metrics from the previous completed render, or null before the first render. */
    readonly renderStats: CanvasRenderStats | null;
    /** Look up a mounted keyed node by its declared key (O(1) via engine index). */
    getNode(key: string): CanvasFrameNode | undefined;
    /** Update transform props on a keyed node and preserve them across reconciliations until cleared or removed. */
    setNodeTransform(key: string, transform: Partial<CanvasFrameNodeTransform>): boolean;
    /** Batch-update transform props on multiple keyed nodes in one pass. */
    setNodeTransforms(updates: Readonly<Record<string, Partial<CanvasFrameNodeTransform>>>): void;
    /** Release any runtime transform override on a keyed node so declarative props take effect again. */
    clearNodeTransform(key: string): boolean;
    /** Mark the scene dirty so it renders on this frame. */
    requestRender(): void;
}

export type CanvasFrameHandler = (time: number, context: CanvasFrameContext) => void;

export interface CanvasProps {
    width: number;
    height: number;
    style?: object;
    className?: string;
    ariaLabel?: string;
    accessibility?: boolean;
    staticCache?: boolean;
    touchEnabled?: boolean;
    showGridGuides?: boolean;
    showComponentBounds?: boolean;
    onReady?: () => void;
    onFrame?: CanvasFrameHandler;
    onEvent?: (event: CanvasUIEvent) => void;
    children?: unknown;
}

export interface CanvasUIEventTarget {
    readonly type: ComponentKind;
    readonly key: string | null;
}

interface CanvasUIEventPosition {
    readonly target: CanvasUIEventTarget | null;
    readonly x: number;
    readonly y: number;
    readonly localX?: number;
    readonly localY?: number;
}

export type CanvasUIPointerEvent = CanvasUIEventPosition & {
    readonly type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel' | 'click';
    readonly pointerId: number;
};

export type CanvasUIWheelEvent = CanvasUIEventPosition & {
    readonly type: 'wheel';
    readonly deltaY: number;
};

export type CanvasUIEvent = CanvasUIPointerEvent | CanvasUIWheelEvent;

export interface CanvasPointerEvent {
    currentTarget: CanvasEventTarget;
    clientX: number;
    clientY: number;
    pointerId: number;
    pointerType?: string;
    touchDragEnabled?: boolean;
    pressure?: number;
    isPrimary?: boolean;
    button?: number;
    buttons?: number;
    preventDefault(): void;
}

export const IDENTITY_TRANSFORM: Transform = [1, 0, 0, 1, 0, 0];
