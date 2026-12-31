import {
    Directive,
    ElementRef,
    EventEmitter,
    HostBinding,
    Input as AngularInput,
    Output,
} from '@angular/core';
import type {
    CanvasNodePropKey,
    CanvasNodePropValue,
    ComponentKind,
    CustomDrawClickEvent,
    FormErrors,
    MenuItemData,
    UploadRejection,
} from '../types';
import type { FormValues } from '../components/Form/controller';

const NODE_REF = Symbol('canvas-ui-angular-node');
const subtreeRevisions = new WeakMap<Node, number>();
let nextSubtreeRevision = 0;

type NodeElement = HTMLElement & { [NODE_REF]?: CanvasNodeDirective };

export function getCanvasNodeSubtreeRevision(node: Node): number {
    return subtreeRevisions.get(node) ?? 0;
}

function markCanvasNodeChanged(node: Node): void {
    const revision = ++nextSubtreeRevision;
    let current: Node | null = node;
    while (current) {
        subtreeRevisions.set(current, revision);
        current = current.parentNode;
    }
}

const PROP_KEYS = [
    'x',
    'parts',
    'action',
    'combat',
    'animation',
    'hand',
    'weapons',
    'facing',
    'speed',
    'y',
    'rotation',
    'scaleX',
    'scaleY',
    'visible',
    'flexGrow',
    'flexShrink',
    'ariaLabel',
    'initialValues',
    'controller',
    'rules',
    'errorY',
    'errorColor',
    'errorFontSize',
    'formAction',
    'formItemControl',
    'onSubmit',
    'onInvalid',
    'onValuesChange',
    'onReset',
    'size',
    'width',
    'height',
    'contentHeight',
    'scrollTop',
    'scrollDuration',
    'showScrollbar',
    'scrollbarWidth',
    'scrollbarThumbMinHeight',
    'scrollbarTrackColor',
    'scrollbarThumbColor',
    'scrollbarRadius',
    'scrollbarThumbInset',
    'color',
    'radius',
    'stroke',
    'strokeWidth',
    'text',
    'fontSize',
    'fontFamily',
    'fontWeight',
    'baseline',
    'textAlign',
    'maxLines',
    'value',
    'defaultValue',
    'placeholder',
    'searchable',
    'clearable',
    'maxVisibleOptions',
    'bgColor',
    'borderColor',
    'borderWidth',
    'focusBorderColor',
    'borderRadius',
    'frosted',
    'gradient',
    'padding',
    'disabled',
    'readOnly',
    'maxLength',
    'type',
    'rows',
    'options',
    'min',
    'max',
    'minDate',
    'maxDate',
    'step',
    'defaultChecked',
    'checked',
    'onColor',
    'offColor',
    'thumbColor',
    'onText',
    'offText',
    'onIcon',
    'offIcon',
    'trackColor',
    'activeColor',
    'backgroundColor',
    'textColor',
    'fontColor',
    'onChange',
    'onClick',
    'onFocus',
    'onBlur',
    'columns',
    'compact',
    'showRowBorder',
    'showVerticalBorder',
    'emptyText',
    'selectable',
    'selectedRowKeys',
    'defaultSelectedRowKeys',
    'onSelectionChange',
    'total',
    'current',
    'defaultCurrent',
    'pageSize',
    'defaultPageSize',
    'pageSizeOptions',
    'onPageSizeChange',
    'cellWidth',
    'cellHeight',
    'virtual',
    'gap',
    'align',
    'wrap',
    'columnSpan',
    'rowSpan',
    'src',
    'objectFit',
    'objectPosition',
    'onError',
    'open',
    'defaultOpen',
    'placement',
    'trigger',
    'onOpenChange',
    'title',
    'description',
    'closable',
    'closeLabel',
    'onClose',
    'confirmText',
    'cancelText',
    'closeOnBackdrop',
    'onConfirm',
    'onCancel',
    'showText',
    'activeKey',
    'defaultActiveKey',
    'headerHeight',
    'indicatorColor',
    'indicatorWidth',
    'id',
    'activeKeys',
    'defaultActiveKeys',
    'items',
    'selectedKey',
    'defaultSelectedKey',
    'expandedKeys',
    'defaultExpandedKeys',
    'itemHeight',
    'indent',
    'selectedColor',
    'selectedBackgroundColor',
    'onSelect',
    'onExpandedChange',
    'accordion',
    'direction',
    'optionHeight',
    'disabledColor',
    'onScroll',
    'accept',
    'multiple',
    'maxSize',
    'onReject',
    'icon',
    'iconSize',
    'activeIndex',
    'defaultActiveIndex',
    'autoplay',
    'interval',
    'transitionDuration',
    'loop',
    'showArrows',
    'showDots',
    'arrowColor',
    'dotColor',
    'activeDotColor',
    'draw',
    'hitTest',
    'name',
    'variant',
    'source',
    'fit',
    'onPointerEvent',
    'muted',
    'paused',
    'currentTime',
    'controls',
    'controlsOnHover',
    'controlsBarColor',
    'controlsColor',
    'controlsTrackColor',
    'onTimeUpdate',
    'onPausedChange',
    'onSeek',
] as const satisfies readonly CanvasNodePropKey[];

