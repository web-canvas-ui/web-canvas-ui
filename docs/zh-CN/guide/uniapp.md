---
layout: default
title: 'uni-app x 快速开始'
---

{% raw %}
# 快速开始（uni-app x）

在 uni-app x 项目中安装适配器：

```bash
npm install @web-canvas-ui/uniapp
```

该适配器使用 uni-app x Canvas 及原生输入/运行时 API，渲染引擎在主线程运行，不使用 Web
适配器的 Worker 和 `OffscreenCanvas` 路径。不同平台的原生 API 支持可能不同，请分别验证目标平台。

在 `.uvue` 页面中使用适配器组件：

```vue
<script setup lang="ts">
import { Canvas, Group, Rect, Text, Button } from '@web-canvas-ui/uniapp';

function handleClick() {
    uni.showToast({ title: 'Canvas 按钮已点击', icon: 'none' });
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
                点击我
            </Button>
        </Group>
    </Canvas>
</template>
```

Canvas 场景组件应从 `@web-canvas-ui/uniapp` 导入并放在它的 `<Canvas>` 中；不要在同一场景中混用
React、Vue、Svelte 或 Angular 入口的组件。`message` 等工具从 `@web-canvas-ui/uniapp/apis`
导入；此适配器使用原生 `uni.showToast` API。更多信息请参阅[组件与 API 索引](../api/index.html)
和 [Canvas API](../api/canvas.html)。
{% endraw %}
