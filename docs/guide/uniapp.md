---
layout: default
title: 'uni-app x quick start'
---

{% raw %}
# Quick Start (uni-app x)

Install the UniApp X adapter in your uni-app x project:

```bash
npm install @web-canvas-ui/uniapp
```

The adapter uses the uni-app x Canvas and native input/runtime APIs.

`accessibility` defaults to `false`. When disabled, the adapter does not provide custom accessibility labels or create accessibility-only controls. Native input, date picker, and touch controls needed for normal interaction remain present and may retain their platform-native semantics.

Use the adapter components in a `.uvue` page:

```vue
<script setup lang="ts">
import { Canvas, Group, Rect, Text, Button } from '@web-canvas-ui/uniapp';
import { message } from '@web-canvas-ui/uniapp/apis';

function handleClick() {
    message.success('Canvas button clicked');
}
</script>

<template>
    <Canvas :width="320" :height="180">
        <Group :x="20" :y="20">
            <Rect :width="280" :height="140" color="#f5f8fc" :radius="12" />
            <Text :x="16" :y="16" :font-size="20" text="uni-app x Canvas" />
            <Button
                :x="16"
                :y="70"
                :width="160"
                :height="36"
                background-color="#3478f6"
                font-color="#fff"
                @click="handleClick"
            >
                Tap me
            </Button>
        </Group>
    </Canvas>
</template>
```

The component-slot example above is not supported on mini programs. Use the `WCanvas.uvue` entry
below for mini programs.
Keep Canvas scene components from `@web-canvas-ui/uniapp` inside its `<Canvas>` component; do not
mix components from the React, Vue, Svelte, or Angular entries into the same scene. For package
utilities such as `message`, import from `@web-canvas-ui/uniapp/apis`; this adapter uses the shared
Message overlay rendered by the first mounted Canvas.

## Mini program entry: WCanvas

Mini programs use `WCanvas.uvue` as the host for the native `<canvas>`. Define the scene with
`defineCanvasScene`; it converts Vue Canvas component VNodes or raw node descriptions to the engine
`VNode[]` expected by `WCanvas`. Do not nest Canvas components inside `WCanvas`.

### Using h (recommended)

```vue
<template>
    <WCanvas canvas-id="mini-demo" :width="320" :height="160" :nodes="scene" />
</template>

<script setup lang="ts">
import { h, ref } from 'vue';
import { Button, Group } from '@web-canvas-ui/uniapp';
import { defineCanvasScene } from '@web-canvas-ui/uniapp/apis';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';

const count = ref(0);
const scene = defineCanvasScene(() =>
    h(Group, { key: 'content', x: 16, y: 20 }, () =>
        h(Button, {
            key: 'button',
            width: 160,
            height: 36,
            text: `Clicks: ${count.value}`,
            onClick: () => count.value++,
        }),
    ),
);
</script>
```

You can also return a raw node object directly from `defineCanvasScene`, using the same structure as
a custom table-cell renderer:

```ts
import { defineCanvasScene } from '@web-canvas-ui/uniapp/apis';

const row = { key: 'a' };
const scene = defineCanvasScene(() => ({
    type: 'group',
    key: 'actions',
    props: { x: 8, y: 4 },
    children: [
        {
            type: 'button',
            key: 'edit',
            props: {
                width: 64,
                height: 32,
                text: `Edit ${row.key}`,
                onClick: () => console.log(row),
            },
        },
    ],
}));
```

### Usage notes

- Import `h` from `vue` and return a single Vue VNode from the `defineCanvasScene` callback. This is
  like rendering a custom component in a table cell; the root does not need to be wrapped in an
  array. Put container children in the default slot.
- Raw engine nodes may also be returned directly; `key`, `props`, and `children` are optional.
- `defineCanvasScene` runs the callback in a computed ref and returns engine `VNode[]`; it reruns when
  reactive values read in the callback change. Create refs outside that callback and give dynamic
  nodes stable, unique keys.
- `canvas-id` is optional; when supplied, use a different ID for each canvas on the page.
  Listen for canvas events with `@ready`, `@frame`, and `@event`.