// type AssertNever<T extends never> = T;
// export type AngularCanvasPropsAreComplete = AssertNever<
//     Exclude<CanvasNodePropKey, (typeof PROP_KEYS)[number] | 'children'>
// >;

@Directive()
export abstract class CanvasNodeDirective {
    @HostBinding('attr.data-canvas-ui-node') readonly marker = '';
    protected readonly hostElement: HTMLElement;

    @AngularInput() x?: CanvasNodePropValue<'x'>;
    @AngularInput() parts?: CanvasNodePropValue<'parts'>;
    @AngularInput() action?: CanvasNodePropValue<'action'>;
    @AngularInput() combat?: CanvasNodePropValue<'combat'>;
    @AngularInput() animation?: CanvasNodePropValue<'animation'>;
    @AngularInput() hand?: CanvasNodePropValue<'hand'>;
    @AngularInput() weapons?: CanvasNodePropValue<'weapons'>;
    @AngularInput() facing?: CanvasNodePropValue<'facing'>;
    @AngularInput() speed?: CanvasNodePropValue<'speed'>;
    @AngularInput() y?: CanvasNodePropValue<'y'>;
    @AngularInput() rotation?: CanvasNodePropValue<'rotation'>;
    @AngularInput() scaleX?: CanvasNodePropValue<'scaleX'>;
    @AngularInput() scaleY?: CanvasNodePropValue<'scaleY'>;
    @AngularInput() visible?: CanvasNodePropValue<'visible'>;
    @AngularInput() flexGrow?: CanvasNodePropValue<'flexGrow'>;
    @AngularInput() flexShrink?: CanvasNodePropValue<'flexShrink'>;
    @AngularInput() ariaLabel?: CanvasNodePropValue<'ariaLabel'>;
    @AngularInput() initialValues?: CanvasNodePropValue<'initialValues'>;
    @AngularInput() controller?: CanvasNodePropValue<'controller'>;
    @AngularInput() rules?: CanvasNodePropValue<'rules'>;
    @AngularInput() errorY?: CanvasNodePropValue<'errorY'>;
    @AngularInput() errorColor?: CanvasNodePropValue<'errorColor'>;
    @AngularInput() errorFontSize?: CanvasNodePropValue<'errorFontSize'>;
    @AngularInput() formAction?: CanvasNodePropValue<'formAction'>;
    @AngularInput() formItemControl?: CanvasNodePropValue<'formItemControl'>;
    @AngularInput() onSubmit?: CanvasNodePropValue<'onSubmit'>;
    @AngularInput() onInvalid?: CanvasNodePropValue<'onInvalid'>;
    @AngularInput() onValuesChange?: CanvasNodePropValue<'onValuesChange'>;
    @AngularInput() onReset?: CanvasNodePropValue<'onReset'>;
    @AngularInput() key?: string | number;

    @AngularInput() size?: CanvasNodePropValue<'size'>;
    @AngularInput() width?: CanvasNodePropValue<'width'>;
    @AngularInput() height?: CanvasNodePropValue<'height'>;
    @AngularInput() contentHeight?: CanvasNodePropValue<'contentHeight'>;
    @AngularInput() scrollTop?: CanvasNodePropValue<'scrollTop'>;
    @AngularInput() scrollDuration?: CanvasNodePropValue<'scrollDuration'>;
    @AngularInput() showScrollbar?: CanvasNodePropValue<'showScrollbar'>;
    @AngularInput() scrollbarWidth?: CanvasNodePropValue<'scrollbarWidth'>;
    @AngularInput() scrollbarThumbMinHeight?: CanvasNodePropValue<'scrollbarThumbMinHeight'>;
    @AngularInput() scrollbarTrackColor?: CanvasNodePropValue<'scrollbarTrackColor'>;
    @AngularInput() scrollbarThumbColor?: CanvasNodePropValue<'scrollbarThumbColor'>;
    @AngularInput() scrollbarRadius?: CanvasNodePropValue<'scrollbarRadius'>;
    @AngularInput() scrollbarThumbInset?: CanvasNodePropValue<'scrollbarThumbInset'>;
    @AngularInput() color?: CanvasNodePropValue<'color'>;
    @AngularInput() radius?: CanvasNodePropValue<'radius'>;
    @AngularInput() stroke?: CanvasNodePropValue<'stroke'>;
    @AngularInput() strokeWidth?: CanvasNodePropValue<'strokeWidth'>;
    @AngularInput() text?: CanvasNodePropValue<'text'>;
    @AngularInput() fontSize?: CanvasNodePropValue<'fontSize'>;
    @AngularInput() fontFamily?: CanvasNodePropValue<'fontFamily'>;
    @AngularInput() fontWeight?: CanvasNodePropValue<'fontWeight'>;
    @AngularInput() baseline?: CanvasNodePropValue<'baseline'>;
    @AngularInput() textAlign?: CanvasNodePropValue<'textAlign'>;
    @AngularInput() maxLines?: CanvasNodePropValue<'maxLines'>;

