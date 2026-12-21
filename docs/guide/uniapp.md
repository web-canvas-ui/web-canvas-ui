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

The adapter uses the uni-app x Canvas and native input/runtime APIs. Its rendering engine runs on
the main thread rather than using the web adapters' Worker and `OffscreenCanvas` path. Platform API
availability can differ; verify native targets separately.
Images use the owning `CanvasContext.createImage()` when available, falling back to the existing
image loader otherwise.

When the native date picker emits a cancel event, the selected date is cleared. Native video
overlays on non-Web platforms are muted by default; set `muted: false` to enable sound.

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

Keep Canvas scene components from `@web-canvas-ui/uniapp` inside its `<Canvas>` component; do not
mix components from the React, Vue, Svelte, or Angular entries into the same scene. For package
utilities such as `message`, import from `@web-canvas-ui/uniapp/apis`; this adapter uses the shared
Message overlay rendered by the first mounted Canvas. See the
[API index](../api/index.html) and the [Canvas API](../api/canvas.html).
{% endraw %}
