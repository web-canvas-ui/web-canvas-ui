---
layout: default
title: 'Image export'
---

{% raw %}
# Image Export

Export through the Canvas instance's `toDataURL()` and `toBlob()` methods. `toDataURL()` returns a
data URI synchronously; `toBlob()` returns a `Promise<Blob>`. Support and options vary by adapter.

## Web: React, Vue, Svelte, and Angular

These four adapters share the same export options. Call them after the Canvas is mounted and its
first frame is rendered.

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
                Export image
            </button>
            {image && <img src={image} alt="Export result" />}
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

### Web export options

`toDataURL(options)` and `toBlob(options)` accept `CanvasExportOptions`:

| Prop         | Type     |                       Default | Description                                                                                                      |
| ------------ | -------- | ----------------------------: | ---------------------------------------------------------------------------------------------------------------- |
| `width`      | `number` |  Current Canvas logical width | Logical export width.                                                                                            |
| `height`     | `number` | Current Canvas logical height | Logical export height.                                                                                           |
| `pixelRatio` | `number` |          Canvas's pixel ratio | Output pixels per logical pixel; the final bitmap size is roughly `width × pixelRatio` by `height × pixelRatio`. |
| `type`       | `string` |                 `"image/png"` | Image MIME type such as `image/png`, `image/jpeg`, `image/webp`. Unsupported formats fall back to PNG.           |
| `quality`    | `number` |               Browser default | Quality for lossy formats, range `0` to `1`; usually unused by PNG.                                              |

Short forms `toDataURL(type, quality)` and `toBlob(type, quality)` are also supported, for example
`await canvasRef.current?.toBlob('image/jpeg', 0.9)`. `getCanvas()` returns the underlying
`HTMLCanvasElement`.

Export dimensions and pixel ratio must be positive. Export fails if a cross-origin image lacks CORS
authorization; configure the image server's `Access-Control-Allow-Origin` header or remove the image.

## uni-app x

Both `Canvas` and the mini-program `WCanvas` entry support export through a ref. This example uses
`WCanvas`; use the same ref methods with `Canvas` on other platforms.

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
    <button :disabled="!ready" @click="exportImage">Export image</button>
    <image v-if="image" :src="image" mode="aspectFit" />
</template>
```

- `toDataURL()` returns the native data URI. Passing `'image/png'` explicitly checks that the result
  is PNG; other formats and quality settings are not supported.
- `toBlob(type?, quality?)` also accepts `{ type, quality }`; supported formats depend on the
  platform. The [uni-app x compatibility table](https://doc.dcloud.net.cn/uni-app-x/api/create-canvas-context-async.html)
  lists `toBlob` as unsupported on Android and iOS. Missing native methods cause an error.
- The `width`, `height`, and `pixelRatio` options are unsupported. Exports read the current Canvas
  bitmap, excluding native input and video overlays, without waiting for pending redraws or resources.
- Calls before initialization or after unmount fail. On Android, `toDataURL` cannot be called in a
  page's `onLoad` or a component's `onMount` lifecycle.

## React Native

The React Native adapter does not currently support image export on iOS, Android, or React Native
Web. `toDataURL()` throws and `toBlob()` rejects; native overlays are not part of the Canvas bitmap.

{% endraw %}
