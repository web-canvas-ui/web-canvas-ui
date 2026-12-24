import type { TransformProps } from '../../types';
import type { ChoiceOption } from '../../components/ChoiceGroup';
import type { FormControlProps } from '../../components/Form/form';
import { choiceOptions, radioSelection } from '../../components/ChoiceGroup';
import { drawIcon, type IconName } from '../../components/Icon';
import { tabIconLayout } from '../../components/Tabs/logic';
import {
    canvasFont,
    fitText,
    glyphCenteredY,
    number,
    string,
    themeColor,
} from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import type { SceneNode } from '../../scene';
import { drawGlassButton } from '../GlassButton';
import type { GlassSurfaceProps } from '../glass-options';

export interface GlassTabOption extends ChoiceOption {
    icon?: IconName;
}

export interface GlassTabsProps extends TransformProps, FormControlProps, GlassSurfaceProps {
    options: Array<string | GlassTabOption>;
    width?: number;
    height?: number;
    value?: string;
    defaultValue?: string;
    disabled?: boolean;
    fontSize?: number;
    fontWeight?: 'normal' | 'bold';
    activeColor?: string;
    onChange?: (value: string) => void;
}

export type GlassTabsDrawProps = GlassTabsProps & {
    _glassPosition?: number;
    _glassDragPosition?: number;
    _hoverProgress?: number;
    _hoverVelocity?: number;
};

export const GlassTabs = createComponent<GlassTabsProps>('glassTabs');
export const GLASS_TABS_DEFAULT_FONT_SIZE = 12;

export function glassTabOptions(value: unknown): GlassTabOption[] {
    return choiceOptions(value);
}

export function glassTabsSize(props: { width?: unknown; height?: unknown; options?: unknown }): {
    width: number;
    height: number;
} {
    return {
        width: Math.max(
            0,
            number(props.width, Math.max(1, choiceOptions(props.options).length) * 96),
        ),
        height: Math.max(0, number(props.height, 44)),
    };
}

export function glassTabAt(
    props: Record<string, unknown>,
    x: number,
    y: number,
): ChoiceOption | undefined {
    const options = glassTabOptions(props.options);
    const { width, height } = glassTabsSize(props);
    if (!options.length || width <= 0 || x < 0 || x >= width || y < 0 || y > height)
        return undefined;
    return options[Math.floor((x / width) * options.length)];
}

export function selectGlassTab(node: SceneNode, option: ChoiceOption): void {
    if (node.props.disabled || option.disabled) return;
    const value = radioSelection(node.props.value, option);
    if (value === undefined) return;
    if (node.props._controlledValue !== true) node.setProps({ value });
    const callback = node.props.onChange;
    if (typeof callback === 'function') callback(value);
}

export function glassTabLensContains(node: SceneNode, x: number, y: number): boolean {
    const options = choiceOptions(node.props.options);
    const selected = options.findIndex((option) => option.value === node.props.value);
    const { width, height } = glassTabsSize(node.props);
    if (selected < 0 || options[selected].disabled || width <= 0 || height <= 0) return false;
    const position = number(
        node.props._glassDragPosition,
        number(node.props._glassPosition, selected),
    );
    const itemWidth = width / options.length;
    return x >= position * itemWidth && x <= (position + 1) * itemWidth && y >= 0 && y <= height;
}

export function drawGlassTabs(context: CanvasRenderingContext2D, props: GlassTabsDrawProps): void {
    const options = glassTabOptions(props.options);
    const { width, height } = glassTabsSize(props);
    if (!options.length || width <= 0 || height <= 0) return;
    const itemWidth = width / options.length;
    const radius = height / 2;
    context.save();
    drawGlassButton(context, {
        width,
        height,
        borderRadius: radius,
        text: '',
        frosted: props.frosted,
        gradient: props.gradient,
        _reduceRefractionQuality: props._glassDragPosition !== undefined,
    });

    const selected = options.findIndex((option) => option.value === props.value);
    const position = props._glassDragPosition ?? props._glassPosition ?? selected;
    if ((selected >= 0 || props._glassDragPosition !== undefined) && position >= 0) {
        const inset = Math.min(3, height / 4, itemWidth / 4);
        context.save();
        context.translate(position * itemWidth + inset, inset);
        drawGlassButton(context, {
            width: Math.max(0, itemWidth - inset * 2),
            height: Math.max(0, height - inset * 2),
            borderRadius: Math.max(0, radius - inset),
            text: '',
            _hoverProgress: props._hoverProgress,
            _hoverVelocity: props._hoverVelocity,
            _subtleSurface: true,
            _reduceRefractionQuality:
                props._glassDragPosition !== undefined || props._glassPosition !== selected,
        });
        context.restore();
    }

    const fontSize = number(props.fontSize, GLASS_TABS_DEFAULT_FONT_SIZE);
    context.font = canvasFont(
        fontSize,
        undefined,
        props.fontWeight === 'bold' ? 'bold' : undefined,
    );
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const labelColor = themeColor(context, '--canvas-ui-text-color', '#1e293b');
    const activeColor = string(
        props.activeColor,
        themeColor(context, '--canvas-ui-tabs-active-color', '#1677ff'),
    );
    options.forEach((option, index) => {
        const color = option.disabled
            ? themeColor(context, '--canvas-ui-choice-disabled', '#bfbfbf')
            : index === selected
              ? activeColor
              : labelColor;
        const icon = tabIconLayout(option.icon, itemWidth, height, fontSize, 'vertical');
        if (icon) {
            context.save();
            context.translate(itemWidth * index + icon.x, icon.y);
            drawIcon(context, { name: icon.name, size: icon.size, color });
            context.restore();
        }
        context.fillStyle = color;
        const text = fitText(context, option.label, Math.max(0, itemWidth - 16));
        context.fillText(
            text,
            itemWidth * (index + 0.5),
            glyphCenteredY(context, text, height / 2 + (icon?.textOffsetY ?? 0)),
        );
    });
    context.restore();
}