    @AngularInput() value?: CanvasNodePropValue<'value'>;
    @AngularInput() defaultValue?: CanvasNodePropValue<'defaultValue'>;
    @AngularInput() placeholder?: CanvasNodePropValue<'placeholder'>;
    @AngularInput() searchable?: CanvasNodePropValue<'searchable'>;
    @AngularInput() clearable?: CanvasNodePropValue<'clearable'>;
    @AngularInput() maxVisibleOptions?: CanvasNodePropValue<'maxVisibleOptions'>;
    @AngularInput() bgColor?: CanvasNodePropValue<'bgColor'>;
    @AngularInput() borderColor?: CanvasNodePropValue<'borderColor'>;
    @AngularInput() borderWidth?: CanvasNodePropValue<'borderWidth'>;
    @AngularInput() focusBorderColor?: CanvasNodePropValue<'focusBorderColor'>;
    @AngularInput() borderRadius?: CanvasNodePropValue<'borderRadius'>;
    @AngularInput() frosted?: CanvasNodePropValue<'frosted'>;
    @AngularInput() gradient?: CanvasNodePropValue<'gradient'>;
    @AngularInput() padding?: CanvasNodePropValue<'padding'>;
    @AngularInput() disabled?: CanvasNodePropValue<'disabled'>;
    @AngularInput() readOnly?: CanvasNodePropValue<'readOnly'>;
    @AngularInput() maxLength?: CanvasNodePropValue<'maxLength'>;
    @AngularInput() type?: CanvasNodePropValue<'type'>;
    @AngularInput() rows?: CanvasNodePropValue<'rows'>;
    @AngularInput() options?: CanvasNodePropValue<'options'>;
    @AngularInput() items?: CanvasNodePropValue<'items'>;
    @AngularInput() min?: CanvasNodePropValue<'min'>;
    @AngularInput() max?: CanvasNodePropValue<'max'>;
    @AngularInput() minDate?: CanvasNodePropValue<'minDate'>;
    @AngularInput() maxDate?: CanvasNodePropValue<'maxDate'>;
    @AngularInput() step?: CanvasNodePropValue<'step'>;
    @AngularInput() defaultChecked?: CanvasNodePropValue<'defaultChecked'>;
    @AngularInput() checked?: CanvasNodePropValue<'checked'>;
    @AngularInput() onColor?: CanvasNodePropValue<'onColor'>;
    @AngularInput() offColor?: CanvasNodePropValue<'offColor'>;
    @AngularInput() thumbColor?: CanvasNodePropValue<'thumbColor'>;
    @AngularInput() onText?: CanvasNodePropValue<'onText'>;
    @AngularInput() offText?: CanvasNodePropValue<'offText'>;
    @AngularInput() onIcon?: CanvasNodePropValue<'onIcon'>;
    @AngularInput() offIcon?: CanvasNodePropValue<'offIcon'>;
    @AngularInput() trackColor?: CanvasNodePropValue<'trackColor'>;
    @AngularInput() activeColor?: CanvasNodePropValue<'activeColor'>;
    @AngularInput() backgroundColor?: CanvasNodePropValue<'backgroundColor'>;
    @AngularInput() textColor?: CanvasNodePropValue<'textColor'>;
    @AngularInput() fontColor?: CanvasNodePropValue<'fontColor'>;
    @AngularInput() columns?: CanvasNodePropValue<'columns'>;
    @AngularInput() compact?: CanvasNodePropValue<'compact'>;
    @AngularInput() showRowBorder?: CanvasNodePropValue<'showRowBorder'>;
    @AngularInput() showVerticalBorder?: CanvasNodePropValue<'showVerticalBorder'>;
    @AngularInput() emptyText?: CanvasNodePropValue<'emptyText'>;
    @AngularInput() selectable?: CanvasNodePropValue<'selectable'>;
    @AngularInput() selectedRowKeys?: CanvasNodePropValue<'selectedRowKeys'>;
    @AngularInput() defaultSelectedRowKeys?: CanvasNodePropValue<'defaultSelectedRowKeys'>;
    @AngularInput() onSelectionChange?: CanvasNodePropValue<'onSelectionChange'>;
    @AngularInput() total?: CanvasNodePropValue<'total'>;
    @AngularInput() current?: CanvasNodePropValue<'current'>;
    @AngularInput() defaultCurrent?: CanvasNodePropValue<'defaultCurrent'>;
    @AngularInput() pageSize?: CanvasNodePropValue<'pageSize'>;
    @AngularInput() defaultPageSize?: CanvasNodePropValue<'defaultPageSize'>;
    @AngularInput() pageSizeOptions?: CanvasNodePropValue<'pageSizeOptions'>;
    @AngularInput() onPageSizeChange?: CanvasNodePropValue<'onPageSizeChange'>;
    @AngularInput() cellWidth?: CanvasNodePropValue<'cellWidth'>;
    @AngularInput() cellHeight?: CanvasNodePropValue<'cellHeight'>;
    @AngularInput() virtual?: CanvasNodePropValue<'virtual'>;
    @AngularInput() gap?: CanvasNodePropValue<'gap'>;
    @AngularInput() align?: CanvasNodePropValue<'align'>;
    @AngularInput() wrap?: CanvasNodePropValue<'wrap'>;
    @AngularInput() columnSpan?: CanvasNodePropValue<'columnSpan'>;
    @AngularInput() rowSpan?: CanvasNodePropValue<'rowSpan'>;
    @AngularInput() src?: CanvasNodePropValue<'src'>;
    @AngularInput() objectFit?: CanvasNodePropValue<'objectFit'>;
    @AngularInput() objectPosition?: CanvasNodePropValue<'objectPosition'>;
    @AngularInput() onError?: CanvasNodePropValue<'onError'>;
    @AngularInput() open?: CanvasNodePropValue<'open'>;
    @AngularInput() defaultOpen?: CanvasNodePropValue<'defaultOpen'>;
    @AngularInput() placement?: CanvasNodePropValue<'placement'>;
    @AngularInput() trigger?: CanvasNodePropValue<'trigger'>;
    @AngularInput() onOpenChange?: CanvasNodePropValue<'onOpenChange'>;
    @AngularInput() title?: CanvasNodePropValue<'title'>;
    @AngularInput() confirmText?: CanvasNodePropValue<'confirmText'>;
    @AngularInput() cancelText?: CanvasNodePropValue<'cancelText'>;
    @AngularInput() closeOnBackdrop?: CanvasNodePropValue<'closeOnBackdrop'>;
    @AngularInput() onConfirm?: CanvasNodePropValue<'onConfirm'>;
    @AngularInput() onCancel?: CanvasNodePropValue<'onCancel'>;
    @AngularInput() showText?: CanvasNodePropValue<'showText'>;
    @AngularInput() activeKey?: CanvasNodePropValue<'activeKey'>;
    @AngularInput() defaultActiveKey?: CanvasNodePropValue<'defaultActiveKey'>;
    @AngularInput() headerHeight?: CanvasNodePropValue<'headerHeight'>;
    @AngularInput() indicatorColor?: CanvasNodePropValue<'indicatorColor'>;
    @AngularInput() indicatorWidth?: CanvasNodePropValue<'indicatorWidth'>;
    @AngularInput() id?: CanvasNodePropValue<'id'>;
    @AngularInput() activeKeys?: CanvasNodePropValue<'activeKeys'>;
    @AngularInput() defaultActiveKeys?: CanvasNodePropValue<'defaultActiveKeys'>;
    @AngularInput() selectedKey?: CanvasNodePropValue<'selectedKey'>;
    @AngularInput() defaultSelectedKey?: CanvasNodePropValue<'defaultSelectedKey'>;
    @AngularInput() expandedKeys?: CanvasNodePropValue<'expandedKeys'>;
    @AngularInput() defaultExpandedKeys?: CanvasNodePropValue<'defaultExpandedKeys'>;
    @AngularInput() itemHeight?: CanvasNodePropValue<'itemHeight'>;
    @AngularInput() indent?: CanvasNodePropValue<'indent'>;
    @AngularInput() selectedColor?: CanvasNodePropValue<'selectedColor'>;
    @AngularInput() selectedBackgroundColor?: CanvasNodePropValue<'selectedBackgroundColor'>;
    @AngularInput() onSelect?: CanvasNodePropValue<'onSelect'>;
    @AngularInput() onExpandedChange?: CanvasNodePropValue<'onExpandedChange'>;
    @AngularInput() accordion?: CanvasNodePropValue<'accordion'>;
    @AngularInput() direction?: CanvasNodePropValue<'direction'>;
    @AngularInput() optionHeight?: CanvasNodePropValue<'optionHeight'>;
    @AngularInput() disabledColor?: CanvasNodePropValue<'disabledColor'>;
    @AngularInput() onScroll?: CanvasNodePropValue<'onScroll'>;
    @AngularInput() accept?: CanvasNodePropValue<'accept'>;
    @AngularInput() multiple?: CanvasNodePropValue<'multiple'>;
    @AngularInput() maxSize?: CanvasNodePropValue<'maxSize'>;
    @AngularInput() onReject?: CanvasNodePropValue<'onReject'>;
    @AngularInput() icon?: CanvasNodePropValue<'icon'>;
    @AngularInput() iconSize?: CanvasNodePropValue<'iconSize'>;
    @AngularInput() activeIndex?: CanvasNodePropValue<'activeIndex'>;
    @AngularInput() defaultActiveIndex?: CanvasNodePropValue<'defaultActiveIndex'>;
    @AngularInput() autoplay?: CanvasNodePropValue<'autoplay'>;
    @AngularInput() interval?: CanvasNodePropValue<'interval'>;
    @AngularInput() transitionDuration?: CanvasNodePropValue<'transitionDuration'>;
    @AngularInput() loop?: CanvasNodePropValue<'loop'>;
    @AngularInput() showArrows?: CanvasNodePropValue<'showArrows'>;
    @AngularInput() showDots?: CanvasNodePropValue<'showDots'>;
    @AngularInput() arrowColor?: CanvasNodePropValue<'arrowColor'>;
    @AngularInput() dotColor?: CanvasNodePropValue<'dotColor'>;
    @AngularInput() activeDotColor?: CanvasNodePropValue<'activeDotColor'>;
    @AngularInput() draw?: CanvasNodePropValue<'draw'>;
    @AngularInput() hitTest?: CanvasNodePropValue<'hitTest'>;
    @AngularInput() source?: CanvasNodePropValue<'source'>;
    @AngularInput() fit?: CanvasNodePropValue<'fit'>;
    @AngularInput() name?: CanvasNodePropValue<'name'>;
    @AngularInput() variant?: CanvasNodePropValue<'variant'>;
    @AngularInput() onPointerEvent?: CanvasNodePropValue<'onPointerEvent'>;
    @AngularInput() muted?: CanvasNodePropValue<'muted'>;
    @AngularInput() paused?: CanvasNodePropValue<'paused'>;
    @AngularInput() currentTime?: CanvasNodePropValue<'currentTime'>;
    @AngularInput() controls?: CanvasNodePropValue<'controls'>;
    @AngularInput() controlsOnHover?: CanvasNodePropValue<'controlsOnHover'>;
    @AngularInput() controlsBarColor?: CanvasNodePropValue<'controlsBarColor'>;
    @AngularInput() controlsColor?: CanvasNodePropValue<'controlsColor'>;
    @AngularInput() controlsTrackColor?: CanvasNodePropValue<'controlsTrackColor'>;
    @AngularInput() onTimeUpdate?: CanvasNodePropValue<'onTimeUpdate'>;
    @AngularInput() onPausedChange?: CanvasNodePropValue<'onPausedChange'>;
    @AngularInput() onSeek?: CanvasNodePropValue<'onSeek'>;

