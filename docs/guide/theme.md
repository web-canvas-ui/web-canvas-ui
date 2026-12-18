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

Replace `react` with `vue`, `svelte`, or `angular` for the other web packages. On native uni-app x targets, the Canvas context may not expose page CSS custom properties; set component color props explicitly for consistent cross-platform colors. After editing `theme.scss`, run `npm run build:theme` to regenerate the CSS. The compiled CSS custom properties apply to React, Vue, Svelte, and Angular, and provide `.dark` and `[data-theme="dark"]` dark themes. Colors passed explicitly to a component take precedence over theme variables.

Five built-in primary palettes are provided: blue, green, purple, orange, and red. Add the corresponding class to the outer Canvas container to switch palettes; they also combine with the dark theme:

```tsx
<div className="theme-green">
    <Canvas width={400} height={240}>
        <Button>Green theme</Button>
    </Canvas>
</div>
<p>--OR--</p>
<Canvas width={400} height={240} className="theme-green">
    <Button>Green theme</Button>
</Canvas>
```

| Palette        | class          | Primary   |
| -------------- | -------------- | --------- |
| Blue (default) | `theme-blue`   | `#1668dc` |
| Green          | `theme-green`  | `#389e0d` |
| Purple         | `theme-purple` | `#722ed1` |
| Orange         | `theme-orange` | `#d46b08` |
| Red            | `theme-red`    | `#cf1322` |

For example, adding both `dark` and `theme-purple` — or `data-theme="dark"` and `theme-purple` — enables the purple dark theme. In every palette, the light / pressed / dark accent variants and Collapse header colors are derived from the corresponding primary color by Sass.

The class or `data-theme` belongs on the Canvas or an ancestor, not individual Canvas components. Form fields use their own control themes; FormItem error messages use a semantic error color. Video controls retain contrasting neutral colors over video frames in every palette.

| Component                                   | CSS custom properties                                                                                                                                                                                                                                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alert                                       | `--canvas-ui-alert-color`, `--canvas-ui-alert-{info,success,warning,error}-{background,border,icon}`                                                                                                                                                                                                 |
| Message                                     | Alert color variables, `--canvas-ui-message-z-index`                                                                                                                                                                                                                                                 |
| Button / Upload                             | `--canvas-ui-button-background`, `--canvas-ui-button-color`, `--canvas-ui-button-border`, `--canvas-ui-button-pressed-background`                                                                                                                                                                    |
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

In the shared Canvas renderer, GlassSlider derives its active-track gradient from
`--canvas-ui-slider-active`, and GlassSwitch derives its checked-track gradient from
`--canvas-ui-switch-on`. Both fade from transparent to opaque; an explicit `gradient` overrides
the theme. Their default theme colors accept hex and RGB values, including percentage RGB values
from the built-in dark palettes. GlassTabs uses `--canvas-ui-text-color` for labels and does not
apply a theme color to its glass background.

To customize the theme for a specific application, override only the variables you need in your own CSS, e.g. `.brand { --canvas-ui-button-background: #6d4aff; }`. Upload uses the button background and color variables and `--canvas-ui-input-color` for file names and removal icons. Its border is drawn only when `borderColor` is supplied.
{% endraw %}
