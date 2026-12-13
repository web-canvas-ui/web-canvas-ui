import { createComponent } from './shared';
import type {
    GlassTabsProps,
    GlassSliderProps,
    GlassSwitchProps,
    GlassRadioProps,
    GlassCheckboxProps,
    GlassInputProps,
} from './types';
export const GlassTabs = createComponent<GlassTabsProps>('glassTabs');
export const GlassSlider = createComponent<GlassSliderProps>('glassSlider');
export const GlassSwitch = createComponent<GlassSwitchProps>('glassSwitch');
export const GlassRadio = createComponent<GlassRadioProps>('glassRadio');
export const GlassCheckbox = createComponent<GlassCheckboxProps>('glassCheckbox');
export const GlassInput = createComponent<GlassInputProps>('glassInput');