    @AngularInput() onChange?: CanvasNodePropValue<'onChange'>;
    @AngularInput() onClick?: CanvasNodePropValue<'onClick'>;
    @AngularInput() onFocus?: () => void;
    @AngularInput() onBlur?: () => void;
    @AngularInput() description?: CanvasNodePropValue<'description'>;
    @AngularInput() closable?: CanvasNodePropValue<'closable'>;
    @AngularInput() closeLabel?: CanvasNodePropValue<'closeLabel'>;
    @AngularInput() onClose?: CanvasNodePropValue<'onClose'>;

    @Output() readonly change = new EventEmitter<
        string | number | boolean | string[] | File[] | null
    >();
    @Output() readonly reject = new EventEmitter<UploadRejection[]>();
    @Output() readonly valueChange = new EventEmitter<string | number | null>();
    @Output() readonly checkedChange = new EventEmitter<boolean>();
    @Output() readonly activeKeyChange = new EventEmitter<string>();
    @Output() readonly activeIndexChange = new EventEmitter<number>();
    @Output() readonly activeKeysChange = new EventEmitter<string[]>();
    @Output() readonly expandedKeysChange = new EventEmitter<string[]>();
    @Output() readonly select = new EventEmitter<{ key: string; item: MenuItemData }>();
    @Output() readonly selectionChange = new EventEmitter<string[]>();
    @Output() readonly currentChange = new EventEmitter<number>();
    @Output() readonly pageSizeChange = new EventEmitter<number>();
    @Output() readonly pageChange = new EventEmitter<{ page: number; pageSize: number }>();
    @Output() readonly confirm = new EventEmitter<void>();
    @Output() readonly cancel = new EventEmitter<void>();
    @Output() readonly imageError = new EventEmitter<Error>();
    @Output() readonly videoError = new EventEmitter<Error>();
    @Output() readonly timeUpdate = new EventEmitter<{ currentTime: number; duration: number }>();
    @Output() readonly pausedChange = new EventEmitter<boolean>();
    @Output() readonly seek = new EventEmitter<number>();
    @Output() readonly click = new EventEmitter<void | CustomDrawClickEvent>();
    @Output() readonly focus = new EventEmitter<void>();
    @Output() readonly blur = new EventEmitter<void>();
    @Output() readonly formSubmit = new EventEmitter<
        FormValues | { values: FormValues; errors: FormErrors }
    >();
    @Output() readonly formInvalid = new EventEmitter<{ errors: FormErrors; values: FormValues }>();
    @Output() readonly valuesChange = new EventEmitter<FormValues>();
    @Output() readonly formReset = new EventEmitter<void>();
    @Output() readonly openChange = new EventEmitter<boolean>();
    @Output() readonly close = new EventEmitter<void>();

