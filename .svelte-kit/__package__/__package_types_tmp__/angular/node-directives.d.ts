import { ElementRef, EventEmitter } from '@angular/core';
import type { CanvasNodePropValue, ComponentKind, CustomDrawClickEvent, FormValues, FormErrors, UploadRejection } from '../types';
export declare abstract class CanvasNodeDirective {
    readonly marker = "";
    x?: CanvasNodePropValue<'x'>;
    y?: CanvasNodePropValue<'y'>;
    rotation?: CanvasNodePropValue<'rotation'>;
    scaleX?: CanvasNodePropValue<'scaleX'>;
    scaleY?: CanvasNodePropValue<'scaleY'>;
    visible?: CanvasNodePropValue<'visible'>;
    ariaLabel?: CanvasNodePropValue<'ariaLabel'>;
    initialValues?: CanvasNodePropValue<'initialValues'>;
    controller?: CanvasNodePropValue<'controller'>;
    rules?: CanvasNodePropValue<'rules'>;
    errorY?: CanvasNodePropValue<'errorY'>;
    errorColor?: CanvasNodePropValue<'errorColor'>;
    errorFontSize?: CanvasNodePropValue<'errorFontSize'>;
    formAction?: CanvasNodePropValue<'formAction'>;
    formItemControl?: CanvasNodePropValue<'formItemControl'>;
    onSubmit?: CanvasNodePropValue<'onSubmit'>;
    onInvalid?: CanvasNodePropValue<'onInvalid'>;
    onValuesChange?: CanvasNodePropValue<'onValuesChange'>;
    onReset?: CanvasNodePropValue<'onReset'>;
    key?: string | number;
    size?: CanvasNodePropValue<'size'>;
    width?: CanvasNodePropValue<'width'>;
    height?: CanvasNodePropValue<'height'>;
    contentHeight?: CanvasNodePropValue<'contentHeight'>;
    color?: CanvasNodePropValue<'color'>;
    radius?: CanvasNodePropValue<'radius'>;
    stroke?: CanvasNodePropValue<'stroke'>;
    strokeWidth?: CanvasNodePropValue<'strokeWidth'>;
    text?: CanvasNodePropValue<'text'>;
    fontSize?: CanvasNodePropValue<'fontSize'>;
    fontFamily?: CanvasNodePropValue<'fontFamily'>;
    baseline?: CanvasNodePropValue<'baseline'>;
    textAlign?: CanvasNodePropValue<'textAlign'>;
    maxLines?: CanvasNodePropValue<'maxLines'>;
    value?: CanvasNodePropValue<'value'>;
    defaultValue?: CanvasNodePropValue<'defaultValue'>;
    placeholder?: CanvasNodePropValue<'placeholder'>;
    searchable?: CanvasNodePropValue<'searchable'>;
    clearable?: CanvasNodePropValue<'clearable'>;
    maxVisibleOptions?: CanvasNodePropValue<'maxVisibleOptions'>;
    bgColor?: CanvasNodePropValue<'bgColor'>;
    borderColor?: CanvasNodePropValue<'borderColor'>;
    focusBorderColor?: CanvasNodePropValue<'focusBorderColor'>;
    borderRadius?: CanvasNodePropValue<'borderRadius'>;
    padding?: CanvasNodePropValue<'padding'>;
    disabled?: CanvasNodePropValue<'disabled'>;
    readOnly?: CanvasNodePropValue<'readOnly'>;
    maxLength?: CanvasNodePropValue<'maxLength'>;
    type?: CanvasNodePropValue<'type'>;
    rows?: CanvasNodePropValue<'rows'>;
    options?: CanvasNodePropValue<'options'>;
    min?: CanvasNodePropValue<'min'>;
    max?: CanvasNodePropValue<'max'>;
    minDate?: CanvasNodePropValue<'minDate'>;
    maxDate?: CanvasNodePropValue<'maxDate'>;
    step?: CanvasNodePropValue<'step'>;
    defaultChecked?: CanvasNodePropValue<'defaultChecked'>;
    checked?: CanvasNodePropValue<'checked'>;
    onColor?: CanvasNodePropValue<'onColor'>;
    offColor?: CanvasNodePropValue<'offColor'>;
    thumbColor?: CanvasNodePropValue<'thumbColor'>;
    trackColor?: CanvasNodePropValue<'trackColor'>;
    activeColor?: CanvasNodePropValue<'activeColor'>;
    backgroundColor?: CanvasNodePropValue<'backgroundColor'>;
    textColor?: CanvasNodePropValue<'textColor'>;
    fontColor?: CanvasNodePropValue<'fontColor'>;
    columns?: CanvasNodePropValue<'columns'>;
    cellWidth?: CanvasNodePropValue<'cellWidth'>;
    cellHeight?: CanvasNodePropValue<'cellHeight'>;
    virtual?: CanvasNodePropValue<'virtual'>;
    gap?: CanvasNodePropValue<'gap'>;
    columnSpan?: CanvasNodePropValue<'columnSpan'>;
    rowSpan?: CanvasNodePropValue<'rowSpan'>;
    src?: CanvasNodePropValue<'src'>;
    objectFit?: CanvasNodePropValue<'objectFit'>;
    onError?: CanvasNodePropValue<'onError'>;
    open?: CanvasNodePropValue<'open'>;
    defaultOpen?: CanvasNodePropValue<'defaultOpen'>;
    placement?: CanvasNodePropValue<'placement'>;
    trigger?: CanvasNodePropValue<'trigger'>;
    onOpenChange?: CanvasNodePropValue<'onOpenChange'>;
    title?: CanvasNodePropValue<'title'>;
    confirmText?: CanvasNodePropValue<'confirmText'>;
    cancelText?: CanvasNodePropValue<'cancelText'>;
    closeOnBackdrop?: CanvasNodePropValue<'closeOnBackdrop'>;
    onConfirm?: CanvasNodePropValue<'onConfirm'>;
    onCancel?: CanvasNodePropValue<'onCancel'>;
    showText?: CanvasNodePropValue<'showText'>;
    activeKey?: CanvasNodePropValue<'activeKey'>;
    defaultActiveKey?: CanvasNodePropValue<'defaultActiveKey'>;
    headerHeight?: CanvasNodePropValue<'headerHeight'>;
    indicatorColor?: CanvasNodePropValue<'indicatorColor'>;
    id?: CanvasNodePropValue<'id'>;
    activeKeys?: CanvasNodePropValue<'activeKeys'>;
    defaultActiveKeys?: CanvasNodePropValue<'defaultActiveKeys'>;
    accordion?: CanvasNodePropValue<'accordion'>;
    direction?: CanvasNodePropValue<'direction'>;
    optionHeight?: CanvasNodePropValue<'optionHeight'>;
    disabledColor?: CanvasNodePropValue<'disabledColor'>;
    onScroll?: CanvasNodePropValue<'onScroll'>;
    accept?: CanvasNodePropValue<'accept'>;
    multiple?: CanvasNodePropValue<'multiple'>;
    maxSize?: CanvasNodePropValue<'maxSize'>;
    onReject?: CanvasNodePropValue<'onReject'>;
    icon?: CanvasNodePropValue<'icon'>;
    iconSize?: CanvasNodePropValue<'iconSize'>;
    activeIndex?: CanvasNodePropValue<'activeIndex'>;
    defaultActiveIndex?: CanvasNodePropValue<'defaultActiveIndex'>;
    autoplay?: CanvasNodePropValue<'autoplay'>;
    interval?: CanvasNodePropValue<'interval'>;
    transitionDuration?: CanvasNodePropValue<'transitionDuration'>;
    loop?: CanvasNodePropValue<'loop'>;
    showArrows?: CanvasNodePropValue<'showArrows'>;
    showDots?: CanvasNodePropValue<'showDots'>;
    arrowColor?: CanvasNodePropValue<'arrowColor'>;
    dotColor?: CanvasNodePropValue<'dotColor'>;
    activeDotColor?: CanvasNodePropValue<'activeDotColor'>;
    draw?: CanvasNodePropValue<'draw'>;
    hitTest?: CanvasNodePropValue<'hitTest'>;
    source?: CanvasNodePropValue<'source'>;
    fit?: CanvasNodePropValue<'fit'>;
    name?: CanvasNodePropValue<'name'>;
    variant?: CanvasNodePropValue<'variant'>;
    onPointerEvent?: CanvasNodePropValue<'onPointerEvent'>;
    muted?: CanvasNodePropValue<'muted'>;
    paused?: CanvasNodePropValue<'paused'>;
    currentTime?: CanvasNodePropValue<'currentTime'>;
    controls?: CanvasNodePropValue<'controls'>;
    controlsOnHover?: CanvasNodePropValue<'controlsOnHover'>;
    controlsBarColor?: CanvasNodePropValue<'controlsBarColor'>;
    controlsColor?: CanvasNodePropValue<'controlsColor'>;
    controlsTrackColor?: CanvasNodePropValue<'controlsTrackColor'>;
    onTimeUpdate?: CanvasNodePropValue<'onTimeUpdate'>;
    onPausedChange?: CanvasNodePropValue<'onPausedChange'>;
    onSeek?: CanvasNodePropValue<'onSeek'>;
    onChange?: CanvasNodePropValue<'onChange'>;
    onClick?: CanvasNodePropValue<'onClick'>;
    onFocus?: () => void;
    onBlur?: () => void;
    description?: CanvasNodePropValue<'description'>;
    closable?: CanvasNodePropValue<'closable'>;
    closeLabel?: CanvasNodePropValue<'closeLabel'>;
    onClose?: CanvasNodePropValue<'onClose'>;
    readonly change: EventEmitter<string | number | boolean | string[] | File[]>;
    readonly reject: EventEmitter<UploadRejection[]>;
    readonly valueChange: EventEmitter<string | number>;
    readonly checkedChange: EventEmitter<boolean>;
    readonly activeKeyChange: EventEmitter<string>;
    readonly activeIndexChange: EventEmitter<number>;
    readonly activeKeysChange: EventEmitter<string[]>;
    readonly confirm: EventEmitter<void>;
    readonly cancel: EventEmitter<void>;
    readonly imageError: EventEmitter<Error>;
    readonly videoError: EventEmitter<Error>;
    readonly timeUpdate: EventEmitter<{
        currentTime: number;
        duration: number;
    }>;
    readonly pausedChange: EventEmitter<boolean>;
    readonly seek: EventEmitter<number>;
    readonly click: EventEmitter<void | CustomDrawClickEvent>;
    readonly focus: EventEmitter<void>;
    readonly blur: EventEmitter<void>;
    readonly formSubmit: EventEmitter<FormValues | {
        values: FormValues;
        errors: FormErrors;
    }>;
    readonly formInvalid: EventEmitter<{
        errors: FormErrors;
        values: FormValues;
    }>;
    readonly valuesChange: EventEmitter<FormValues>;
    readonly formReset: EventEmitter<void>;
    readonly openChange: EventEmitter<boolean>;
    readonly close: EventEmitter<void>;
    protected constructor(elementRef: ElementRef<HTMLElement>);
    abstract readonly kind: ComponentKind;
    getProps(): Record<string, unknown>;
    readonly dispatchChange: (value: string | number | boolean | string[] | File[]) => void;
    readonly dispatchClick: (event?: CustomDrawClickEvent) => void;
    readonly dispatchFocus: () => void;
    readonly dispatchBlur: () => void;
    readonly dispatchReject: (rejections: UploadRejection[]) => void;
    readonly dispatchConfirm: () => void;
    readonly dispatchCancel: () => void;
    readonly dispatchMediaError: (error: Error) => void;
    readonly dispatchTimeUpdate: (currentTime: number, duration: number) => void;
    readonly dispatchPausedChange: (paused: boolean) => void;
    readonly dispatchSeek: (currentTime: number) => void;
    readonly dispatchFormSubmit: (values: FormValues, errors?: FormErrors) => void;
    readonly dispatchFormInvalid: (errors: FormErrors, values: FormValues) => void;
    readonly dispatchValuesChange: (values: FormValues) => void;
    readonly dispatchFormReset: () => void;
    readonly dispatchOpenChange: (open: boolean) => void;
    readonly dispatchClose: () => void;
}
export declare class Alert extends CanvasNodeDirective {
    readonly kind = "alert";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Form extends CanvasNodeDirective {
    readonly kind = "form";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class FormItem extends CanvasNodeDirective {
    readonly kind = "formItem";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Group extends CanvasNodeDirective {
    readonly kind = "group";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Grid extends CanvasNodeDirective {
    readonly kind = "grid";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class ScrollView extends CanvasNodeDirective {
    readonly kind = "scrollView";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Tooltip extends CanvasNodeDirective {
    readonly kind = "tooltip";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Popover extends CanvasNodeDirective {
    readonly kind = "popover";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class PopoverContent extends CanvasNodeDirective {
    readonly kind = "popoverContent";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class GridItem extends CanvasNodeDirective {
    readonly kind = "gridItem";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Image extends CanvasNodeDirective {
    readonly kind = "image";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Video extends CanvasNodeDirective {
    readonly kind = "video";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Dialog extends CanvasNodeDirective {
    readonly kind = "dialog";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Progress extends CanvasNodeDirective {
    readonly kind = "progress";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Tabs extends CanvasNodeDirective {
    readonly kind = "tabs";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class TabItem extends CanvasNodeDirective {
    readonly kind = "tabItem";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Collapse extends CanvasNodeDirective {
    readonly kind = "collapse";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class CollapseItem extends CanvasNodeDirective {
    readonly kind = "collapseItem";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class CustomDraw extends CanvasNodeDirective {
    readonly kind = "customDraw";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class CanvasView extends CanvasNodeDirective {
    readonly kind = "canvasView";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Icon extends CanvasNodeDirective {
    readonly kind = "icon";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Rect extends CanvasNodeDirective {
    readonly kind = "rect";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Circle extends CanvasNodeDirective {
    readonly kind = "circle";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Text extends CanvasNodeDirective {
    readonly kind = "text";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Input extends CanvasNodeDirective {
    readonly kind = "input";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class DatePicker extends CanvasNodeDirective {
    readonly kind = "datePicker";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Radio extends CanvasNodeDirective {
    readonly kind = "radio";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Checkbox extends CanvasNodeDirective {
    readonly kind = "checkbox";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Upload extends CanvasNodeDirective {
    readonly kind = "upload";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Carousel extends CanvasNodeDirective {
    readonly kind = "carousel";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class CarouselItem extends CanvasNodeDirective {
    readonly kind = "carouselItem";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Textarea extends CanvasNodeDirective {
    readonly kind = "textarea";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Dropdown extends CanvasNodeDirective {
    readonly kind = "dropdown";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Slider extends CanvasNodeDirective {
    readonly kind = "slider";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Switch extends CanvasNodeDirective {
    readonly kind = "switch";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare class Button extends CanvasNodeDirective {
    readonly kind = "button";
    constructor(elementRef: ElementRef<HTMLElement>);
}
export declare function readCanvasNode(element: HTMLElement): CanvasNodeDirective | undefined;
