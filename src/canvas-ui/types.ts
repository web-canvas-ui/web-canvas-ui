import type {
    ButtonProps,
    CarouselItemProps,
    CarouselProps,
    CheckboxProps,
    CircleProps,
    CollapseItemProps,
    CollapseProps,
    CustomDrawProps,
    CanvasViewProps,
    DatePickerProps,
    DialogProps,
    DropdownProps,
    GridItemProps,
    GridProps,
    GroupProps,
    FormProps,
    FormItemProps,
    IconProps,
    ImageProps,
    InputProps,
    ProgressProps,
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
    | 'group'
    | 'form'
    | 'formItem'
    | 'grid'
    | 'gridItem'
    | 'rect'
    | 'circle'
    | 'text'
    | 'input'
    | 'datePicker'
    | 'radio'
    | 'checkbox'
    | 'upload'
    | 'carousel'
    | 'carouselItem'
    | 'textarea'
    | 'dropdown'
    | 'slider'
    | 'switch'
    | 'button'
    | 'image'
    | 'icon'
    | 'dialog'
    | 'progress'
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
    /** Accessible name for interactive controls. */
    ariaLabel?: string;
}

export interface CanvasWheelEvent {
    currentTarget: HTMLCanvasElement;
    clientX: number;
    clientY: number;
    deltaY: number;
    preventDefault(): void;
}

export type {
    ButtonProps,
    CarouselItemProps,
    CarouselProps,
    CheckboxProps,
    ChoiceOption,
    CircleProps,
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
    GroupProps,
    FormProps,
    FormItemProps,
    FormRule,
    FormValue,
    FormValues,
    FormErrors,
    FormController,
    IconName,
    IconProps,
    IconVariant,
    ImageProps,
    InputProps,
    ProgressProps,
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
    group: Omit<GroupProps, 'children'>;
    form: Omit<FormProps, 'children'>;
    formItem: Omit<FormItemProps, 'children'>;
    grid: Omit<GridProps, 'children'>;
    gridItem: Omit<GridItemProps, 'children'>;
    rect: RectProps;
    circle: CircleProps;
    text: TextProps;
    input: InputProps;
    datePicker: DatePickerProps;
    radio: RadioProps;
    checkbox: CheckboxProps;
    upload: UploadProps;
    carousel: Omit<CarouselProps, 'children'>;
    carouselItem: CarouselItemProps;
    textarea: TextareaProps;
    dropdown: DropdownProps;
    slider: SliderProps;
    switch: SwitchProps;
    button: Omit<ButtonProps, 'children'>;
    image: ImageProps;
    icon: IconProps;
    dialog: Omit<DialogProps, 'children'>;
    progress: ProgressProps;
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
}

export type TextControlProps = InputProps | DatePickerProps | TextareaProps;

export interface InputEvents {
    input: (value: string, cursor: number) => void;
    selection: (cursor: number, selectionEnd?: number) => void;
    focus: () => void;
    blur: () => void;
    nativeCaret?: (enabled: boolean) => void;
    horizontalScroll?: (scrollLeft: number) => void;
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
    checked?: boolean;
    group?: string;
    value?: string | number;
    min?: number;
    max?: number;
    step?: number;
    options?: Array<{ label: string; value: string; disabled?: boolean }>;
    error?: string;
    pointerInteractive?: boolean;
    activate?: () => void;
    change?: (value: string) => void;
    blur?: () => void;
    close?: () => void;
    keyDown?: (key: 'ArrowDown' | 'ArrowUp' | 'Enter') => void;
}

export interface AccessibilitySnapshot {
    controls: AccessibleControl[];
    order: string[];
    dialog?: { id: string; label: string; cancel: () => void };
}

export interface WebInputBridge {
    readonly nativeEmailCaret?: boolean;
    mount(
        id: string,
        props: TextControlProps,
        layout: InputLayout,
        events: InputEvents,
    ): () => void;
    update(id: string, props: TextControlProps, layout: InputLayout): void;
    focus?(id: string): void;
    pickFiles(
        accept: string | undefined,
        multiple: boolean,
        onChange: (files: File[]) => void,
    ): void;
    setOverlayVisible(visible: boolean): void;
    prepareAccessibility?(dialogId: string | undefined): void;
    syncAccessibility?(snapshot: AccessibilitySnapshot): void;
    destroy(): void;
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

export interface CanvasFrameContext {
    /** Milliseconds elapsed since the previous frame (0 on the first frame, clamped to 100ms). */
    readonly deltaTime: number;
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
    currentTarget: HTMLCanvasElement;
    clientX: number;
    clientY: number;
    pointerId: number;
    pointerType?: string;
    pressure?: number;
    isPrimary?: boolean;
    button?: number;
    buttons?: number;
    preventDefault(): void;
}

export const IDENTITY_TRANSFORM: Transform = [1, 0, 0, 1, 0, 0];
