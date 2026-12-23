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

该适配器使用 uni-app x Canvas 及原生输入/运行时 API。

`accessibility` 默认关闭。关闭时不提供自定义无障碍标签，也不创建专用无障碍控件；正常交互所需的原生输入、日期选择和触摸控件仍会保留，并可能具有平台自带的语义。

在 `.uvue` 页面中使用适配器组件：

```vue
<script setup lang="ts">
import { Canvas, Group, Rect, Text, Button } from '@web-canvas-ui/uniapp';
import { message } from '@web-canvas-ui/uniapp/apis';

function handleClick() {
    message.success('Canvas 按钮已点击');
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

上面的组件插槽写法不适用于小程序：小程序请使用下面的 `WCanvas.uvue` 入口。
Canvas 场景组件应从 `@web-canvas-ui/uniapp` 导入并放在它的 `<Canvas>` 中；不要在同一场景中混用
React、Vue、Svelte 或 Angular 入口的组件。`message` 等工具从 `@web-canvas-ui/uniapp/apis` 导入。

## 小程序入口：WCanvas

小程序使用 `WCanvas.uvue` 直接接收节点数组，不在 `<WCanvas>` 内嵌套组件。
安装包含此入口的 `@web-canvas-ui/uniapp` 版本后，在 `.uvue` 页面中使用：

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
        props: { x: 16, y: 20, text: `你好，${name.value || 'uni-app x'}！` },
        children: [],
    },
    {
        type: 'input',
        key: 'name',
        props: {
            x: 16,
            y: 60,
            width: 280,
            placeholder: '输入名称',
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
            text: `点击次数：${count.value}`,
            onClick: () => {
                count.value++;
            },
        },
        children: [],
    },
]);
</script>
```

- `width`、`height` 和 `nodes` 为必填属性；节点由 `type`、`key`、`props` 和 `children` 组成。
  组件属性与回调写在 `props` 中，子节点写在 `children` 中。
- 使用 `computed` 根据响应式状态生成节点数组；动态列表应提供稳定且唯一的节点 `key`。
- `canvas-id` 可省略；手动设置时，同一页面的每个画布须使用不同的 ID。
  可通过 `@ready`、`@frame` 和 `@event` 监听画布事件。
- 轮播和表单控制器从 `@web-canvas-ui/uniapp/apis` 导入。
- 为 `WCanvas` 设置 `:touch-enabled="true"` 后，可拖动 ScrollView、Grid、表格内容和轮播。
  Menu 原有触摸滚动及滚动条拖动不受此开关影响。微信小程序在可拖动区域内拦截页面滑动，区域外仍可滚动页面。
- 输入、日期、文件选择和视频使用 uni-app 原生能力，具体支持情况请在目标小程序平台验证。
- App 和小程序的输入文字、光标及多行输入滚动条由原生输入框显示；Web 保留画布文字绘制，并同步浏览器输入框的选区和滚动。

更多信息请参阅
[组件与 API 索引](../api/index.html) 和 [Canvas API](../api/canvas.html)。
{% endraw %}