- Import carousel and form controllers from `@web-canvas-ui/uniapp/apis`.
- `WCanvas` frames use the Canvas 2D `requestAnimationFrame` API when the platform provides it.
  WeChat Mini Programs provide `Canvas.requestAnimationFrame`; uni-app x uses its platform
  `requestAnimationFrame` support where available. The adapter also checks global
  `requestAnimationFrame` and falls back to a 16ms frame timer only when neither API is available.
  Frame cancellation follows the matching `cancelAnimationFrame` API or timer fallback.
- Set `:touch-enabled="true"` on `WCanvas` to drag sliders, ScrollView, Grid, table content and carousels.
  Menu touch scrolling and scrollbar dragging are controlled by the same switch. In WeChat, page scrolling
  is blocked within draggable regions and remains available outside them.
- Input, date, file selection, and video use uni-app native APIs; verify support on each target
  mini program platform.
- On App and mini programs, native input controls render their own text, caret, and textarea scrollbar. Web keeps
  Canvas text rendering and synchronizes selection and scrolling with the browser input.

### Mini-program canvas size limits

- `WCanvas` takes positive `width` and `height` values in display pixels. It sizes the drawing buffer
  using the device pixel ratio (DPR): `round(width × DPR)` × `round(height × DPR)`. For example,
  `320 × 160` at DPR 3 produces a `960 × 480` pixel buffer.
- The [WeChat Canvas documentation](https://developers.weixin.qq.com/miniprogram/dev/component/canvas.html)
  lists a maximum of `1365 × 1365` for Canvas 2D and warns that excessive dimensions can crash
  Android. It does not specify whether this limit refers to display or DPR-scaled dimensions; check
  both and do not assume every device can safely reach it.
- Limits can differ by platform, device, and OS version. `WCanvas` does not automatically cap
  dimensions, reduce DPR, or split the canvas. Large buffers consume more memory and may fail to draw
  or crash; leave a safety margin and test on target devices.
- For long pages, use multiple smaller `WCanvas` instances or a fixed-size canvas viewport with
  components such as `ScrollView` and virtualized lists. Changing `width` or `height` resizes the
  buffer and requests a redraw.

### Using JSX

The JSX approach below has not been verified against the mini-program runtime. Prefer the Vue `h`
or raw node forms above for mini-program scenes.

For JSX, define and export the scene in a `.tsx` file and import it in the `.uvue` page. Import the
components and `defineCanvasScene` in the `.tsx` file:

```tsx
import { ref } from 'vue';
import { Button, Group, Rect, Text } from '@web-canvas-ui/uniapp';
import { defineCanvasScene } from '@web-canvas-ui/uniapp/apis';

const count = ref(0);
export const scene = defineCanvasScene(() => (
    <Group key="root">
        <Rect key="background" width={320} height={160} color="#f5f8fc" radius={12} />
        <Text key="count" x={16} y={20} text={`Clicks: ${count.value}`} />
        <Button
            key="button"
            x={16}
            y={60}
            width={160}
            height={36}
            text="Add"
            onClick={() => count.value++}
        />
    </Group>
));
```

- The JSX plugin compiles JSX into Vue VNodes; the scene helper converts those into engine nodes
  before `WCanvas` receives them. Keep the `<WCanvas>` host in the `.uvue` template.
- This exported scene and its state are shared by page instances using the module.
- Match the JSX plugin version to the project's uni-app/Vite toolchain and verify the mini-program
  build target. JSX here builds scene data; it does not replace the mini-program's native page
  template. See the [uni-app JSX guide](https://uniapp.dcloud.net.cn/tutorial/syntax-jsx.html).

### WeChat developer tools

WeChat developer tools simulate native components with Web components, so Canvas same-layer
rendering and layout may differ from a real device. In the simulator, the canvas and its container
may have inconsistent heights, causing page layout or touch hit-test offsets. Check the container
and canvas dimensions and verify such issues using a device preview. See WeChat's
[native component documentation](https://developers.weixin.qq.com/miniprogram/dev/component/native-component.html).

See the
[API index](../api/index.html) and the [Canvas API](../api/canvas.html).
{% endraw %}