    protected constructor(elementRef: ElementRef<HTMLElement>) {
        this.hostElement = elementRef.nativeElement;
        (this.hostElement as NodeElement)[NODE_REF] = this;
    }

    ngOnInit(): void {
        markCanvasNodeChanged(this.hostElement);
    }

    ngOnChanges(): void {
        markCanvasNodeChanged(this.hostElement);
    }

    ngOnDestroy(): void {
        markCanvasNodeChanged(this.hostElement);
    }

    protected checkButtonText(): void {
        if (this.text !== undefined) return;
        const text = this.hostElement.textContent ?? '';
        if (this.buttonText === text) return;
        this.buttonText = text;
        markCanvasNodeChanged(this.hostElement);
    }

    abstract readonly kind: ComponentKind;
    private buttonText?: string;

    getProps(): Record<string, unknown> {
        const props: Record<string, unknown> = {};
        const values = this as unknown as Record<string, unknown>;
        for (const key of PROP_KEYS) {
            if (values[key] !== undefined) props[key] = values[key];
        }
        if (this.key !== undefined) props.key = String(this.key);
        props.onChange = this.kind === 'pagination' ? this.dispatchPageChange : this.dispatchChange;
        if (this.kind === 'table') props.onSelectionChange = this.dispatchSelectionChange;
        if (this.kind === 'menu') {
            props.onSelect = this.dispatchMenuSelect;
            props.onExpandedChange = this.dispatchMenuExpandedChange;
        }
        if (this.kind === 'pagination') props.onPageSizeChange = this.dispatchPageSizeChange;
        if (
            (this.kind !== 'text' && this.kind !== 'image' && this.kind !== 'icon') ||
            typeof this.onClick === 'function' ||
            this.click.observed
        ) {
            props.onClick = this.dispatchClick;
        }
        props.onFocus = this.dispatchFocus;
        props.onBlur = this.dispatchBlur;
        if (this.kind === 'upload') props.onReject = this.dispatchReject;
        props.onConfirm = this.dispatchConfirm;
        props.onCancel = this.dispatchCancel;
        props.onError = this.dispatchMediaError;
        props.onTimeUpdate = this.dispatchTimeUpdate;
        props.onPausedChange = this.dispatchPausedChange;
        props.onSeek = this.dispatchSeek;
        if (this.kind === 'form') {
            props.onSubmit = this.dispatchFormSubmit;
            props.onInvalid = this.dispatchFormInvalid;
            props.onValuesChange = this.dispatchValuesChange;
            props.onReset = this.dispatchFormReset;
        }
        if (this.kind === 'tooltip' || this.kind === 'popover')
            props.onOpenChange = this.dispatchOpenChange;
        if (this.kind === 'alert') props.onClose = this.dispatchClose;
        return props;
    }

