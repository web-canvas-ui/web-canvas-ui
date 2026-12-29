---
layout: default
title: 'Themes'
---

{% raw %}
# Global Theme Colors

Theme colors are centralized in [`theme.scss`](https://github.com/web-canvas-ui/web-canvas-ui/blob/main/src/canvas-ui/theme.scss) as `$primary: #1668dc`. Changing this single variable updates the accent color for buttons, selected states, focus borders, progress bars, and more. Light variants are mixed with white, and pressed variants darken the primary; the shared scales are also emitted as `--canvas-ui-primary*` CSS variables. `theme.css` is a build artifact — import it as global CSS and do not edit the generated file directly:

```css
@import '@web-canvas-ui/react/theme.css';
```

Replace `react` with `vue`, `svelte`, or `angular` for the other web packages. Explicit component
color props take precedence over theme variables.

| Palette        | class          | Primary   |
| -------------- | -------------- | --------- |
| Blue (default) | `theme-blue`   | `#1668dc` |
| Green          | `theme-green`  | `#389e0d` |
| Purple         | `theme-purple` | `#722ed1` |
| Orange         | `theme-orange` | `#d46b08` |
| Red            | `theme-red`    | `#cf1322` |

For example, adding both `dark` and `theme-purple` — or `data-theme="dark"` and `theme-purple` — enables the purple dark theme. In every palette, the light / pressed / dark accent variants and Collapse header colors are derived from the corresponding primary color by Sass.

The theme class or `data-theme` belongs on the Canvas or an ancestor, not individual Canvas
components.

| Component                                   | CSS custom properties                                                                                                                                                                                                                                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alert                                       | `--canvas-ui-alert-color`, `--canvas-ui-alert-{info,success,warning,error}-{background,border,icon}`                                                                                                                                                                                                 |
| Message                                     | Alert color variables, `--canvas-ui-message-z-index`                                                                                                                                                                                                                                                 |
| Button / Upload                             | `--canvas-ui-button-background`, `--canvas-ui-button-color`, `--canvas-ui-button-border`                                                                                                                                                                                                             |
| Counter                                     | `--canvas-ui-counter-button-background`, `--canvas-ui-counter-button-color`                                                                                                                                                                                                                          |
| Carousel                                    | `--canvas-ui-carousel-arrow`, `--canvas-ui-carousel-dot`, `--canvas-ui-carousel-active-dot`                                                                                                                                                                                                          |
| Radio / Checkbox                            | `--canvas-ui-choice-active`, `--canvas-ui-choice-border`, `--canvas-ui-choice-color`, `--canvas-ui-choice-disabled`, `--canvas-ui-choice-disabled-background`                                                                                                                                        |
| Collapse                                    | `--canvas-ui-collapse-header-background`, `--canvas-ui-collapse-border`, `--canvas-ui-collapse-color`, `--canvas-ui-collapse-disabled-color`                                                                                                                                                         |
| Dialog                                      | `--canvas-ui-dialog-mask`, `--canvas-ui-dialog-background`, `--canvas-ui-dialog-title-color`, `--canvas-ui-dialog-border`, `--canvas-ui-dialog-confirm-background`, `--canvas-ui-dialog-cancel-background`, `--canvas-ui-dialog-confirm-color`, `--canvas-ui-dialog-cancel-color`                    |
| Dropdown                                    | `--canvas-ui-dropdown-background`, `--canvas-ui-dropdown-color`, `--canvas-ui-dropdown-placeholder-color`, `--canvas-ui-dropdown-border`, `--canvas-ui-dropdown-focus-border`, `--canvas-ui-dropdown-option-background`, `--canvas-ui-dropdown-option-border`, `--canvas-ui-dropdown-disabled-color` |
| FormItem                                    | `--canvas-ui-form-error-color`                                                                                                                                                                                                                                                                       |
| Input / InputNumber / Textarea / DatePicker | `--canvas-ui-input-background`, `--canvas-ui-input-color`, `--canvas-ui-input-placeholder-color`, `--canvas-ui-input-border`, `--canvas-ui-input-focus-border`                                                                                                                                       |
| Menu                                        | `--canvas-ui-menu-background`, `--canvas-ui-menu-color`, `--canvas-ui-menu-hover-background`, `--canvas-ui-menu-selected`, `--canvas-ui-menu-selected-background`, `--canvas-ui-menu-disabled`, `--canvas-ui-menu-border`, `--canvas-ui-menu-scrollbar`                                              |
| Progress                                    | `--canvas-ui-progress-track`, `--canvas-ui-progress-active`, `--canvas-ui-progress-text`                                                                                                                                                                                                             |
| Rect / Circle / Text / Icon                 | `--canvas-ui-rect-background`, `--canvas-ui-rect-border`, `--canvas-ui-circle-background`, `--canvas-ui-circle-border`, `--canvas-ui-text-color`, `--canvas-ui-icon-color`                                                                                                                           |
| Slider                                      | `--canvas-ui-slider-track`, `--canvas-ui-slider-active`, `--canvas-ui-slider-thumb`                                                                                                                                                                                                                  |
| Switch                                      | `--canvas-ui-switch-on`, `--canvas-ui-switch-off`, `--canvas-ui-switch-thumb`                                                                                                                                                                                                                        |
| Table                                       | `--canvas-ui-table-header-background`, `--canvas-ui-table-border`, `--canvas-ui-table-row-hover-background`, `--canvas-ui-text-color`, choice and scrollbar colors                                                                                                                                   |
| Tabs                                        | `--canvas-ui-tabs-background`, `--canvas-ui-tabs-color`, `--canvas-ui-tabs-active-color`, `--canvas-ui-tabs-indicator`, `--canvas-ui-tabs-disabled-color`                                                                                                                                            |
| Video                                       | `--canvas-ui-video-controls-bar`, `--canvas-ui-video-controls-color`, `--canvas-ui-video-controls-track`                                                                                                                                                                                             |
| ScrollView                                  | `--canvas-ui-scrollbar-track`, `--canvas-ui-scrollbar-thumb`                                                                                                                                                                                                                                         |
| {: .theme-properties }                      |

Button and Counter press feedback is derived from their actual background color.

In the shared Canvas renderer, GlassSlider derives its active-track gradient from
`--canvas-ui-slider-active`, and GlassSwitch derives its checked-track gradient from
`--canvas-ui-switch-on`. Both fade from transparent to opaque; an explicit `gradient` overrides
the theme. Their default theme colors accept hex and RGB values, including percentage RGB values
from the built-in dark palettes. GlassTabs uses `--canvas-ui-text-color` for labels and does not
apply a theme color to its glass background.

## Customize CSS properties

Import the generated theme CSS first, then override the custom properties on `:root` for all
Canvases or on a class applied to a specific Canvas. For example, this scoped override changes the
Counter buttons without adding color props to the Counter:

```css
/* Global override for Canvases that do not use a more specific theme class. */
:root {
    --canvas-ui-button-background: #6d4aff;
    --canvas-ui-button-color: #ffffff;
}

/* Optional per-Canvas override for Counter buttons only. */
.counter-theme {
    --canvas-ui-counter-button-background: #6d4aff;
    --canvas-ui-counter-button-color: #ffffff;
}
```

```tsx
<Canvas width={400} height={120} className="counter-theme">
    <Counter x={24} y={24} value={3} />
</Canvas>
```

{% endraw %}
