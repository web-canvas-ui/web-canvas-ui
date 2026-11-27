---
layout: default
title: 'Vue quick start'
---

{% raw %}
# Quick Start (Vue 3 Single-File Component)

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
                :padding="10"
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
{% endraw %}
