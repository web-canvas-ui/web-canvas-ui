<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

A declarative component library built on Canvas 2D, with **React**, **Vue 3**, **Svelte 5+**, and **Angular 17+** adapters. Each framework imports from its own entry and uses native component/template syntax, while the underlying Canvas engine and control drawing logic are shared. Every control's appearance is painted by Canvas itself.

> **Adapters:** React, Vue, Svelte, and Angular import from `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, and `@web-canvas-ui/angular` respectively. Pick the entry that matches your host Canvas framework and do not mix components across adapters — they all reuse the same engine and control drawing implementation.

> **Shared component contract:** Each control lives under `src/canvas-ui/components/<Component>/`. `<component>.ts` defines the Props type and Canvas drawing function, and `logic.ts` (when needed) holds control-specific interaction and business logic. Public types are aggregated in `components/types.ts` and re-exported through `src/canvas-ui/types.ts` and each framework entry. The React, Vue, Svelte, and Angular adapters share this type contract. See the [component development guide](./COMPONENT-DEVELOPMENT.zh-CN.md) (in Chinese) for the full procedure.

### Clone the Repository

Clone the project to your local machine and navigate into the directory:

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

OR
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

## Global Theme Colors

Theme colors are centralized in [`theme.scss`](src/canvas-ui/theme.scss) as `$primary: #1668dc`. Changing this single variable updates the accent color for buttons, selected states, focus borders, progress bars, and more. Light variants are mixed with white, and pressed variants darken the primary; the shared scales are also emitted as `--canvas-ui-primary*` CSS variables. `theme.css` is a build artifact — import it as global CSS and do not edit the generated file directly:

```css
@import '@web-canvas-ui/react/theme.css';
```

Replace `react` with `vue`, `svelte`, or `angular` for the other packages. After editing `theme.scss`, run `npm run build:theme` to regenerate the CSS. The compiled CSS custom properties apply to React, Vue, Svelte, and Angular, and provide `.dark` and `[data-theme="dark"]` dark themes. Colors passed explicitly to a component take precedence over theme variables.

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

For example, adding both `dark` and `theme-purple` — or `data-theme="dark"` and `theme-purple` — enables the purple dark theme. In every palette, the light / pressed / dark accent variants are derived from the corresponding primary color by Sass.

| Component                     | CSS custom properties                                                                                                                                                                                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button / Upload               | `--canvas-ui-button-background`, `--canvas-ui-button-color`, `--canvas-ui-button-border`, `--canvas-ui-button-pressed-background`                                                                                                                                                                    |
| Carousel                      | `--canvas-ui-carousel-arrow`, `--canvas-ui-carousel-dot`, `--canvas-ui-carousel-active-dot`                                                                                                                                                                                                          |
| Radio / Checkbox              | `--canvas-ui-choice-active`, `--canvas-ui-choice-border`, `--canvas-ui-choice-color`, `--canvas-ui-choice-disabled`, `--canvas-ui-choice-disabled-background`                                                                                                                                        |
| Collapse                      | `--canvas-ui-collapse-header-background`, `--canvas-ui-collapse-border`, `--canvas-ui-collapse-color`, `--canvas-ui-collapse-disabled-color`                                                                                                                                                         |
| Dialog                        | `--canvas-ui-dialog-mask`, `--canvas-ui-dialog-background`, `--canvas-ui-dialog-title-color`, `--canvas-ui-dialog-border`, `--canvas-ui-dialog-confirm-background`, `--canvas-ui-dialog-cancel-background`, `--canvas-ui-dialog-confirm-color`, `--canvas-ui-dialog-cancel-color`                    |
| Dropdown                      | `--canvas-ui-dropdown-background`, `--canvas-ui-dropdown-color`, `--canvas-ui-dropdown-placeholder-color`, `--canvas-ui-dropdown-border`, `--canvas-ui-dropdown-focus-border`, `--canvas-ui-dropdown-option-background`, `--canvas-ui-dropdown-option-border`, `--canvas-ui-dropdown-disabled-color` |
| Input / Textarea / DatePicker | `--canvas-ui-input-background`, `--canvas-ui-input-color`, `--canvas-ui-input-placeholder-color`, `--canvas-ui-input-border`, `--canvas-ui-input-focus-border`                                                                                                                                       |
| Progress                      | `--canvas-ui-progress-track`, `--canvas-ui-progress-active`, `--canvas-ui-progress-text`                                                                                                                                                                                                             |
| Rect / Circle / Text / Icon   | `--canvas-ui-rect-background`, `--canvas-ui-rect-border`, `--canvas-ui-circle-background`, `--canvas-ui-circle-border`, `--canvas-ui-text-color`, `--canvas-ui-icon-color`                                                                                                                           |
| Slider                        | `--canvas-ui-slider-track`, `--canvas-ui-slider-active`, `--canvas-ui-slider-thumb`                                                                                                                                                                                                                  |
| Switch                        | `--canvas-ui-switch-on`, `--canvas-ui-switch-off`, `--canvas-ui-switch-thumb`                                                                                                                                                                                                                        |
| Tabs                          | `--canvas-ui-tabs-background`, `--canvas-ui-tabs-color`, `--canvas-ui-tabs-active-color`, `--canvas-ui-tabs-indicator`, `--canvas-ui-tabs-disabled-color`                                                                                                                                            |

To customize the theme for a specific application, override only the variables you need in your own CSS, e.g. `.brand { --canvas-ui-button-background: #6d4aff; }`. The table above lists every theme variable each component actually reads.

## Environment and Imports

Install the package for your framework: React 19+, Vue 3, Svelte 5+, or Angular 17+. Framework dependencies are supplied by the host project.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| Framework   | Entry                    |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |

Components must be placed inside the corresponding adapter's Canvas container and use the scene components exported by that framework's entry. Do not place plain DOM elements inside a Canvas scene.

## Quick Start (React)

```tsx
import { useRef, useState } from 'react';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/react';
import type { CanvasHandle } from '@web-canvas-ui/react';
import './theme.css';

export function ProfileCanvas() {
    const [name, setName] = useState('');
    const canvasRef = useRef<CanvasHandle>(null);

    const exportPng = () => {
        const dataUrl = canvasRef.current?.toDataURL({
            type: 'image/png',
            pixelRatio: 2,
        });
        if (!dataUrl) return;

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    };

    return (
        <section>
            <Canvas ref={canvasRef} width={420} height={220}>
                <Group x={24} y={24}>
                    <Rect width={340} height={170} color="#f5f8fc" radius={12} />
                    <Text x={16} y={16} fontSize={20} color="#222" text="Profile" />
                    <Input
                        x={16}
                        y={54}
                        width={280}
                        height={38}
                        value={name}
                        placeholder="Your name"
                        onChange={setName}
                    />
                    <Text
                        x={16}
                        y={108}
                        width={280}
                        fontSize={16}
                        text={name ? `Hello, ${name}` : 'Type your name'}
                    />
                    <Button
                        x={16}
                        y={136}
                        width={120}
                        height={36}
                        backgroundColor="#3478f6"
                        fontColor="#fff"
                        onClick={exportPng}
                    >
                        Export Image
                    </Button>
                </Group>
            </Canvas>
        </section>
    );
}
```

`x` and `y` are the component's position relative to its parent, in Canvas logical pixels. `Group` can be nested; child coordinates accumulate the parent's position, scale, and rotation.

## Quick Start (Vue 3 Single-File Component)

The Vue adapter lives in `@web-canvas-ui/vue`. Nest Canvas UI components directly in a `.vue` template — no TSX, no JSX plugin, no manual Canvas node arrays:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/vue';
import type { CanvasHandle } from '@web-canvas-ui/vue';
import './theme.css';

const name = ref('');
const canvasRef = ref<CanvasHandle | null>(null);

function exportPng() {
    const dataUrl = canvasRef.value?.toDataURL({
        type: 'image/png',
        pixelRatio: 2,
    });
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
}
</script>

<template>
    <Canvas ref="canvasRef" :width="420" :height="220">
        <Group :x="24" :y="24">
            <Rect :width="340" :height="170" color="#f5f8fc" :radius="12" />
            <Text :x="16" :y="16" :font-size="20" text="Vue 3 Canvas" />
            <Input
                :x="16"
                :y="54"
                :width="280"
                :height="38"
                :value="name"
                placeholder="Your name"
                @change="name = $event"
            />
            <Text
                :x="16"
                :y="104"
                :width="280"
                :text="name ? `Hello, ${name}` : 'Type your name'"
            />
            <Button :x="16" :y="142" :width="120" :height="36" @click="exportPng">
                Export Image
            </Button>
        </Group>
    </Canvas>
