import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { CanvasProps as SharedCanvasProps } from '../../types';
import type { ChoiceOption as SharedChoiceOption } from '../../components/ChoiceGroup';
import type { RadioProps as SharedRadioProps } from '../../components/Radio';
import type { CheckboxProps as SharedCheckboxProps } from '../../components/Checkbox';
import type { InputNumberProps as SharedInputNumberProps } from '../../components/InputNumber';
import type { SwitchProps as SharedSwitchProps } from '../../components/Switch';
import type { ButtonProps as SharedButtonProps } from '../../components/Button';
import type { InputProps as SharedInputProps } from '../../components/Input';
import type { SliderProps as SharedSliderProps } from '../../components/Slider';
import type { TextareaProps as SharedTextareaProps } from '../../components/Textarea';
import type { TextProps as SharedTextProps } from '../../components/Text';
import type { RectProps as SharedRectProps } from '../../components/Rect';
import type { CircleProps as SharedCircleProps } from '../../components/Circle';
import type { CharacterProps as SharedCharacterProps } from '../../components/Character';
import type { WeaponProps as SharedWeaponProps } from '../../components/Character';
export type {
    CharacterAnimation,
    CharacterAction,
    CharacterCombatStyle,
    CharacterDirection,
    CharacterFacing,
    CharacterHand,
    CharacterPart,
    CharacterParts,
    CharacterPose,
    CharacterWeapon,
    CharacterWeapons,
} from '../../components/Character';
import type { CustomDrawProps as SharedCustomDrawProps } from '../../components/CustomDraw';
import type { CanvasViewProps as SharedCanvasViewProps } from '../../components/CanvasView';
import type {
    TabsProps as SharedTabsProps,
    TabItemProps as SharedTabItemProps,
} from '../../components/Tabs';
import type {
    CollapseProps as SharedCollapseProps,
    CollapseItemProps as SharedCollapseItemProps,
} from '../../components/Collapse';
import type {
    CarouselProps as SharedCarouselProps,
    CarouselItemProps as SharedCarouselItemProps,
} from '../../components/Carousel';
import type { GlassButtonProps as SharedGlassButtonProps } from '../../glass-components/GlassButton';
import type { GlassSliderProps as SharedGlassSliderProps } from '../../glass-components/GlassSlider';
import type { GlassSwitchProps as SharedGlassSwitchProps } from '../../glass-components/GlassSwitch';
import type { GlassInputProps as SharedGlassInputProps } from '../../glass-components/GlassInput';
import type { DropdownProps as SharedDropdownProps } from '../../components/Dropdown/dropdown';
import type { ProgressProps as SharedProgressProps } from '../../components/Progress';
import type { AlertProps as SharedAlertProps } from '../../components/Alert';
import type { PaginationProps as SharedPaginationProps } from '../../components/Pagination';
import type { CounterProps as SharedCounterProps } from '../../components/Counter';
import type { TableProps as SharedTableProps } from '../../components/Table/table';
import type {
    TableCellNode as SharedTableCellNode,
    TableCellValue as SharedTableCellValue,
} from '../../components/Table/table';
import type { MenuProps as SharedMenuProps } from '../../components/Menu/menu';
import type { ImageProps as SharedImageProps } from '../../components/Image/image';
import type { IconProps as SharedIconProps } from '../../components/Icon/icon';
import type { GlassCardProps as SharedGlassCardProps } from '../../glass-components/GlassCard';
import type { GlassTabsProps as SharedGlassTabsProps } from '../../glass-components/GlassTabs';
import type { VideoProps as SharedVideoProps } from '../../components/Video/video';
import type {
    UploadProps as SharedUploadProps,
    UploadFileInfo,
} from '../../components/Upload/upload';
export type { UploadFileInfo, UploadRejection } from '../../components/Upload/upload';
import type { DatePickerProps as SharedDatePickerProps } from '../../components/DatePicker/datePicker';
import type { GridProps as SharedGridProps } from '../../components/Grid/grid';
import type { GridItemProps as SharedGridItemProps } from '../../components/GridItem/gridItem';
import type { StackProps as SharedStackProps } from '../../components/Stack/stack';
import type { FlexProps as SharedFlexProps } from '../../components/Flex/flex';
import type { GroupProps as SharedGroupProps } from '../../components/Group/group';
import type { DialogProps as SharedDialogProps } from '../../components/Dialog/dialog';
import type {
    TooltipProps as SharedTooltipProps,
    PopoverProps as SharedPopoverProps,
    PopoverContentProps as SharedPopoverContentProps,
} from '../../components/Popup/popup';
import type { ScrollViewProps as SharedScrollViewProps } from '../../components/ScrollView/scrollView';
export type { MenuItemData } from '../../components/Menu/menu';
import type {
    GlassRadioProps as SharedGlassRadioProps,
    GlassCheckboxProps as SharedGlassCheckboxProps,
} from '../../glass-components/GlassChoice';
import type {
    FormItemProps as SharedFormItemProps,
    FormProps as SharedFormProps,
} from '../../components/types';