    readonly dispatchChange = (
        value: string | number | boolean | string[] | File[] | null,
    ): void => {
        const callback = this.onChange;
        if (typeof callback === 'function') {
            (callback as (value: string | number | boolean | string[] | File[] | null) => void)(
                value,
            );
        }
        this.change.emit(value);
        if (this.kind === 'switch' || this.kind === 'glassSwitch')
            this.checkedChange.emit(Boolean(value));
        else if (this.kind === 'tabs' && typeof value === 'string')
            this.activeKeyChange.emit(value);
        else if (this.kind === 'carousel' && typeof value === 'number')
            this.activeIndexChange.emit(value);
        else if (this.kind === 'collapse' && Array.isArray(value))
            this.activeKeysChange.emit(value as string[]);
        else if (
            this.kind === 'input' ||
            this.kind === 'glassInput' ||
            this.kind === 'inputNumber' ||
            this.kind === 'textarea' ||
            this.kind === 'datePicker' ||
            this.kind === 'dropdown' ||
            this.kind === 'glassTabs' ||
            this.kind === 'glassSlider' ||
            this.kind === 'slider'
        ) {
            if (value === null || typeof value === 'string' || typeof value === 'number')
                this.valueChange.emit(value);
        }
    };

    readonly dispatchSelectionChange = (keys: string[]): void => {
        this.onSelectionChange?.(keys);
        this.selectionChange.emit(keys);
    };

    readonly dispatchMenuSelect = (key: string, item: MenuItemData): void => {
        const callback = this.onSelect as ((key: string, item: MenuItemData) => void) | undefined;
        callback?.(key, item);
        this.select.emit({ key, item });
    };

    readonly dispatchMenuExpandedChange = (keys: string[]): void => {
        const callback = this.onExpandedChange as ((keys: string[]) => void) | undefined;
        callback?.(keys);
        this.expandedKeysChange.emit(keys);
    };