</template>
```

In the Vue template, bind reactive state with `:value` and update it via `@change`; Canvas components sync the scene after Vue updates.

## Quick Start (Svelte 5+)

Use the Svelte entry's components inside a Svelte 5 template. `Canvas` exposes imperative methods through `bind:this`:

```svelte
<script lang="ts">
  import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/svelte';
  import type { CanvasHandle } from '@web-canvas-ui/svelte';
  import './theme.css';

  let name = $state('');
  let canvas = $state<CanvasHandle>();

  function exportPng() {
    const dataUrl = canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
  }
</script>

<Canvas bind:this={canvas} width={420} height={180}>
  <Group x={16} y={16}>
    <Rect width={340} height={140} color="#f5f8fc" radius={12} />
    <Text x={16} y={16} text="Svelte Canvas" />
    <Input
      x={16}
      y={48}
      value={name}
      placeholder="Your name"
      onChange={(value) => name = value}
    />
    <Text x={16} y={92} text={name ? `Hello, ${name}` : 'Type your name'} />
    <Button x={220} y={48} text="Export" onClick={exportPng} />
  </Group>
</Canvas>
```

Changes to Svelte control props are synced to the Canvas scene;

## Quick Start (Angular 17+)

The Angular entry provides a standalone `Canvas` component and scene directives. Import the required symbols in whichever standalone component uses them:

```ts
import { Component, ViewChild } from '@angular/core';
import { Button, Canvas, Group, Input, Rect, Text } from '@web-canvas-ui/angular';

@Component({
    selector: 'app-root',
    styleUrl: './theme.css',
    standalone: true,
    imports: [Canvas, Group, Rect, Text, Input, Button],
    template: `
        <canvas-ui #canvas="canvasUi" [width]="420" [height]="180">
            <canvas-group [x]="16" [y]="16">
                <canvas-rect
                    [width]="340"
                    [height]="140"
                    color="#f5f8fc"
                    [radius]="12"
                ></canvas-rect>
                <canvas-text [x]="16" [y]="16" text="Angular Canvas"></canvas-text>
                <canvas-input
                    [x]="16"
                    [y]="48"
                    [value]="name"
                    placeholder="Your name"
                    (valueChange)="onInputChange($event)"
                ></canvas-input>
                <canvas-text
                    [x]="16"
                    [y]="92"
                    [text]="name ? 'Hello, ' + name : 'Type your name'"
                ></canvas-text>
                <canvas-button
                    [x]="220"
                    [y]="48"
                    text="Export"
                    (click)="exportPng()"
                ></canvas-button>
            </canvas-group>
        </canvas-ui>
    `,
})
export class ProfileCanvas {
    name = '';
    @ViewChild('canvas') canvas?: Canvas;

    exportPng() {
        const dataUrl = this.canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    }
    onInputChange(e: any) {
        this.name = e;
    }
}
```

Angular uses `<canvas-...>` directive selectors to declare Canvas scene nodes. Inputs, dropdowns, and sliders emit through `(valueChange)`, switches through `(checkedChange)`, and buttons through `(click)`.

Interaction props follow each framework's convention: React uses `onChange`/`onClick` props, Vue uses `@change`/`@click`, Svelte uses `onChange`/`onClick` callback props, and Angular uses `(valueChange)`, `(checkedChange)`, and `(click)` output bindings.

## Common Props

Every visible component except `<Canvas>` supports the following transform props:

| Prop       | Type      | Default | Description                                                                                              |
| ---------- | --------- | ------: | -------------------------------------------------------------------------------------------------------- |
| `x`        | `number`  |     `0` | Horizontal position relative to the parent.                                                              |
| `y`        | `number`  |     `0` | Vertical position relative to the parent.                                                                |
| `rotation` | `number`  |     `0` | Rotation in radians.                                                                                     |
| `scaleX`   | `number`  |     `1` | Horizontal transform scale.                                                                              |
| `scaleY`   | `number`  |     `1` | Vertical transform scale.                                                                                |
| `visible`  | `boolean` |  `true` | Whether the component is drawn; when `false`, its children are also hidden and do not respond to clicks. |

### Keyboard and accessibility

`Input`, `Textarea`, `DatePicker`, `Button`, `Upload`, `Switch`, `Radio`, `Checkbox`, `Slider`, and `Dropdown` support keyboard focus and native accessibility semantics. Use Tab to move between controls, Enter/Space for buttons and switches, and the browser's native keys for choices and sliders. Keyboard operation of Dropdown uses a native selection list. Set `ariaLabel` on interactive components for a meaningful name, for example `<Switch ariaLabel="Notifications" />`; text inputs fall back to their placeholder. Form errors are associated with their fields for assistive technology.

Keyboard support for Tabs, Collapse, Carousel, Video, and custom-drawn controls is not yet included. Test keyboard and screen-reader behavior in your application.

### Sizing Rules

- `Rect`, `Input`, `Textarea`, `Upload`, `Dropdown`, `DatePicker`, `Slider`, `Switch`, and `Button` use `width` and `height` to set their size.
- `Circle` uses `radius` (default `10`); the diameter is twice the radius.
- `Text` uses `fontSize` for the type size and `width` for the wrap width.
- When `width`/`height` are omitted, each component falls back to the default listed in its documentation. `Group` is a container and has no intrinsic width or height; `Grid` lays out based on column count and cell props.
- `Grid` arranges children in order; specify `columns`, `cellHeight`, and an optional `gap`. Cell width can be fixed via `cellWidth` or distributed evenly via `width`. Direct children occupy one cell by default; `GridItem` groups multiple controls and sets col/row spans — sizes of children inside a group remain governed by their own props.

## Component Props

### `<Canvas>`

Creates a Canvas scene. Sizes are in logical pixels; the underlying bitmap is multiplied by the pixel ratio.

| Prop                                               | Type                                                                             | Required |                                                                 Default | Description                                                                                                                           |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------- |
| `width`                                            | `number`                                                                         |      Yes |                                                                       — | Logical Canvas width.                                                                                                                 |
| `height`                                           | `number`                                                                         |      Yes |                                                                       — | Logical Canvas height.                                                                                                                |
| Pixel ratio                                        | Automatic                                                                        |        — | Reads `window.devicePixelRatio` with a floor of `1`; no prop is needed. | Canvas rendering resolution ratio.                                                                                                    |
| `className` (React/Angular) / `class` (Vue/Svelte) | `string`                                                                         |       No |                                                                       — | CSS class for the outer container.                                                                                                    |
| `style`                                            | Framework-specific style object or string                                        |       No |                                                                       — | Style for the outer container; `position`, `width`, and `height` are managed by the component.                                        |
| `ariaLabel`                                        | `string`                                                                         |       No |                                                              `"Canvas"` | Accessibility label for the Canvas element.                                                                                           |
| `onFrame`                                          | `(time: number) => void`                                                         |       No |                                                                       — | Per-frame callback; `time` is the browser animation-frame timestamp.                                                                  |
| `onEvent`                                          | `(event: CanvasUIEvent) => void`                                                 |       No |                                                                       — | Unified event entry point for the Canvas, receiving `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, and `wheel`. |
| Children                                           | React children / Vue default slot / Svelte children / Angular content projection |       No |                                                                       — | Canvas UI component tree.                                                                                                             |

