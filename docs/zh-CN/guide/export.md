---
layout: default
title: '图片导出'
---

{% raw %}
# 图片导出

各框架通过 Canvas 实例的 `toDataURL()` 和 `toBlob()` 导出图片。`toDataURL()` 同步返回
data URI，`toBlob()` 返回 `Promise<Blob>`；支持情况和参数限制因适配器而异。

## Web：React、Vue、Svelte 和 Angular

这四个适配器支持相同的导出选项。请在 Canvas 挂载并完成首次绘制后调用。

### React

```tsx
import { useRef, useState } from 'react';
import { Canvas, type CanvasHandle } from '@web-canvas-ui/react';

export function Example() {
    const canvasRef = useRef<CanvasHandle>(null);
    const [image, setImage] = useState('');
    const [ready, setReady] = useState(false);

    function exportImage() {
        if (!canvasRef.current) throw new Error('Canvas is not mounted.');
        setImage(canvasRef.current.toDataURL({ type: 'image/png', pixelRatio: 2 }));
    }

    return (
        <>
            <Canvas ref={canvasRef} width={420} height={300} onReady={() => setReady(true)} />
            <button disabled={!ready} onClick={exportImage}>
                导出图片
            </button>
            {image && <img src={image} alt="导出结果" />}
        </>
    );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Canvas, type CanvasHandle } from '@web-canvas-ui/vue';

const canvasRef = ref<CanvasHandle | null>(null);
function exportImage() {
    return canvasRef.value?.toDataURL({ type: 'image/png', pixelRatio: 2 });
}
</script>

<template>
    <Canvas ref="canvasRef" :width="420" :height="300" />
</template>
```

### Svelte

```svelte
<script lang="ts">
  import { Canvas, type CanvasHandle } from '@web-canvas-ui/svelte';

  let canvas = $state<CanvasHandle>();
  function exportImage() {
    return canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
  }
</script>

<Canvas bind:this={canvas} width={420} height={300} />
```

### Angular

```ts
import { Component, ViewChild } from '@angular/core';
import { Canvas } from '@web-canvas-ui/angular';

@Component({
    standalone: true,
    imports: [Canvas],
    template: '<canvas-ui #canvas="canvasUi" [width]="420" [height]="300"></canvas-ui>',
})
export class ExampleComponent {
    @ViewChild('canvas') canvas?: Canvas;

    exportImage() {
        return this.canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
    }
}
```

### Web 导出选项

`toDataURL(options)` 和 `toBlob(options)` 接受 `CanvasExportOptions`：

| 属性         | 类型     |               默认值 | 说明                                                                                         |
| ------------ | -------- | -------------------: | -------------------------------------------------------------------------------------------- |
| `width`      | `number` | 当前 Canvas 逻辑宽度 | 导出图逻辑宽度。                                                                             |
| `height`     | `number` | 当前 Canvas 逻辑高度 | 导出图逻辑高度。                                                                             |
| `pixelRatio` | `number` |      Canvas 的像素比 | 输出像素密度；最终位图尺寸约为 `width × pixelRatio` 乘 `height × pixelRatio`。               |
| `type`       | `string` |        `"image/png"` | 图片 MIME 类型，如 `image/png`、`image/jpeg`、`image/webp`。浏览器不支持的格式会回退到 PNG。 |
| `quality`    | `number` |         浏览器默认值 | 有损格式的质量，范围 `0` 到 `1`；PNG 通常不使用此参数。                                      |

也可使用 `toDataURL(type, quality)` 和 `toBlob(type, quality)` 简写，例如
`await canvasRef.current?.toBlob('image/jpeg', 0.9)`。`getCanvas()` 返回底层 `HTMLCanvasElement`。

导出尺寸和像素比必须为正数。若跨域图片未获图片服务器 CORS 授权，导出会失败；请配置
`Access-Control-Allow-Origin` 响应头或移除该图片。

## uni-app x

`Canvas` 和小程序入口 `WCanvas` 均可通过 ref 导出。以下以小程序的 `WCanvas` 为例；
其他平台使用 `Canvas` 时也采用相同的 ref 调用方式。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import WCanvas from '@web-canvas-ui/uniapp/WCanvas.uvue';
import type { UniAppCanvasHandle } from '@web-canvas-ui/uniapp';

const canvasRef = ref<UniAppCanvasHandle | null>(null);
const ready = ref(false);
const image = ref('');

function exportImage() {
    if (!canvasRef.value) throw new Error('Canvas is not initialized.');
    image.value = canvasRef.value.toDataURL();
}
</script>

<template>
    <WCanvas
        ref="canvasRef"
        canvas-id="export-demo"
        :width="320"
        :height="180"
        :nodes="[]"
        @ready="ready = true"
    />
    <button :disabled="!ready" @click="exportImage">导出图片</button>
    <image v-if="image" :src="image" mode="aspectFit" />
</template>
```

- `toDataURL()` 返回原生 data URI。可显式传入 `'image/png'`，若结果不是 PNG 则报错；
  不支持指定其他格式或质量。
- `toBlob(type?, quality?)` 也可传入 `{ type, quality }`，具体格式支持取决于平台。
  根据 [uni-app x 兼容性表](https://doc.dcloud.net.cn/uni-app-x/api/create-canvas-context-async.html)，
  Android 和 iOS 不支持 `toBlob`；缺少对应原生方法时会报错。
- 不支持 `width`、`height`、`pixelRatio` 选项。导出读取当前 Canvas 位图，不包含原生输入框、
  视频等覆盖层，也不会等待待绘制更新或远程资源加载。
- 初始化前及卸载后调用会失败。Android 的 `toDataURL` 不能在页面 `onLoad` 或组件
  `onMount` 生命周期中调用。

## React Native

React Native 适配器目前在 iOS、Android 和 React Native Web 均不支持图片导出。
`toDataURL()` 会抛出错误，`toBlob()` 会拒绝 Promise；原生覆盖层也不属于 Canvas 位图。

{% endraw %}
