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

小程序使用 `WCanvas.uvue` 承载预先声明的原生 `<canvas>`。用 `defineCanvasScene` 定义场景，
它会把 Vue Canvas 组件 VNode 转成 `WCanvas` 所需的引擎 `VNode[]`。不要在 `<WCanvas>` 内嵌套
Canvas 组件。

### 使用 h 函数（推荐）

```vue
<template>
    <WCanvas canvas-id="mini-demo" :width="320" :height="160" :nodes="scene" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Button, Group, Rect, Text } from '@web-canvas-ui/uniapp';
import { canvasH as h, defineCanvasScene } from '@web-canvas-ui/uniapp/apis';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';

const count = ref(0);
const scene = defineCanvasScene(() => [
    h(Rect, { key: 'background', width: 320, height: 160, color: '#f5f8fc', radius: 12 }),
    h(Group, { key: 'content', x: 16, y: 20 }, () => [
        h(Text, { key: 'count', text: `点击次数：${count.value}` }),
        h(Button, {
            key: 'button',
            y: 40,
            width: 160,
            text: '增加',
            onClick: () => count.value++,
        }),
    ]),
]);
</script>
```

---

### 使用原始节点数组

同一个场景也可以直接使用引擎节点。保留上面的模板，将 `<script setup>` 内容替换为：

```ts
import { computed, ref } from 'vue';
import type { VNode } from '@web-canvas-ui/uniapp';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';

const count = ref(0);
const scene = computed<VNode[]>(() => [
    {
        type: 'rect',
        key: 'background',
        props: { width: 320, height: 160, color: '#f5f8fc', radius: 12 },
        children: [],
    },
    {
        type: 'group',
        key: 'content',
        props: { x: 16, y: 20 },
        children: [
            {
                type: 'text',
                key: 'count',
                props: { text: `点击次数：${count.value}` },
                children: [],
            },
            {
                type: 'button',
                key: 'button',
                props: { y: 40, width: 160, text: '增加', onClick: () => count.value++ },
                children: [],
            },
        ],
    },
]);
```

### 使用说明

- `width`、`height` 和 `nodes` 为必填属性。
- 使用 `canvasH`（上例别名为 `h`）创建场景组件节点，容器的子组件放在默认插槽中。
  小程序不要从 `vue` 导入 `h`：其运行时可能将该名称用于内部字符串处理函数。
- `defineCanvasScene` 会在 computed 中执行回调并返回引擎 `VNode[]`；回调读取的响应式数据变化时会重新执行。
  `ref` 应在回调外创建，动态节点应提供稳定且唯一的 `key`。
- `canvas-id` 可省略；手动设置时，同一页面的每个画布须使用不同的 ID。
  可通过 `@ready`、`@frame` 和 `@event` 监听画布事件。
- 轮播和表单控制器从 `@web-canvas-ui/uniapp/apis` 导入。
- `WCanvas` 优先使用平台提供的 Canvas 2D `requestAnimationFrame` 安排逐帧重绘：
  微信小程序提供 `Canvas.requestAnimationFrame`，uni-app x 也提供平台逐帧动画 API；
  适配器会检查画布上下文、全局 `requestAnimationFrame`，两者都不可用时才退化为约 16ms 的定时器。
  取消帧时优先使用对应平台的 `cancelAnimationFrame`，没有该 API 时再清理定时器。
- 为 `WCanvas` 设置 `:touch-enabled="true"` 后，可拖动滑块、ScrollView、Grid、表格内容和轮播。
  Menu 触摸滚动及滚动条拖动也受同一开关控制。微信小程序在可拖动区域内拦截页面滑动，区域外仍可滚动页面。
- 输入、日期、文件选择和视频使用 uni-app 原生能力，具体支持情况请在目标小程序平台验证。
- App 和小程序的输入文字、光标及多行输入滚动条由原生输入框显示；Web 保留画布文字绘制，并同步浏览器输入框的选区和滚动。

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

以下 JSX 写法尚未验证小程序运行时兼容性；小程序请优先使用上面的 `canvasH`。
仅安装插件不代表目标平台支持 Vue 的运行时 VNode 创建。

在项目根目录安装 Vue JSX 插件：

```bash
npm install --save-dev @vitejs/plugin-vue-jsx@3.1.0
```

在 `vite.config.js` 中启用：

```js
import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';
import vueJsx from '@vitejs/plugin-vue-jsx';

export default defineConfig({
    plugins: [uni(), vueJsx()],
});
```

如果使用 JSX，请将场景定义写在 `.tsx` 文件中，导出后在 `.uvue` 中导入；组件、
`defineCanvasScene` 和 `ref` 的导入与上例相同。下面是替换上例 `scene` 定义的写法：

```tsx
const count = ref(0);
export const scene = defineCanvasScene(() => [
    <Rect key="background" width={320} height={160} color="#f5f8fc" radius={12} />,
    <Group key="content" x={16} y={20}>
        <Text key="count" text={`点击次数：${count.value}`} />
        <Button key="button" y={40} width={160} text="增加" onClick={() => count.value++} />
    </Group>,
]);
```

- Vue JSX 插件在构建时把 JSX 编译为 Vue VNode；`defineCanvasScene` 再转换为引擎节点。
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