`onEvent` payloads include the Canvas logical coordinates `x`/`y`, the hit `target` (the component's `type` and user `key`; `null` on empty space), and the hit component's local coordinates `localX`/`localY`. `wheel` events additionally expose `deltaY`, and pointer events expose `pointerId`. The unified `click` fires only when the same target is pressed and released with movement no greater than 8 logical pixels; drags or cancellations do not emit `click`. Existing per-component callbacks such as `onClick` and `onChange` still run as usual; `onEvent` is best suited for cross-component logic or unified analytics.

```tsx
<Canvas
    width={420}
    height={220}
    onEvent={(event) => {
        if (event.type === 'click' && event.target?.type === 'button') {
            console.log('button clicked:', event.target.key);
        }
    }}
>
    {/* canvas components */}
</Canvas>
```

Screenshot APIs are available through React ref, Vue template ref, Svelte `bind:this`, or Angular template references — see [Image Export](#image-export). `CanvasHandle` also exposes `requestRender()`, used to schedule a redraw of the host Canvas after a source Canvas updates.

### `<CanvasView>`

Renders the picture of an `HTMLCanvasElement` — from a third-party module or elsewhere in the same page — inside the current Canvas. Only the pixel content is embedded; the source Canvas's DOM or event handlers are not brought into the current Canvas.

| Prop               | Type                                      | Required |     Default | Description                                                                                                                                                             |
| ------------------ | ----------------------------------------- | -------: | ----------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `HTMLCanvasElement`                       |      Yes |           — | The source Canvas instance to display.                                                                                                                                  |
| `width` / `height` | `number`                                  |      Yes |           — | Logical size occupied in the current Canvas.                                                                                                                            |
| `fit`              | `'contain' \| 'cover' \| 'fill'`          |       No | `'contain'` | Preserve aspect and fit fully, preserve aspect and crop to fill, or stretch to fill.                                                                                    |
| `onPointerEvent`   | `(event: CanvasViewPointerEvent) => void` |       No |           — | Provides mapped `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, and `click` events; synthetic events are not dispatched to the source Canvas automatically. |

```tsx
import { Canvas, CanvasView } from '@web-canvas-ui/react';

<Canvas ref={canvasRef} width={640} height={360}>
    <CanvasView
        x={20}
        y={20}
        source={thirdPartyCanvas}
        width={320}
        height={180}
        fit="contain"
        onPointerEvent={(event) => {
            thirdPartyApi.handlePointer({
                type: event.type,
                x: event.sourceX,
                y: event.sourceY,
                pointerId: event.pointerId,
            });
        }}
    />
</Canvas>;

// After the third-party Canvas updates its content, request a redraw of the host Canvas:
canvasRef.current?.requestRender();
```

Events include `x`/`y` (CanvasView-local logical coordinates), `sourceX`/`sourceY` (source Canvas bitmap pixel coordinates), source canvas size, button state, `pointerId`, `pointerType`, `pressure`, and `isPrimary`. `contain` letterbox areas do not register hits. During drags, events keep reporting source canvas coordinates even when the pointer briefly leaves the component's bounds. Use this data to call the third-party library's interaction APIs. The source Canvas does not automatically notify the host Canvas of content changes — call the host's `requestRender()` after updating the source, or update the source inside an animation frame and call `requestRender()` there. If the source Canvas contains images without proper CORS authorization, the host Canvas becomes tainted and export will fail — Canvas cross-origin restrictions cannot be bypassed by this component.

### `<CustomDraw>`

When built-in components cannot cover your drawing needs, use `CustomDraw` to provide a Canvas 2D drawing callback. It runs on every scene redraw (including image export); the callback's origin is the component's top-left corner, and it can use all common position/rotation/scale props.

| Prop               | Type                                                                                   | Required | Description                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `width` / `height` | `number`                                                                               |      Yes | Size of the custom drawing region; must be non-negative finite numbers.                                                                                     |
| `draw`             | `(context: CanvasRenderingContext2D, size: { width: number; height: number }) => void` |      Yes | Executes synchronous drawing inside the region; `size` provides the corresponding width and height.                                                         |
| `onClick`          | `(event: CustomDrawClickEvent) => void`                                                |       No | Click callback; `x`/`y` are component-local coordinates, `canvasX`/`canvasY` are Canvas logical coordinates, and size plus `pointerId` are also provided.   |
| `hitTest`          | `(x: number, y: number, size: CustomDrawSize) => boolean`                              |       No | Custom hit testing for the shape; falls back to the full width/height rectangle when omitted. Returning `false` allows lower components to receive the hit. |

```tsx
import { Canvas, CustomDraw } from '@web-canvas-ui/react';

<Canvas width={320} height={180}>
    <CustomDraw
        x={20}
        y={20}
        width={160}
        height={100}
        hitTest={(x, y) => Math.abs(y - (x * 100) / 160) < 6}
        onClick={({ x, y }) => console.log('local position:', x, y)}
        draw={(ctx, { width, height }) => {
            ctx.strokeStyle = '#1668dc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.stroke();
        }}
    />
</Canvas>;
```

Each invocation is isolated from the rest of the Canvas drawing state — colors, line widths, and transforms set inside the callback do not leak to other components. Only draw inside the callback; do not update UI state or perform side effects. The renderer logs drawing errors to the console, skips the affected node, and continues drawing other nodes.

### `<Group>`

Used to group, position, and transform children. Supports [Common Props](#common-props), plus:

| Prop     | Type                                                          | Description                 |
| -------- | ------------------------------------------------------------- | --------------------------- |
| Children | React children / Vue/Svelte slot / Angular content projection | Child Canvas UI components. |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text x={10} y={10} text="Text inside a group" />
</Group>
```

### `<Form>` and `<FormItem>`

`Form` manages field values, validation, and submission. Each `FormItem` needs a unique `name` and exactly one direct `Input`, `Textarea`, `DatePicker`, `Radio`, `Checkbox`, `Dropdown`, `Slider`, `Switch`, or `Upload`. Child positions are relative to the item; nested forms are not supported.

```tsx
<Form
    initialValues={{ email: '', role: 'Individual' }}
    onSubmit={(values) => console.log(values)}
    onInvalid={(errors) => console.log(errors)}
>
    <FormItem
        x={20}
        y={20}
        name="email"
        rules={[
            { required: true, message: 'Enter an email' },
            { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' },
        ]}
    >
        <Input placeholder="Email" />
    </FormItem>
    <FormItem x={20} y={90} name="role">
        <Radio options={['Individual', 'Team']} />
    </FormItem>
    <Button x={20} y={140} text="Submit" formAction="submit" />
    <Button x={160} y={140} text="Reset" formAction="reset" />
</Form>
```

`Form` and `FormItem` also support [Common Props](#common-props). Field value types depend on the control: `Checkbox` uses `string[]`, `Upload` uses `File[]`, `Switch` uses `boolean`, `Slider` uses `number`, and the other supported controls use `string`. The exported types include `FormValue`, `FormValues` (field names to values), and `FormErrors` (field names to error messages).

**Form props**

| Prop             | Type                                              | Required | Description |
| ---------------- | ------------------------------------------------- | -------- | ----------- |
| `children`       | Child components                                  | No       | Form items, buttons, and layout components. |
| `initialValues`  | `FormValues`                                      | No       | Initial values by field name; takes precedence over control initial values. |
| `controller`     | `FormController`                                  | No       | Created by `createFormController()` to read or set fields. |
| `onSubmit`       | `(values: FormValues) => void`                    | No       | Called when submission passes validation. |
| `onInvalid`      | `(errors: FormErrors, values: FormValues) => void` | No      | Called when submission fails validation. |
| `onValuesChange` | `(values: FormValues) => void`                    | No       | Called with all current field values when a field changes. |
| `onReset`        | `() => void`                                      | No       | Called after a reset. |

**FormItem props**

| Prop            | Type         | Required | Default     | Description |
| --------------- | ------------ | -------- | ----------- | ----------- |
| `children`      | Child component | Yes   | —           | Must contain exactly one direct supported form control. |
| `name`          | `string`     | Yes      | —           | Nonempty field name, unique within the form. |
| `rules`         | `FormRule[]` | No       | `[]`        | Validation rules evaluated in order. |
| `errorY`        | `number`     | No       | control height + 4 | Error text's vertical position relative to the item; its horizontal position is `0`. |
| `errorColor`    | `string`     | No       | `'#d93025'` | Error text color. |
| `errorFontSize` | `number`     | No       | `12`        | Error text font size. |

**FormRule properties**

| Property    | Type                                                                    | Description |
| ----------- | ----------------------------------------------------------------------- | ----------- |
| `required`  | `boolean`                                                               | When `true`, whitespace-only strings, empty arrays, and `false` fail validation; `0` is not empty. |
| `minLength` | `number`                                                                | Minimum length for nonempty strings or arrays. |
| `maxLength` | `number`                                                                | Maximum length for nonempty strings or arrays. |
| `pattern`   | `RegExp`                                                                | Pattern that a nonempty string must match. |
| `validator` | `(value: FormValue, values: Readonly<FormValues>) => string \| undefined \| Promise<string \| undefined>` | Synchronous or asynchronous validation; return an error string to fail, or `undefined` or an empty string to pass. |
| `message`   | `string`                                                                | Overrides the rule's default or custom validation error message. |

- `initialValues` supplies initial field values; otherwise the control's `value` / `defaultValue` (or `checked` / `defaultChecked` for Switch) or its default is used. Form owns these values, but the control's original `onChange` still fires.
- Rules run in order; validators may return a Promise, and rejections appear as `Validation failed: ...`. Required treats whitespace-only strings, empty arrays and `false` as empty. Length applies to strings and arrays; patterns apply to strings.
- Text inputs validate on blur, other controls when their keyboard focus leaves, and all fields on submit. After the first submit, edits revalidate the form. Submission waits for async validation; stale results after edits, reset or unmount are ignored. Errors default to 4 pixels below the control; reserve room for errors and upload lists or override `errorY`.
- `onValuesChange(values)` fires for field edits. A reset button restores the current `initialValues` / control defaults, clears errors and calls `onReset()`. Removed fields are omitted from submission.
- All four adapters export `Form`, `FormItem`, and their types. Angular uses `<canvas-form>` and `<canvas-form-item>` with `(formSubmit)`, `(formInvalid)`, `(valuesChange)`, and `(formReset)` events.

Create a controller with `createFormController()` from the framework entry point and pass it as `controller`. Once mounted, use `controller.getValues()`, `controller.getFieldValue('email')`, or `controller.setFieldValue('email', 'a@example.com')`. Setting a field fires `onValuesChange` and revalidates after a submit, but does not fire the control's `onChange`; arrays returned by the getters are copies. Unknown fields, invalid types, use while unmounted, and sharing a controller between mounted forms throw errors. Angular uses `[controller]`.

### `<Grid>`

Places children in order into fixed-size cells, wrapping to the next row once a row fills the specified column count. `Grid` does not draw a background; it is a layout container and can use transform props like `Group`.

| Prop         | Type                          | Required | Default | Description                                                                                                                                                                                                             |
| ------------ | ----------------------------- | -------: | ------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `columns`    | `number`                      |      Yes |       — | Columns per row; must be a positive integer.                                                                                                                                                                            |
| `width`      | `number`                      |       No |       — | Total Grid width. Required when `cellWidth` is not passed; distributed evenly across columns after subtracting inter-column gaps. Can be omitted when `cellWidth` is set — width is then derived from the column count. |
| `height`     | `number`                      |       No |       — | Fixed visible height. Overflow is clipped and a scrollbar appears; wheel scrolling works inside the Grid.                                                                                                               |
| `cellWidth`  | `number`                      |       No |       — | Fixed logical cell width; takes precedence over `width` auto-distribution. Must be positive.                                                                                                                            |
| `cellHeight` | `number`                      |      Yes |       — | Logical cell height; must be positive.                                                                                                                                                                                  |
| `gap`        | `number`                      |       No |     `0` | Equal row and column spacing; must not be negative.                                                                                                                                                                     |
| `virtual`    | `boolean`                     |       No | `false` | Mount only items near the viewport; requires `height`.                                                                                                                                                                  |
| `onScroll`   | `(scrollTop: number) => void` |       No |       — | Scroll position change callback, in logical pixels.                                                                                                                                                                     |

Direct children keep their own `x` and `y`, plus the offset of the cell they fall into. When `cellWidth` is not passed, columns are equal-width: `(width - gap * (columns - 1)) / columns`. A child's own size is not automatically stretched.

Every child is also handed the box of the cell it occupies: a `<Text>` that declares neither `width` nor `maxLines` wraps to the cell width and stops with an ellipsis once the lines no longer fit `cellHeight`. A `<GridItem>` passes its span-expanded area down to the controls it groups. Declaring either prop overrides the cell box, so a node can stay deliberately narrower than its cell.

```tsx
<Grid columns={3} cellWidth={100} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

To split the total width evenly across columns, omit `cellWidth`:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

Vue and Svelte use the same prop names; Angular uses `<canvas-grid [columns]="3" [width]="316" [cellHeight]="50" [gap]="8">` and imports `Grid` from the corresponding module.

Once a Grid has a `height`, content beyond the visible area is scrollable via the mouse wheel and children are clipped inside the fixed height:

```tsx
<Grid columns={1} width={280} height={180} cellHeight={44} gap={4}>
    {items.map((item) => (
        <GridItem key={item.id}>
            <Text text={item.label} />
        </GridItem>
    ))}
</Grid>
```

For large data sets, use `<Grid ... height={180} virtual>` (Angular: `[virtual]="true"`). Only items within the viewport and approximately one row above and below it are mounted; the window updates as you scroll, and row and column spans still affect layout. Offscreen items are unmounted, so store uncontrolled input and other state externally using controlled values and stable keys. Visibility is based on the cell area, not overflow caused by drawing, rotation, or scaling. Initial layout and framework child creation still process all supplied items.

Where possible, unchanged static virtual grids reuse their drawing when other components repaint. Scrolling, content changes, and theme changes invalidate it. Grids containing videos, images, `CustomDraw`, or `CanvasView` are drawn normally to keep dynamic content current. In React, memoize the whole Grid element with `useMemo` to avoid recreating and compiling its children when unrelated state changes; include the data and all values affecting the list in the dependency array:

```tsx
const grid = useMemo(
    () => (
        <Grid columns={1} width={280} height={180} cellHeight={44} virtual>
            {items.map((item) => (
                <GridItem key={item.id}>
                    <Text text={item.label} />
                </GridItem>
            ))}
        </Grid>
    ),
    [items],
);
```

### `<GridItem>`

`GridItem` is a grouping/layout node inside a Grid and does not draw anything itself. It can contain multiple controls, positioning them together as one grid entry; children inside the group still use their own sizes and local coordinates. Placing ordinary controls directly under `Grid` also works — they each occupy one cell by default.

| Prop                                         | Type     | Default | Description                                                                   |
| -------------------------------------------- | -------- | ------: | ----------------------------------------------------------------------------- |
| `columnSpan`                                 | `number` |     `1` | Number of columns to span; a positive integer not exceeding Grid's `columns`. |
| `rowSpan`                                    | `number` |     `1` | Number of rows to span; positive integer.                                     |
| `backgroundColor`                            | `string` |       — | Draws a grid-item background covering its spanned cells.                      |
| `x` / `y`                                    | `number` |     `0` | Offset from the cell's origin.                                                |
| `rotation` / `scaleX` / `scaleY` / `visible` | —        |       — | Same transform and visibility props as `Group`.                               |

Grid places items row by row, skipping cells already occupied by spanning items:

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <GridItem columnSpan={2}>
        <Rect width={180} height={40} color="#f5f8fc" />
        <Text x={8} y={8} text="Group spanning two columns" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

Vue and Svelte use the same `<GridItem>`; Angular uses `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>` and imports `GridItem` from the corresponding module.

### `<Image>`

`Image`, `Text`, and `Icon` accept an optional `onClick: () => void`. Only nodes with a click listener participate in hit testing; the clickable area is the component's bounding box. Angular uses `(click)`; Vue uses `@click`; React and Svelte use `onClick`.

Loads an image from `src` and draws it into the Canvas at the specified size. `objectFit` supports `contain` (default), `cover`, `fill`, `none`, and `scale-down`; `onError(error)` fires on load failure. Angular uses the `(imageError)` event binding for the error callback.

| Prop               | Type                                                       | Required | Default     | Description                         |
| ------------------ | ---------------------------------------------------------- | -------: | ----------- | ----------------------------------- |
| `src`              | `string`                                                   |      Yes | —           | Image URL.                          |
| `width` / `height` | `number`                                                   |      Yes | —           | Canvas logical size.                |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |       No | `"contain"` | Image scaling and cropping mode.    |
| `onError`          | `(error: Error) => void`                                   |       No | —           | Fires when the image fails to load. |
| `onClick`          | `() => void`                                               |       No | —           | Click callback.                     |

```tsx
<Image x={16} y={16} src="/avatar.png" width={96} height={96} objectFit="cover" />
```

Remote images draw correctly, but browser CORS rules still apply to Canvas export: if the image server does not authorize cross-origin reads, a Canvas containing that image may fail to export as PNG.

### `<Video>`

Loads a video from `src` and paints its frames into the Canvas through the engine's render loop — no extra animation loop is created. Every `<Video>` node owns a dedicated `<video>` element: nodes sharing the same `src` can still be played, paused and seeked independently, and the element is released automatically when the node leaves the scene. `objectFit` supports the same modes as `<Image>`. Set `controls` to draw the built-in controls bar — a play/pause toggle, a seekable progress track and the time text — and to make the bar's regions pointer-interactive.

| Prop                 | Type                                                       | Required | Default                    | Description                                                                                 |
| -------------------- | ---------------------------------------------------------- | -------: | -------------------------- | ------------------------------------------------------------------------------------------- |
| `src`                | `string`                                                   |      Yes | —                          | Video URL.                                                                                  |
| `width` / `height`   | `number`                                                   |       No | Video's native             | Canvas logical size; defaults to the video's intrinsic size.                                |
| `objectFit`          | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |       No | `"contain"`                | Video scaling and cropping mode, identical to `<Image>`.                                    |
| `autoplay`           | `boolean`                                                  |       No | `false`                    | Start playback automatically; browsers require `muted` for autoplay to succeed.             |
| `loop`               | `boolean`                                                  |       No | `false`                    | Restart from the beginning when playback ends.                                              |
| `muted`              | `boolean`                                                  |       No | `false`                    | Mute the audio track.                                                                       |
| `paused`             | `boolean`                                                  |       No | —                          | Declarative play/pause: `false` plays, `true` pauses; omitted leaves control to `autoplay`. |
| `currentTime`        | `number`                                                   |       No | —                          | Seek target in seconds; set it once to jump, not on every frame.                            |
| `controls`           | `boolean`                                                  |       No | `false`                    | Show the built-in controls bar and accept pointer input on its toggle and track.            |
| `controlsOnHover`    | `boolean`                                                  |       No | `false`                    | Show controls on hover; on touch devices, tap the video to show or hide them.                |
| `controlsBarColor`   | `string`                                                   |       No | `"rgba(0,0,0,0.55)"`       | Background of the controls bar.                                                             |
| `controlsColor`      | `string`                                                   |       No | `"#fff"`                   | Play/pause icon, played track, thumb and time text color.                                   |
| `controlsTrackColor` | `string`                                                   |       No | `"rgba(255,255,255,0.35)"` | Idle part of the seek track.                                                                |
| `onError`            | `(error: Error) => void`                                   |       No | —                          | Fires when the video fails to load.                                                         |
| `onTimeUpdate`       | `(currentTime: number, duration: number) => void`          |       No | —                          | Fires on playback progress, driven by the video's native `timeupdate` event.                |
| `onPausedChange`     | `(paused: boolean) => void`                                |       No | —                          | Fires when the user toggles playback through the controls bar.                              |
| `onSeek`             | `(currentTime: number) => void`                            |       No | —                          | Fires when the user seeks through the controls bar (press or drag on the track).            |

```tsx
<Video
    x={16}
    y={16}
    src="/clip.mp4"
    width={320}
    height={180}
    objectFit="cover"
    muted
    autoplay
    loop
    controls
    controlsOnHover
    onSeek={(currentTime) => console.log(currentTime)}
/>
```

During a seek, the previous frame stays visible until the target frame can be drawn. Seeking to unbuffered content may still require the browser to load data. When controlling `paused`, update its state in `onPausedChange` so the next update does not undo a controls-bar action.

The fullscreen button opens the current video in the browser's native fullscreen player. Native play, pause, and seek actions also trigger `onPausedChange` and `onSeek`. Native controls take precedence while fullscreen is active: `paused`, `autoplay`, and `currentTime` are not applied to the player until fullscreen exits. Fullscreen errors are reported through `onError`, or logged if no handler is provided.

Browser autoplay policies apply: without `muted`, playback only starts after a user gesture. Videos are first loaded with CORS; on failure, loading is retried without CORS, although the browser may still report the initial error in its console. A cross-origin video loaded without CORS can play, but drawing it taints the Canvas and prevents pixel reads and PNG export. For export, use a same-origin video or configure the video server to return an `Access-Control-Allow-Origin` header permitting the current site. Angular uses `<canvas-video>`, with `(videoError)`, `(timeUpdate)`, `(pausedChange)` and `(seek)` event bindings.

### `<Progress>`

Draws a non-interactive progress bar. `value` is clamped between `min` and `max`.

| Prop                                 | Type      |        Default | Description                                               |
| ------------------------------------ | --------- | -------------: | --------------------------------------------------------- |
| `value`                              | `number`  |       Required | Current progress value.                                   |
| `min` / `max`                        | `number`  |    `0` / `100` | Progress range.                                           |
| `width` / `height`                   | `number`  |   `200` / `12` | Track size.                                               |
| `color` / `trackColor` / `textColor` | `string`  |   Theme colors | Progress, track, and text colors; explicit props win.     |
| `borderRadius`                       | `number`  | Half of height | Corner radius.                                            |
| `showText`                           | `boolean` |        `false` | Whether to draw the percentage to the right of the track. |

### `<Carousel>` and `<CarouselItem>`

`Carousel` shows one `CarouselItem` at a time in child order, with optional autoplay, looping, prev/next arrows, and bottom indicator dots. Item content supports any Canvas UI component; when `activeIndex` is not passed explicitly, the carousel runs uncontrolled starting at index 0.

| Component      | Prop                                         | Type                      | Default                                                     | Description                                                                 |
| -------------- | -------------------------------------------- | ------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| `Carousel`     | `width` / `height`                           | `number`                  | Required                                                    | Viewport size; content overflowing the bounds is clipped.                   |
| `Carousel`     | `activeIndex`                                | `number`                  | —                                                           | Controlled current index; combine with `onChange` to update.                |
| `Carousel`     | `defaultActiveIndex`                         | `number`                  | `0`                                                         | Uncontrolled initial index.                                                 |
| `Carousel`     | `autoplay`                                   | `boolean`                 | `true`                                                      | Whether to auto-advance; disabled when there are fewer than two items.      |
| `Carousel`     | `interval`                                   | `number`                  | `3000`                                                      | Autoplay interval in ms; treated as a minimum of `250`.                     |
| `Carousel`     | `transitionDuration`                         | `number`                  | `450`                                                       | Horizontal slide transition duration in ms; set `0` to switch instantly.    |
| `Carousel`     | `loop`                                       | `boolean`                 | `true`                                                      | Whether to loop back to the first item at the end.                          |
| `Carousel`     | `showArrows` / `showDots`                    | `boolean`                 | `true`                                                      | Whether to show the prev/next arrows and bottom indicator dots.             |
| `Carousel`     | `backgroundColor`                            | `string`                  | `"transparent"`                                             | Viewport background color.                                                  |
| `Carousel`     | `arrowColor` / `dotColor` / `activeDotColor` | `string`                  | theme / `"#fff"` / `"rgba(255,255,255,0.65)"` / `"#1677ff"` | Arrow, inactive dot and active dot colors; the listed colors are fallbacks. |
| `Carousel`     | `onChange`                                   | `(index: number) => void` | —                                                           | Fires when the active index changes.                                        |
| `CarouselItem` | Children                                     | Canvas UI components      | —                                                           | Content shown for this slide.                                               |

```tsx
<Carousel width={320} height={180} interval={4000} onChange={setActiveIndex}>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-one.jpg" objectFit="cover" />
    </CarouselItem>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-two.jpg" objectFit="cover" />
    </CarouselItem>
</Carousel>
```

Angular uses `<canvas-carousel>` and `<canvas-carousel-item>`; controlled index changes use `(activeIndexChange)`.

### `<Tabs>` and `<TabItem>`

`Tabs` uses `TabItem` to declare tabs and their corresponding Canvas subtrees. The first `TabItem` is selected by default.

| Component | Prop                                                               | Type                                  | Description                                                                                             |
| --------- | ------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Tabs`    | `width` / `height`                                                 | `number`                              | Size of the tab container; required. Content is drawn below the header and clipped to the content area. |
| `Tabs`    | `activeKey` / `defaultActiveKey`                                   | `string`                              | Controlled selected key / uncontrolled initial key.                                                     |
| `Tabs`    | `headerHeight`                                                     | `number`                              | Header bar height; default `40`.                                                                        |
| `Tabs`    | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | Colors for the tab bar, text, active state, and indicator line.                                         |
| `Tabs`    | `onChange`                                                         | `(key: string) => void`               | Fires when the selected tab changes.                                                                    |
| `TabItem` | `id` / `title`                                                     | `string`                              | Unique identifier and label; required.                                                                  |
| `TabItem` | `disabled`                                                         | `boolean`                             | Disables clicking on this tab.                                                                          |
| `TabItem` | `size`                                                             | `{ width?: number; height?: number }` | Optional in the public type; currently does not determine the header or content area size.              |
| `TabItem` | Children                                                           | Canvas UI components                  | Canvas content for this tab.                                                                            |

```tsx
<Tabs width={320} height={180} defaultActiveKey="profile">
    <TabItem id="profile" title="Profile">
        <Text x={12} y={12} text="Profile content" />
    </TabItem>
    <TabItem id="settings" title="Settings">
        <Text x={12} y={12} text="Settings content" />
    </TabItem>
</Tabs>
```

Angular counterparts are `<canvas-tabs>` and `<canvas-tab-item>`; selection changes use `(activeKeyChange)`.

### `<Collapse>` and `<CollapseItem>`

Each `CollapseItem` header toggles its panel; children serve as panel content.

| Component      | Prop                                            | Type                       | Description                                                                                                         |
| -------------- | ----------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `Collapse`     | `width`                                         | `number`                   | Panel width; required.                                                                                              |
| `Collapse`     | `activeKeys` / `defaultActiveKeys`              | `string[]`                 | Controlled expanded items / uncontrolled initial expanded items.                                                    |
| `Collapse`     | `accordion`                                     | `boolean`                  | Default `false`; when `true` only one item can be expanded at a time.                                               |
| `Collapse`     | `headerHeight`                                  | `number`                   | Header bar height; default `40`.                                                                                    |
| `Collapse`     | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Default background, text, and border colors for all headers.                                                        |
| `Collapse`     | `onChange`                                      | `(keys: string[]) => void` | Fires when the expanded set changes.                                                                                |
| `CollapseItem` | `id` / `title`                                  | `string`                   | Unique panel identifier and title; required.                                                                        |
| `CollapseItem` | `height`                                        | `number`                   | Expanded content height. Defaults to the space its children need, never below `100`; an explicit value always wins. |
| `CollapseItem` | `disabled`                                      | `boolean`                  | Blocks expand/collapse.                                                                                             |
| `CollapseItem` | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Overrides the corresponding colors for this item's header.                                                          |

```tsx
<Collapse width={320} defaultActiveKeys={['details']} accordion>
    <CollapseItem id="details" title="Details" height={72}>
        <Text x={12} y={8} text="Panel content" />
    </CollapseItem>
    <CollapseItem id="more" title="More">
        <Text x={12} y={8} text="Another panel" />
    </CollapseItem>
</Collapse>
```

Angular counterparts are `<canvas-collapse>` and `<canvas-collapse-item>`; expansion changes use `(activeKeysChange)`.

### `<Dialog>`

The confirmation dialog overlays the Canvas centered by default, painting a mask, title, content area, and built-in Cancel/Confirm buttons. Only inputs in the topmost dialog are editable while it is open; background inputs are blocked and dialog inputs are clipped to the content area. Focus cycles within the dialog, Escape invokes `onCancel`, and closing restores the previous focus. The mask and focus restriction apply to this Canvas; applications must manage page content outside it.

| Prop                         | Type                 |             Default | Description                                              |
| ---------------------------- | -------------------- | ------------------: | -------------------------------------------------------- |
| `open`                       | `boolean`            |            Required | Whether the dialog is shown.                             |
| `width` / `height`           | `number`             |       `420` / `240` | Dialog size.                                             |
| `title`                      | `string`             |         `"Confirm"` | Title.                                                   |
| `confirmText` / `cancelText` | `string`             | `"OK"` / `"Cancel"` | Built-in button labels.                                  |
| `closeOnBackdrop`            | `boolean`            |              `true` | Whether clicking the mask triggers the cancel callback.  |
| `onConfirm` / `onCancel`     | `() => void`         |                   — | Confirm and cancel callbacks.                            |
| Children                     | Canvas UI components |                   — | Dialog content area; any Canvas UI component is allowed. |

```tsx
<Dialog
    open={open}
    title="Delete item?"
    onConfirm={() => {
        deleteItem();
        setOpen(false);
    }}
    onCancel={() => setOpen(false)}
>
    <Text width={340} text="This action cannot be undone." />
</Dialog>
```

Angular uses `<canvas-dialog>`, with the `open` input and `(confirm)` / `(cancel)` outputs.

### `<Rect>`

Draws a rectangle. Supports [Common Props](#common-props).

| Prop          | Type     |                 Default | Description                            |
| ------------- | -------- | ----------------------: | -------------------------------------- |
| `width`       | `number` |                   `100` | Width.                                 |
| `height`      | `number` |                    `40` | Height.                                |
| `color`       | `string` | theme / `"transparent"` | Fill color.                            |
| `radius`      | `number` |                     `0` | Corner radius.                         |
| `stroke`      | `string` |                       — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number` |                     `1` | Stroke width.                          |

### `<Circle>`

Draws a circle. Supports [Common Props](#common-props).

| Prop          | Type     |             Default | Description                            |
| ------------- | -------- | ------------------: | -------------------------------------- |
| `radius`      | `number` |                `10` | Circle radius.                         |
| `color`       | `string` | theme / `"#e74c3c"` | Fill color.                            |
| `stroke`      | `string` |                   — | Stroke color; omitted means no stroke. |
| `strokeWidth` | `number` |                 `1` | Stroke width.                          |

### `<Text>`

Draws single-line or auto-wrapped text. Pass content through `text`; `<Text>` does not accept children. Other non-container components also reject child components; `<Button>` accepts plain text children only. The node reports the box its rendered lines actually need, so containers such as `<CollapseItem>` can size themselves to it. Supports [Common Props](#common-props).

| Prop         | Type                 |          Default | Description                                                                                                                                                      |
| ------------ | -------------------- | ---------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`       | `string`             |                — | Text content.                                                                                                                                                    |
| `fontSize`   | `number`             |             `16` | Font size, in logical pixels.                                                                                                                                    |
| `width`      | `number`             |                — | Max line width; content wraps beyond it. Monospaced CJK characters also wrap based on measured width. Inside a `<Grid>`, defaults to the cell's width.           |
| `maxLines`   | `number`             |                — | Maximum lines to show; the last visible line is cut with an ellipsis. Inside a `<Grid>`, defaults to the lines that fit the cell; unlimited when neither is set. |
| `fontFamily` | `string`             |   `"sans-serif"` | Font family.                                                                                                                                                     |
| `color`      | `string`             | theme / `"#333"` | Font color.                                                                                                                                                      |
| `baseline`   | `CanvasTextBaseline` |          `"top"` | Canvas text baseline.                                                                                                                                            |
| `textAlign`  | `CanvasTextAlign`    |         `"left"` | Horizontal alignment within the text box; only `center` and `right` are special, other values render as `left`.                                                  |
| `onClick`    | `() => void`         |                — | Click callback.                                                                                                                                                  |

### `<Icon>`

Original vector icons with no dependency on icon fonts or external images. Supports [Common Props](#common-props).

| Prop          | Type                   |          Default | Description                                                                              |
| ------------- | ---------------------- | ---------------: | ---------------------------------------------------------------------------------------- |
| `name`        | `IconName`             |         Required | Icon name; see the list below.                                                           |
| `size`        | `number`               |             `24` | Icon width and height.                                                                   |
| `color`       | `string`               | theme / `"#333"` | Icon color; can be set via `--canvas-ui-icon-color`.                                     |
| `variant`     | `"outline" \| "solid"` |      `"outline"` | `outline` for stroked shapes; `solid` uses thicker strokes and fills the primary shapes. |
| `strokeWidth` | `number`               |              `2` | Outline stroke width; solid style uses at least `4`.                                     |
| `onClick`     | `() => void`           |                — | Click callback.                                                                          |

Supported: `home`, `house`, `building`, `apartment`, `store`, `mapPin`, `map`, `globe`, `compass`, `navigation`, `flag`, `mountain`, `tree`, `leaf`, `flower`, `sun`, `moon`, `cloud`, `rain`, `snow`, `fire`, `water`, `wind`, `car`, `bus`, `train`, `plane`, `bicycle`, `ship`, `rocket`, `truck`, `walk`, `phone`, `message`, `mail`, `bell`, `calendar`, `clock`, `alarm`, `camera`, `image`, `video`, `music`, `microphone`, `headphones`, `play`, `pause`, `stop`, `record`, `volume`, `wifi`, `bluetooth`, `battery`, `signal`, `power`, `monitor`, `laptop`, `tablet`, `keyboard`, `mouse`, `printer`, `folder`, `file`, `document`, `download`, `upload`, `share`, `link`, `search`, `settings`, `sliders`, `menu`, `close`, `check`, `plus`, `minus`, `edit`, `trash`, `copy`, `save`, `lock`, `unlock`, `key`, `user`, `users`, `heart`, `star`, `bookmark`, `cart`, `bag`, `gift`, `creditCard`, `wallet`, `chart`, `pieChart`, `barChart`, `analytics`, `shield`, `warning`, `info`, `help`, `question`, `tag`, `puzzle`, `code`, `database`, and `cloudDownload`.

```tsx
<Icon name="search" x={16} y={16} size={28} color="#1677ff" />
<Icon name="heart" x={56} y={16} variant="solid" color="#e74c3c" />
```

### `<Input>`

Single-line input. The control's appearance is painted onto the Canvas; a transparent HTML input handles keyboard, IME, and selection.

| Prop               | Type                               |             Default | Description                                                  |
| ------------------ | ---------------------------------- | ------------------: | ------------------------------------------------------------ |
| `width` / `height` | `number`                           |        `200` / `36` | Control size.                                                |
| `value`            | `string`                           |                   — | Controlled input value; pair with `onChange` to update.      |
| `defaultValue`     | `string`                           |                `""` | Uncontrolled initial value.                                  |
| `placeholder`      | `string`                           |                `""` | Placeholder text.                                            |
| `type`             | `"text" \| "password" \| "number"` |            `"text"` | Input type. Password content is shown as dots on the Canvas. |
| `fontSize`         | `number`                           |                `14` | Font size.                                                   |
| `fontFamily`       | `string`                           |      `"sans-serif"` | Font family.                                                 |
| `color`            | `string`                           |    theme / `"#333"` | Input text color.                                            |
| `bgColor`          | `string`                           |    theme / `"#fff"` | Background color.                                            |
| `borderColor`      | `string`                           | theme / `"#d9d9d9"` | Normal border color.                                         |
| `focusBorderColor` | `string`                           | theme / `"#1677ff"` | Focused border color.                                        |
| `borderRadius`     | `number`                           |                 `4` | Corner radius.                                               |
| `padding`          | `number`                           |                 `8` | Text padding.                                                |
| `disabled`         | `boolean`                          |             `false` | Disables input.                                              |
| `maxLength`        | `number`                           |                   — | Max character count; a non-negative integer takes effect.    |
| `onChange`         | `(value: string) => void`          |                   — | Fires when the input changes.                                |
| `onFocus`          | `() => void`                       |                   — | Fires when focused.                                          |
| `onBlur`           | `() => void`                       |                   — | Fires when blurred.                                          |

### `<Textarea>`

Multi-line text input; inherits value, size, style, and callback props from `<Input>`. Content scrolls inside the box with a visible scrollbar when overflowing; `type` is not supported. Additional prop:

| Prop   | Type     | Description                                                                                           |
| ------ | -------- | ----------------------------------------------------------------------------------------------------- |
| `rows` | `number` | Can express the expected number of lines; the actual rendered height is still controlled by `height`. |

```tsx
<Textarea
    width={300}
    height={120}
    value={notes}
    placeholder="Enter multi-line content"
    onChange={setNotes}
/>
```

### `<Upload>`

Draws a file-picker button. A built-in vector icon and the label are drawn together as one horizontally centered group. Clicking opens the browser's native file picker; this component does not upload to a server. Supports [Common Props](#common-props).

| Prop               | Type                      |                 Default | Description                                                                |
| ------------------ | ------------------------- | ----------------------: | -------------------------------------------------------------------------- |
| `width` / `height` | `number`                  |            `120` / `40` | Button size.                                                               |
| `text`             | `string`                  |         `"Choose File"` | Button label.                                                              |
| `icon`             | `IconName`                |              `"upload"` | Built-in icon drawn before the label; use any name from [`<Icon>`](#icon). |
| `iconSize`         | `number`                  | `round(fontSize × 1.1)` | Icon size.                                                                 |
| `accept`           | `string`                  |                       — | File type filter, e.g. `"image/*,.pdf"`.                                   |
| `multiple`         | `boolean`                 |                 `false` | Allow multi-selection.                                                     |
| `value` / `defaultValue` | `File[]`            |                    `[]` | Controlled file list / uncontrolled initial list. |
| `maxSize`          | `number`                  |                       — | Maximum size per file, in bytes. |
| `disabled`         | `boolean`                 |                 `false` | Disables file selection.                                                   |
| `backgroundColor`  | `string`                  |     theme / `"#1677ff"` | Button background color.                                                   |
| `textColor`        | `string`                  |        theme / `"#fff"` | Label and icon color.                                                      |
| `borderColor`      | `string`                  |                       — | Border color; omitted means no border.                                     |
| `borderRadius`     | `number`                  |                     `6` | Corner radius.                                                             |
| `fontSize`         | `number`                  |                    `15` | Label font size.                                                           |
| `onChange`         | `(files: File[]) => void` |                       — | Receives the complete list after selection or removal; canceled picks do not fire. |
| `onReject`         | `(files: UploadRejection[]) => void` |             — | Rejected files and their reasons (`type` or `size`). |

```tsx
<Upload accept="image/*" multiple onChange={(files) => console.log(files)} />
<Upload icon="cloud" text="Upload Photos" />
```

Files and removal buttons appear below the picker. Single selection replaces the file; multiple selection appends. `accept` and `maxSize` are checked locally; validate files on the server too. Angular uses `<canvas-upload>`, `(change)` and `(reject)`.

### `<Dropdown>`

Canvas-drawn dropdown select. Supports [Common Props](#common-props).

| Prop               | Type                              |             Default | Description                                                         |
| ------------------ | --------------------------------- | ------------------: | ------------------------------------------------------------------- |
| `width` / `height` | `number`                          |        `200` / `36` | Control size.                                                       |
| `options`          | `Array<string \| DropdownOption>` |            Required | Option list; string options use the same value for label and value. |
| `value`            | `string`                          |                   — | Controlled selected value.                                          |
| `defaultValue`     | `string`                          |                   — | Uncontrolled initial value.                                         |
| `placeholder`      | `string`                          |       `"Select..."` | Text shown when nothing is selected.                                |
| `disabled`         | `boolean`                         |             `false` | Disables interaction.                                               |
| `fontSize`         | `number`                          |                `14` | Font size.                                                          |
| `color`            | `string`                          |    theme / `"#333"` | Text color; the arrow fallback is `"#555"`.                         |
| `bgColor`          | `string`                          |    theme / `"#fff"` | Control background.                                                 |
| `borderColor`      | `string`                          | theme / `"#d9d9d9"` | Normal border color.                                                |
| `focusBorderColor` | `string`                          | theme / `"#1677ff"` | Opened border color.                                                |
| `borderRadius`     | `number`                          |                 `4` | Corner radius.                                                      |
| `onChange`         | `(value: string) => void`         |                   — | Selection change callback.                                          |

`DropdownOption` type:

| Prop       | Type      | Description                     |
| ---------- | --------- | ------------------------------- |
| `label`    | `string`  | Display text.                   |
| `value`    | `string`  | Option value.                   |
| `disabled` | `boolean` | Whether the option is disabled. |

```tsx
<Dropdown
    value={role}
    options={['Admin', { label: 'readOnly', value: 'reader', disabled: false }]}
    onChange={setRole}
/>
```

### `<DatePicker>`

Canvas-drawn date input; clicking opens the browser's native date picker.

| Prop                               | Type                      |                           Default | Description                                                    |
| ---------------------------------- | ------------------------- | --------------------------------: | -------------------------------------------------------------- |
| `width` / `height`                 | `number`                  |                      `200` / `36` | Control size.                                                  |
| `value`                            | `string`                  |                                 — | Controlled date value, format `YYYY-MM-DD`.                    |
| `defaultValue`                     | `string`                  |                              `""` | Uncontrolled initial date value.                               |
| `placeholder`                      | `string`                  |                   `"Select date"` | Text shown when nothing is selected.                           |
| `disabled`                         | `boolean`                 |                           `false` | Disables date selection.                                       |
| `fontSize`                         | `number`                  |                              `14` | Text font size.                                                |
| `color`                            | `string`                  |                  theme / `"#333"` | Date text color; icon fallback is `"#666"`.                    |
| `bgColor`                          | `string`                  |                  theme / `"#fff"` | Background color.                                              |
| `borderColor` / `focusBorderColor` | `string`                  | theme / `"#d9d9d9"` / `"#1677ff"` | Normal and focused border colors; listed colors are fallbacks. |
| `borderRadius`                     | `number`                  |                               `4` | Corner radius.                                                 |
| `onChange`                         | `(value: string) => void` |                                 — | Fires when the date changes.                                   |
| `onFocus` / `onBlur`               | `() => void`              |                                 — | Called when focus is gained / lost.                            |

### `<Radio>` and `<Checkbox>`

Both accept an `options` array; Radio is single-select and Checkbox is multi-select. String options use the same value for label and value; you may also pass `{ label, value, disabled }` objects.

| Prop                                                      | Type                                                                    |                                                    Default | Description                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------: | -------------------------------------------------------------------------------- |
| `options`                                                 | `Array<string \| ChoiceOption>`                                         |                                                   Required | Option list.                                                                     |
| `value`                                                   | Radio: `string`; Checkbox: `string[]`                                   |                                                          — | Controlled selected value.                                                       |
| `defaultValue`                                            | Radio: `string`; Checkbox: `string[]`                                   |                                                          — | Uncontrolled initial value.                                                      |
| `direction`                                               | `"horizontal" \| "vertical"`                                            |                                             `"horizontal"` | Option layout direction.                                                         |
| `width` / `height`                                        | `number`                                                                |                                                       Auto | Control size.                                                                    |
| `size`                                                    | `{ width?: number; height?: number }`                                   |                                                          — | Each dimension takes precedence over `width` / `height`.                         |
| `disabled`                                                | `boolean`                                                               |                                                    `false` | Disables the whole group.                                                        |
| `gap` / `optionHeight`                                    | `number`                                                                |                                                `12` / `28` | Spacing between options and option height.                                       |
| `fontSize`                                                | `number`                                                                |                                                       `14` | Option label font size.                                                          |
| `color` / `activeColor` / `disabledColor` / `borderColor` | `string`                                                                | theme / `"#333"` / `"#1677ff"` / `"#bfbfbf"` / `"#d9d9d9"` | Label, selected, disabled option and border colors; listed colors are fallbacks. |
| `onChange`                                                | Radio: `(value: string) => void`; Checkbox: `(value: string[]) => void` |                                                          — | Fires when the selection changes.                                                |

```tsx
<Radio options={['Small', 'Medium', 'Large']} value={size} onChange={setSize} />
<Checkbox options={['Email', 'SMS']} value={channels} onChange={setChannels} />
```

Angular uses `<canvas-date-picker>`, `<canvas-radio>`, and `<canvas-checkbox>`; date selection listens via `(valueChange)` or `(change)`, and Radio/Checkbox use `(change)`.

### `<Slider>`

Draggable slider. Supports [Common Props](#common-props).

| Prop               | Type                      |             Default | Description                    |
| ------------------ | ------------------------- | ------------------: | ------------------------------ |
| `width` / `height` | `number`                  |        `160` / `32` | Slider size.                   |
| `min` / `max`      | `number`                  |         `0` / `100` | Min and max values.            |
| `step`             | `number`                  |                 `1` | Step size.                     |
| `value`            | `number`                  |                   — | Controlled value.              |
| `defaultValue`     | `number`                  |               `min` | Uncontrolled initial value.    |
| `disabled`         | `boolean`                 |             `false` | Disables dragging.             |
| `trackColor`       | `string`                  | theme / `"#f0f0f0"` | Track color.                   |
| `activeColor`      | `string`                  | theme / `"#1677ff"` | Filled track and border color. |
| `thumbColor`       | `string`                  |    theme / `"#fff"` | Thumb color.                   |
| `onChange`         | `(value: number) => void` |                   — | Fires when the value changes.  |

### `<Switch>`

Toggle switch. Supports [Common Props](#common-props).

| Prop               | Type                         |             Default | Description                   |
| ------------------ | ---------------------------- | ------------------: | ----------------------------- |
| `width` / `height` | `number`                     |         `44` / `24` | Switch size.                  |
| `checked`          | `boolean`                    |                   — | Controlled checked state.     |
| `defaultChecked`   | `boolean`                    |             `false` | Uncontrolled initial state.   |
| `disabled`         | `boolean`                    |             `false` | Blocks toggling.              |
| `onColor`          | `string`                     | theme / `"#1677ff"` | Track color when on.          |
| `offColor`         | `string`                     | theme / `"#d9d9d9"` | Track color when off.         |
| `thumbColor`       | `string`                     |    theme / `"#fff"` | Thumb color.                  |
| `onChange`         | `(checked: boolean) => void` |                   — | Fires when the state changes. |

### `<Button>`

Canvas-drawn button. Supports [Common Props](#common-props).

| Prop               | Type               |             Default | Description                                                |
| ------------------ | ------------------ | ------------------: | ---------------------------------------------------------- |
| `width` / `height` | `number`           |        `120` / `40` | Button size.                                               |
| Children           | `string \| number` |                   — | Button label; can be replaced by `text`.                   |
| `text`             | `string`           |                   — | Button label; wins over `children` when both are provided. |
| `fontSize`         | `number`           |                `15` | Font size.                                                 |
| `fontColor`        | `string`           |    theme / `"#fff"` | Text color.                                                |
| `backgroundColor`  | `string`           | theme / `"#1677ff"` | Background color.                                          |
| `borderColor`      | `string`           |                   — | Stroke color.                                              |
| `borderRadius`     | `number`           |                 `6` | Corner radius.                                             |
| `disabled`         | `boolean`          |             `false` | Disables the button.                                       |
| `onClick`          | `() => void`       |                   — | Click callback.                                            |

## Image Export

Export the image through a `ref` provided by `CanvasHandle`:

```tsx
const canvasRef = useRef<CanvasHandle>(null);

// PNG Data URL — assign directly to img.src
const dataUrl = canvasRef.current?.toDataURL({
    type: 'image/png',
    width: 840,
    height: 600,
    pixelRatio: 2,
});

// JPEG Blob — create a download link or upload
const blob = await canvasRef.current?.toBlob({
    type: 'image/jpeg',
    quality: 0.9,
    pixelRatio: 2,
});

// Get the underlying HTMLCanvasElement
const canvasElement = canvasRef.current?.getCanvas();
```

`CanvasExportOptions`:

| Prop         | Type     |                       Default | Description                                                                                                      |
| ------------ | -------- | ----------------------------: | ---------------------------------------------------------------------------------------------------------------- |
| `width`      | `number` |  Current Canvas logical width | Logical export width.                                                                                            |
| `height`     | `number` | Current Canvas logical height | Logical export height.                                                                                           |
| `pixelRatio` | `number` |          Canvas's pixel ratio | Output pixels per logical pixel; the final bitmap size is roughly `width × pixelRatio` by `height × pixelRatio`. |
| `type`       | `string` |                 `"image/png"` | Image MIME type such as `image/png`, `image/jpeg`, `image/webp`. Unsupported formats fall back to PNG.           |
| `quality`    | `number` |               Browser default | Quality for lossy formats, range `0` to `1`; usually unused by PNG.                                              |

Short-form calls are still supported:

```tsx
canvasRef.current?.toDataURL('image/png');
const jpegBlob = await canvasRef.current?.toBlob('image/jpeg', 0.9);
```

Export size and pixel ratio must be positive numbers. If the scene contains a cross-origin image without server-side CORS authorization, `toDataURL()` throws an error explaining the reason and `toBlob()` rejects with the same error. Configure the image server to return an `Access-Control-Allow-Origin` header that permits the current site, or remove the image before exporting.

## File Structure

Paths below are relative to `src/canvas-ui/`.

| File                      | Purpose                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `react/`                  | React components and Canvas container adapter.                                                                      |
| `vue/`                    | Vue 3 components and Canvas container adapter.                                                                      |
| `svelte/`                 | Svelte 5+ adapter and template components.                                                                          |
| `angular/`                | Angular standalone Canvas component and scene directives.                                                           |
| `components/`             | Shared implementations, each with its own directory, entry, Props and drawing code, and optional interaction logic. |
| `components/types.ts`     | Aggregates public component Props types.                                                                            |
| `theme.css`               | Light and dark CSS theme variables for Canvas components.                                                           |
| `types.ts`                | Component Props, scene, Canvas, and input-bridge types.                                                             |
| `renderer.ts`             | Drawing registration, scene traversal, and Canvas rendering.                                                        |
| `scene.ts`                | Scene nodes and child reconciliation.                                                                               |
| `input-bridge.ts`         | Transparent HTML input bridge for Input and Textarea.                                                               |
| `engine.ts`               | Orchestrates scene updates, rendering, input, and interaction.                                                      |
| `engine/transform.ts`     | Pure matrix math.                                                                                                   |
| `engine/interaction.ts`   | Pointer and wheel interactions and state changes.                                                                   |
| `engine/layout.ts`        | Declarative tree preparation and layout.                                                                            |
| `engine/carousel.ts`      | Carousel state and animation timing.                                                                                |
| `engine/images.ts`        | Image subscription lifecycle.                                                                                       |
| `engine/text-controls.ts` | DOM input bridge synchronization.                                                                                   |
| `engine/events.ts`        | Public and CanvasView event dispatch.                                                                               |
| `engine/hit-test.ts`      | Coordinate resolution and hit testing.                                                                              |
| `engine/vnodes.ts`        | VNode tree and Grid layout helpers.                                                                                 |
| `engine/nodes.ts`         | SceneNode predicates and derived values.                                                                            |
| `engine/state.ts`         | Internal types, EngineCore interface, and EngineState container.                                                    |

For appearance changes, edit the drawing function in `components/<Component>/<component>.ts`; place component-specific interaction logic in `logic.ts` in the same directory. For shared layout, event, or export behavior, edit the relevant adapter, `engine.ts`, or `renderer.ts`.