export type RectProps = SharedRectProps;
export type TextProps = SharedTextProps;
export type ButtonProps = SharedButtonProps;

export type GlassButtonProps = SharedGlassButtonProps;

export type InputProps = SharedInputProps;

export type SwitchProps = SharedSwitchProps;

export type CircleProps = SharedCircleProps;
export type CharacterProps = SharedCharacterProps;
export type WeaponProps = SharedWeaponProps;

export type SliderProps = SharedSliderProps;

export type TextareaProps = SharedTextareaProps;

export type InputNumberProps = SharedInputNumberProps;

export type ChoiceOption = SharedChoiceOption;
export type RadioProps = SharedRadioProps;
export type CheckboxProps = SharedCheckboxProps;

export type DropdownProps = SharedDropdownProps;

export type DatePickerProps = SharedDatePickerProps;

export type ProgressProps = SharedProgressProps;

export interface TabsProps extends Omit<SharedTabsProps, 'children'> {
    children?: ReactNode;
}

export interface TabItemProps extends Omit<SharedTabItemProps, 'children'> {
    children?: ReactNode;
}

export interface CollapseProps extends Omit<SharedCollapseProps, 'children'> {
    children?: ReactNode;
}

export interface CollapseItemProps extends Omit<SharedCollapseItemProps, 'children'> {
    children?: ReactNode;
}

export interface CarouselProps extends Omit<SharedCarouselProps, 'children'> {
    children?: ReactNode;
}

export interface CarouselItemProps extends Omit<SharedCarouselItemProps, 'children'> {
    children?: ReactNode;
}

export type AlertProps = SharedAlertProps;

export type PaginationProps = SharedPaginationProps;
export type CounterProps = SharedCounterProps;

export type TableProps = SharedTableProps;
export type TableCellNode = SharedTableCellNode;
export type TableCellValue = SharedTableCellValue;
export type MenuProps = SharedMenuProps;

export type DialogProps = SharedDialogProps;

export type ImageProps = SharedImageProps;

export type IconProps = SharedIconProps;

export type UploadProps<TFile extends File | UploadFileInfo = File | UploadFileInfo> =
    SharedUploadProps<TFile>;

export type VideoProps = SharedVideoProps;

export type ScrollViewProps = SharedScrollViewProps;

export type StackProps = SharedStackProps;

export type FlexProps = SharedFlexProps;

export interface GroupProps extends Omit<SharedGroupProps, 'children'> {
    children?: ReactNode;
}

export type FormProps = SharedFormProps;
export type FormItemProps = SharedFormItemProps;

export type GridProps = SharedGridProps;
export type GridItemProps = SharedGridItemProps;

export interface GlassCardProps extends Omit<SharedGlassCardProps, 'children'> {
    children?: ReactNode;
}

export type TooltipProps = SharedTooltipProps;

export type PopoverProps = SharedPopoverProps;
export type PopoverContentProps = SharedPopoverContentProps;

export type CustomDrawProps = SharedCustomDrawProps;

export type CanvasViewProps = SharedCanvasViewProps;

export type GlassTabsProps = SharedGlassTabsProps;

export type GlassSliderProps = SharedGlassSliderProps;
export type GlassSwitchProps = SharedGlassSwitchProps;
export type GlassRadioProps = SharedGlassRadioProps;
export type GlassCheckboxProps = SharedGlassCheckboxProps;
export type GlassInputProps = SharedGlassInputProps;

export interface CanvasProps extends Omit<SharedCanvasProps, 'style' | 'children'> {
    style?: StyleProp<ViewStyle>;
    children?: ReactNode;
}
