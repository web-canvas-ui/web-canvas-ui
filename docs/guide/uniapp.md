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

Mini programs use `WCanvas.uvue` with a node array instead of nested components. Install a version
of `@web-canvas-ui/uniapp` that includes this entry, then use it in a `.uvue` page:

```vue
<template>
    <WCanvas canvas-id="mini-demo" :width="320" :height="220" :nodes="nodes" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';
import type { VNode } from '@web-canvas-ui/uniapp';

const name = ref('');
const count = ref(0);
const nodes = computed<VNode[]>(() => [
    {
        type: 'rect',
        key: 'background',
        props: { width: 320, height: 220, color: '#f5f8fc', radius: 12 },
        children: [],
    },
    {
        type: 'text',
        key: 'title',
        props: { x: 16, y: 20, text: `Hello, ${name.value || 'uni-app x'}!` },
        children: [],
    },
    {
        type: 'input',
        key: 'name',
        props: {
            x: 16,
            y: 60,
            width: 280,
            placeholder: 'Enter your name',
            value: name.value,
            onChange: (value: string) => {
                name.value = value;
            },
        },
        children: [],
    },
    {
        type: 'button',
        key: 'button',
        props: {
            x: 16,
            y: 120,
            width: 160,
            text: `Clicks: ${count.value}`,
            onClick: () => {
                count.value++;
            },
        },
        children: [],
    },
]);
</script>
```

- `width`, `height`, and `nodes` are required. Each node has `type`, `key`, `props`, and `children`;
  place component properties and callbacks in `props`, and nested nodes in `children`.
- Use `computed` to derive nodes from reactive state. Give dynamic list nodes stable, unique keys.
- `canvas-id` is optional; when supplied, use a different ID for each canvas on the page.
  Listen for canvas events with `@ready`, `@frame`, and `@event`.
- Import carousel and form controllers from `@web-canvas-ui/uniapp/apis`.
- Set `:touch-enabled="true"` on `WCanvas` to drag ScrollView, Grid, table content and carousels.
  Existing Menu touch scrolling and scrollbar dragging are unaffected. In WeChat, page scrolling
  is blocked within draggable regions and remains available outside them.
- Input, date, file selection, and video use uni-app native APIs; verify support on each target
  mini program platform.
- On App and mini programs, native input controls render their own text, caret, and textarea scrollbar. Web keeps
  Canvas text rendering and synchronizes selection and scrolling with the browser input.

See the
[API index](../api/index.html) and the [Canvas API](../api/canvas.html).
{% endraw %}
