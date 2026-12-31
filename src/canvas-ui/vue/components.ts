import { defineComponent, type DefineComponent, type VNodeChild } from 'vue';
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
    CircleProps,
    CharacterProps,
    WeaponProps,
    ComponentKind,
    DropdownProps,
    DatePickerProps,
    RadioProps,
    CheckboxProps,
    UploadProps,
    CarouselProps,
    CarouselItemProps,
    GroupProps,
    FormProps,
    FormItemProps,
    GridProps,
    ScrollViewProps,
    StackProps,
    FlexProps,
    GridItemProps,
    IconProps,
    MenuProps,
    InputProps,
    InputNumberProps,
    RectProps,
    SliderProps,
    SwitchProps,
    TextProps,
    TextareaProps,
    ImageProps,
    DialogProps,
    ProgressProps,
    PaginationProps,
    CounterProps,
    TooltipProps,
    PopoverProps,
    PopoverContentProps,
    TabsProps,
    TabItemProps,
    CollapseProps,
    CollapseItemProps,
    CustomDrawProps,
    CanvasViewProps,
    VideoProps,
} from '../types';
import type { TableProps } from './table-types';

export const vueKindSymbol = Symbol.for('rnative55.web-canvas-ui.vue-kind');

export type VueUiComponent<Props> =
    // The `{}` slots are Vue `DefineComponent` generic placeholders; the real prop shape
    // comes from the trailing `Readonly<Props>` argument.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    DefineComponent<{}, {}, {}, {}, {}, {}, {}, {}, string, {}, Readonly<Props>> & {
        new (): { $props: Props };
        [vueKindSymbol]?: ComponentKind;
    };

export function createComponent<Props>(kind: ComponentKind): VueUiComponent<Props> {
    const component = defineComponent({
        name: `Canvas${kind[0].toUpperCase()}${kind.slice(1)}`,
        inheritAttrs: false,
        setup() {
            return () => null;
        },
    });
    Object.defineProperty(component, vueKindSymbol, { value: kind });
    return component as unknown as VueUiComponent<Props>;
}

export const Group = createComponent<Omit<GroupProps, 'children'> & { children?: VNodeChild }>(
    'group',
);
export const Alert = createComponent<AlertProps>('alert');
export const Form = createComponent<Omit<FormProps, 'children'>>('form');
export const FormItem = createComponent<Omit<FormItemProps, 'children'>>('formItem');
export const Grid = createComponent<Omit<GridProps, 'children'>>('grid');
export const ScrollView = createComponent<Omit<ScrollViewProps, 'children'>>('scrollView');
export const Stack = createComponent<Omit<StackProps, 'children'>>('stack');
export const Flex = createComponent<Omit<FlexProps, 'children'>>('flex');
export const GridItem = createComponent<Omit<GridItemProps, 'children'>>('gridItem');
export const Rect = createComponent<RectProps>('rect');
export const Circle = createComponent<CircleProps>('circle');
export const Character = createComponent<CharacterProps>('character');
export const Weapon = createComponent<WeaponProps>('weapon');
export const Icon = createComponent<IconProps>('icon');
export const Menu = createComponent<MenuProps>('menu');
export const Text = createComponent<TextProps>('text');
export const Input = createComponent<InputProps>('input');
export const InputNumber = createComponent<InputNumberProps>('inputNumber');
export const DatePicker = createComponent<DatePickerProps>('datePicker');
export const Radio = createComponent<RadioProps>('radio');
export const Checkbox = createComponent<CheckboxProps>('checkbox');
export const Upload = createComponent<UploadProps>('upload');
export const Carousel = createComponent<Omit<CarouselProps, 'children'>>('carousel');
export const CarouselItem = createComponent<CarouselItemProps>('carouselItem');
export const Textarea = createComponent<TextareaProps>('textarea');
export const Dropdown = createComponent<DropdownProps>('dropdown');
export const Slider = createComponent<SliderProps>('slider');
export const Switch = createComponent<SwitchProps>('switch');
export const Button = createComponent<ButtonProps>('button');
export const GlassButton = createComponent<GlassButtonProps>('glassButton');
export const GlassTabs = createComponent<GlassTabsProps>('glassTabs');
export const GlassCard = createComponent<Omit<GlassCardProps, 'children'>>('glassCard');
export const GlassSlider = createComponent<GlassSliderProps>('glassSlider');
export const GlassSwitch = createComponent<GlassSwitchProps>('glassSwitch');
export const GlassRadio = createComponent<GlassRadioProps>('glassRadio');
export const GlassCheckbox = createComponent<GlassCheckboxProps>('glassCheckbox');
export const GlassInput = createComponent<GlassInputProps>('glassInput');
export const Image = createComponent<ImageProps>('image');
export const Dialog = createComponent<DialogProps>('dialog');
export const Progress = createComponent<ProgressProps>('progress');
export const Table = createComponent<TableProps>('table');
export const Pagination = createComponent<PaginationProps>('pagination');
export const Counter = createComponent<CounterProps>('counter');
export const Tooltip = createComponent<Omit<TooltipProps, 'children'>>('tooltip');
export const Popover = createComponent<Omit<PopoverProps, 'children'>>('popover');
export const PopoverContent =
    createComponent<Omit<PopoverContentProps, 'children'>>('popoverContent');
export const Tabs = createComponent<TabsProps>('tabs');
export const TabItem = createComponent<TabItemProps>('tabItem');
export const Collapse = createComponent<CollapseProps>('collapse');
export const CollapseItem = createComponent<CollapseItemProps>('collapseItem');
export const CustomDraw = createComponent<CustomDrawProps>('customDraw');
export const CanvasView = createComponent<CanvasViewProps>('canvasView');
export const Video = createComponent<VideoProps>('video');
