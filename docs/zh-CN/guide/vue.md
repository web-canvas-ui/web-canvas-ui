---
layout: default
title: 'Vue 快速开始'
---

{% raw %}
# 快速开始（Vue 3 单文件组件）

Vue 适配器位于独立的 `@web-canvas-ui/vue` 入口。直接在 `.vue` 文件的模板中嵌套 Canvas UI 组件即可，不需要 TSX、JSX 插件或手动创建 Canvas 节点数组：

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
                导出图片
            </Button>
        </Group>
    </Canvas>
</template>
```

Vue 模板通过 `:value` 绑定响应式状态、通过 `@change` 更新；Canvas 组件会在 Vue 更新后同步场景。
{% endraw %}