    readonly dispatchPageChange = (page: number, pageSize: number): void => {
        if (typeof this.onChange === 'function')
            (this.onChange as (page: number, pageSize: number) => void)(page, pageSize);
        this.change.emit(page);
        this.currentChange.emit(page);
        this.pageChange.emit({ page, pageSize });
    };

    readonly dispatchPageSizeChange = (pageSize: number): void => {
        this.onPageSizeChange?.(pageSize);
        this.pageSizeChange.emit(pageSize);
    };

    readonly dispatchClick = (event?: CustomDrawClickEvent): void => {
        if (typeof this.onClick === 'function') {
            if (this.kind === 'customDraw') {
                if (!event) throw new Error('CustomDraw click event data is required.');
                (this.onClick as (clickEvent: CustomDrawClickEvent) => void)(event);
            } else {
                (this.onClick as () => void)();
            }
        }
        this.click.emit(event);
    };

    readonly dispatchFocus = (): void => {
        this.onFocus?.();
        this.focus.emit();
    };

    readonly dispatchBlur = (): void => {
        this.onBlur?.();
        this.blur.emit();
    };

    readonly dispatchReject = (rejections: UploadRejection[]): void => {
        this.onReject?.(rejections);
        this.reject.emit(rejections);
    };

    readonly dispatchConfirm = (): void => {
        this.onConfirm?.();
        this.confirm.emit();
    };

    readonly dispatchCancel = (): void => {
        this.onCancel?.();
        this.cancel.emit();
    };

    readonly dispatchMediaError = (error: Error): void => {
        this.onError?.(error);
        // `onError` is shared by image and video nodes; route it to the matching output.
        if (this.kind === 'video') this.videoError.emit(error);
        else this.imageError.emit(error);
    };

    readonly dispatchTimeUpdate = (currentTime: number, duration: number): void => {
        this.onTimeUpdate?.(currentTime, duration);
        this.timeUpdate.emit({ currentTime, duration });
    };

    readonly dispatchPausedChange = (paused: boolean): void => {
        this.onPausedChange?.(paused);
        this.pausedChange.emit(paused);
    };

    readonly dispatchSeek = (currentTime: number): void => {
        this.onSeek?.(currentTime);
        this.seek.emit(currentTime);
    };

    readonly dispatchFormSubmit = (values: FormValues, errors?: FormErrors): void => {
        if (errors) {
            this.onSubmit?.(values, errors);
            this.formSubmit.emit({ values, errors });
        } else {
            this.onSubmit?.(values);
            this.formSubmit.emit(values);
        }
    };

    readonly dispatchFormInvalid = (errors: FormErrors, values: FormValues): void => {
        this.onInvalid?.(errors, values);
        this.formInvalid.emit({ errors, values });
    };

    readonly dispatchValuesChange = (values: FormValues): void => {
        this.onValuesChange?.(values);
        this.valuesChange.emit(values);
    };

    readonly dispatchFormReset = (): void => {
        this.onReset?.();
        this.formReset.emit();
    };

    readonly dispatchOpenChange = (open: boolean): void => {
        this.onOpenChange?.(open);
        this.openChange.emit(open);
    };

    readonly dispatchClose = (): void => {
        this.onClose?.();
        this.close.emit();
    };
}

