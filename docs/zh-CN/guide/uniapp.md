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
React、Vue、Svelte 或 Angular 入口的组件。

`Canvas` 和 `WCanvas` 的 ref 方法请参阅 [Canvas 文档](../api/canvas.html#canvas-ref)；
图片导出请参阅[图片导出指南](export.html#uni-app-x)。

## 小程序入口：WCanvas

小程序使用 `WCanvas.uvue` 承载预先声明的原生 `<canvas>`。可用 `defineCanvasScene` 将
组件节点转换成 `WCanvas` 所需的引擎 `VNode[]`，也可直接传入引擎节点数组，无需转换。
不要在 `<WCanvas>` 内嵌套 Canvas 组件。

### 使用 canvasH 函数（推荐）

```vue
<template>
    <WCanvas canvas-id="mini-demo" :width="320" :height="160" :nodes="scene" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Button, Group } from '@web-canvas-ui/uniapp';
import { canvasH as h, defineCanvasScene } from '@web-canvas-ui/uniapp/apis';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';

const count = ref(0);
const scene = defineCanvasScene(() =>
    h(Group, { key: 'content', x: 16, y: 20 }, () =>
        h(Button, {
            key: 'button',
            width: 160,
            height: 36,
            text: `点击次数：${count.value}`,
            onClick: () => count.value++,
        }),
    ),
);
</script>
```

回调也可以返回节点数组。例如，在上例中额外导入 `Text`，并将 `scene` 替换为：

```ts
import { Text } from '@web-canvas-ui/uniapp';

const scene = defineCanvasScene(() => [
    h(Text, { key: 'count', x: 16, y: 20, text: `点击次数：${count.value}` }),
    h(Button, {
        key: 'button',
        x: 16,
        y: 60,
        width: 160,
        text: '增加',
        onClick: () => count.value++,
    }),
]);
```

也可以直接向 `WCanvas` 的 `nodes` 传入引擎节点数组，**不需要 `defineCanvasScene`**。
例如，将上例的 `scene` 替换为：

```ts
import type { VNode } from '@web-canvas-ui/uniapp';

const row = { key: 'a' };
const scene: VNode[] = [
    {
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
                    text: `编辑 ${row.key}`,
                    onClick: () => console.log(row),
                },
                children: [],
            },
        ],
    },
];
```

如果节点依赖响应式数据，可用 `computed<VNode[]>(() => [...])` 创建数组并传给 `nodes`。

### 使用说明

- `width`、`height` 和 `nodes` 为必填属性。
- 从 `@web-canvas-ui/uniapp/apis` 导入 `canvasH`，并在 `defineCanvasScene` 回调中返回
  单个场景节点或节点数组。容器子节点支持函数或 `{ default: () => ... }` 默认插槽。
- 直接传入的引擎节点须包含 `type`、`key`、`props` 和 `children`；无子节点时使用 `children: []`。
- `defineCanvasScene` 会在 computed 中执行回调并返回引擎 `VNode[]`；回调读取的响应式数据变化时会重新执行。
  `ref` 应在回调外创建，动态节点应提供稳定且唯一的 `key`。
- `canvas-id` 可省略；手动设置时，同一页面的每个画布须使用不同的 ID。
- 为 `WCanvas` 设置 `:touch-enabled="true"` 后，可拖动滑块、ScrollView、Grid、表格内容和轮播等。
  微信小程序在可拖动区域内拦截页面滑动，区域外仍可滚动页面。
- 输入、日期、文件选择和视频使用 uni-app 原生能力。

### 小程序画布宽高限制

- `WCanvas` 的 `width`、`height` 是页面显示尺寸，单位为 `px`；请传入正数。组件会按设备像素比
  （DPR）设置实际绘图缓冲区：`round(width × DPR)` × `round(height × DPR)`。
  例如 `320 × 160`、DPR 为 3 时，缓冲区为 `960 × 480` 像素。
- [微信 Canvas 文档](https://developers.weixin.qq.com/miniprogram/dev/component/canvas.html)
  对 Canvas 2D 标注最大 `1365 × 1365`，并提示宽高过大可能导致 Android 崩溃。
  官方未明确该数值对应显示尺寸还是 DPR 缩放后的尺寸；请同时关注两者，不要将其视为所有设备均可达到的安全值。
- 其他小程序平台、设备和系统版本的限制可能不同。`WCanvas` 不会自动限制尺寸、降低 DPR 或拆分画布；
  过大的缓冲区会增加内存消耗，可能出现绘制失败或崩溃。请在目标平台及真机上验证，预留余量。
- 长页面不要依赖单个超大画布：可拆分为多个尺寸较小的 `WCanvas`，或使用固定大小的画布视口配合
  `ScrollView`、虚拟列表等组件展示内容。改变 `width` 或 `height` 时，组件会重新设置缓冲区并请求重绘。

### 使用 JSX

如果使用 JSX，请将场景定义写在 `.tsx` 文件中，导出后在 `.uvue` 中导入。
使用支持 `@jsx` 注解的 Vue JSX 插件，将这个文件的 Canvas 组件转换为 `canvasH` 调用：

```tsx
/** @jsx canvasH */
import { ref } from 'vue';
import { Button, Group, Rect, Text } from '@web-canvas-ui/uniapp';
import { canvasH, defineCanvasScene } from '@web-canvas-ui/uniapp/apis';

const count = ref(0);
export const scene = defineCanvasScene(() => (
    <Group key="root">
        <Rect key="background" width={320} height={160} color="#f5f8fc" radius={12} />
        <Text key="count" x={16} y={20} text={`点击次数：${count.value}`} />
        <Button
            key="button"
            x={16}
            y={60}
            width={160}
            height={36}
            text="增加"
            onClick={() => count.value++}
        />
    </Group>
));
```

- 上面的 `@jsx canvasH` 注解只影响当前文件，将 JSX 编译为场景节点；`defineCanvasScene` 再转换为引擎节点。
  `.uvue` 模板中仍只放 `<WCanvas>`，不会渲染嵌套 Canvas 组件。
- 这个导出的场景及其状态由使用该模块的页面实例共享。
- JSX 插件版本应与项目的 uni-app/Vite 工具链兼容；JSX 在这里仅用于生成场景数据，不替代小程序原生页面模板。
  请在目标小程序构建中验证，详见[uni-app JSX 文档](https://uniapp.dcloud.net.cn/tutorial/syntax-jsx.html)。

### 微信开发者工具注意事项

微信开发者工具使用 Web 组件模拟原生组件，Canvas 的同层渲染和布局表现可能与真机不同。
在模拟器中，画布与外层容器高度可能不一致，进而出现页面布局异常或点击命中区域偏移。
遇到这些问题时，请确认容器和画布尺寸，并使用真机预览验证。详见微信的
[原生组件说明](https://developers.weixin.qq.com/miniprogram/dev/component/native-component.html)。

更多信息请参阅
[组件与 API 索引](../api/index.html) 和 [Canvas API](../api/canvas.html)。
{% endraw %}