@Directive({ selector: 'canvas-alert', standalone: true })
export class Alert extends CanvasNodeDirective {
    readonly kind = 'alert';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-form', standalone: true })
export class Form extends CanvasNodeDirective {
    readonly kind = 'form';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-form-item', standalone: true })
export class FormItem extends CanvasNodeDirective {
    readonly kind = 'formItem';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-group', standalone: true })
export class Group extends CanvasNodeDirective {
    readonly kind = 'group';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-card', standalone: true })
export class GlassCard extends CanvasNodeDirective {
    readonly kind = 'glassCard';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-grid', standalone: true })
export class Grid extends CanvasNodeDirective {
    readonly kind = 'grid';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-table', standalone: true })
export class Table extends CanvasNodeDirective {
    readonly kind = 'table';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-pagination', standalone: true })
export class Pagination extends CanvasNodeDirective {
    readonly kind = 'pagination';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-counter', standalone: true })
export class Counter extends CanvasNodeDirective {
    readonly kind = 'counter';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-scroll-view', standalone: true })
export class ScrollView extends CanvasNodeDirective {
    readonly kind = 'scrollView';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-stack', standalone: true })
export class Stack extends CanvasNodeDirective {
    readonly kind = 'stack';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-flex', standalone: true })
export class Flex extends CanvasNodeDirective {
    readonly kind = 'flex';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-tooltip', standalone: true })
export class Tooltip extends CanvasNodeDirective {
    readonly kind = 'tooltip';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-popover', standalone: true })
export class Popover extends CanvasNodeDirective {
    readonly kind = 'popover';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-popover-content', standalone: true })
export class PopoverContent extends CanvasNodeDirective {
    readonly kind = 'popoverContent';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-grid-item', standalone: true })
export class GridItem extends CanvasNodeDirective {
    readonly kind = 'gridItem';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-image', standalone: true })
export class Image extends CanvasNodeDirective {
    readonly kind = 'image';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-character', standalone: true })
export class Character extends CanvasNodeDirective {
    readonly kind = 'character';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-weapon', standalone: true })
export class Weapon extends CanvasNodeDirective {
    readonly kind = 'weapon';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-video', standalone: true })
export class Video extends CanvasNodeDirective {
    readonly kind = 'video';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-dialog', standalone: true })
export class Dialog extends CanvasNodeDirective {
    readonly kind = 'dialog';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-progress', standalone: true })
export class Progress extends CanvasNodeDirective {
    readonly kind = 'progress';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-tabs', standalone: true })
export class Tabs extends CanvasNodeDirective {
    readonly kind = 'tabs';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-tab-item', standalone: true })
export class TabItem extends CanvasNodeDirective {
    readonly kind = 'tabItem';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-collapse', standalone: true })
export class Collapse extends CanvasNodeDirective {
    readonly kind = 'collapse';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-collapse-item', standalone: true })
export class CollapseItem extends CanvasNodeDirective {
    readonly kind = 'collapseItem';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-menu', standalone: true })
export class Menu extends CanvasNodeDirective {
    readonly kind = 'menu';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-custom-draw', standalone: true })
export class CustomDraw extends CanvasNodeDirective {
    readonly kind = 'customDraw';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-view', standalone: true })
export class CanvasView extends CanvasNodeDirective {
    readonly kind = 'canvasView';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-icon', standalone: true })
export class Icon extends CanvasNodeDirective {
    readonly kind = 'icon';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-rect', standalone: true })
export class Rect extends CanvasNodeDirective {
    readonly kind = 'rect';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-circle', standalone: true })
export class Circle extends CanvasNodeDirective {
    readonly kind = 'circle';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-text', standalone: true })
export class Text extends CanvasNodeDirective {
    readonly kind = 'text';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-input', standalone: true })
export class Input extends CanvasNodeDirective {
    readonly kind = 'input';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-input-number', standalone: true })
export class InputNumber extends CanvasNodeDirective {
    readonly kind = 'inputNumber';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-input', standalone: true })
export class GlassInput extends CanvasNodeDirective {
    readonly kind = 'glassInput';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-date-picker', standalone: true })
export class DatePicker extends CanvasNodeDirective {
    readonly kind = 'datePicker';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive()
abstract class ScaledControlDirective extends CanvasNodeDirective {
    declare size?: never;
    declare width?: never;
    declare height?: never;
}

@Directive({ selector: 'canvas-radio', standalone: true })
export class Radio extends ScaledControlDirective {
    readonly kind = 'radio';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-tabs', standalone: true })
export class GlassTabs extends CanvasNodeDirective {
    readonly kind = 'glassTabs';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-radio', standalone: true })
export class GlassRadio extends ScaledControlDirective {
    readonly kind = 'glassRadio';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-checkbox', standalone: true })
export class Checkbox extends ScaledControlDirective {
    readonly kind = 'checkbox';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-checkbox', standalone: true })
export class GlassCheckbox extends ScaledControlDirective {
    readonly kind = 'glassCheckbox';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-upload', standalone: true })
export class Upload extends CanvasNodeDirective {
    readonly kind = 'upload';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-carousel', standalone: true })
export class Carousel extends CanvasNodeDirective {
    readonly kind = 'carousel';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-carousel-item', standalone: true })
export class CarouselItem extends CanvasNodeDirective {
    readonly kind = 'carouselItem';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-textarea', standalone: true })
export class Textarea extends CanvasNodeDirective {
    readonly kind = 'textarea';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-dropdown', standalone: true })
export class Dropdown extends CanvasNodeDirective {
    readonly kind = 'dropdown';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-slider', standalone: true })
export class Slider extends CanvasNodeDirective {
    readonly kind = 'slider';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-slider', standalone: true })
export class GlassSlider extends CanvasNodeDirective {
    readonly kind = 'glassSlider';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-switch', standalone: true })
export class Switch extends ScaledControlDirective {
    readonly kind = 'switch';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-glass-switch', standalone: true })
export class GlassSwitch extends ScaledControlDirective {
    readonly kind = 'glassSwitch';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }
}

@Directive({ selector: 'canvas-button', standalone: true })
export class Button extends CanvasNodeDirective {
    readonly kind = 'button';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }

    ngDoCheck(): void {
        this.checkButtonText();
    }
}

@Directive({ selector: 'canvas-glass-button', standalone: true })
export class GlassButton extends CanvasNodeDirective {
    readonly kind = 'glassButton';
    constructor(elementRef: ElementRef<HTMLElement>) {
        super(elementRef);
    }

    ngDoCheck(): void {
        this.checkButtonText();
    }
}

export function readCanvasNode(element: HTMLElement): CanvasNodeDirective | undefined {
    return (element as NodeElement)[NODE_REF];
}
