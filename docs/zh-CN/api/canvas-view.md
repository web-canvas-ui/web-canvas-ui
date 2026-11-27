---
layout: default
title: 'CanvasView'
---

{% raw %}
# `<CanvasView>`

将第三方或其他模块创建的同页面 `HTMLCanvasElement` 画面绘制到当前 Canvas 中。只嵌入像素画面，不会把源 Canvas 的 DOM 或事件处理器带入当前 Canvas。

| 属性               | 类型                                      | 必需 |      默认值 | 说明                                                                                                                        |
| ------------------ | ----------------------------------------- | ---: | ----------: | --------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `HTMLCanvasElement`                       |   是 |           — | 要显示的源 Canvas 实例。                                                                                                    |
| `width` / `height` | `number`                                  |   是 |           — | 在当前 Canvas 中占用的逻辑尺寸。                                                                                            |
| `fit`              | `'contain' \| 'cover' \| 'fill'`          |   否 | `'contain'` | 保持比例完整显示、保持比例裁剪填满，或拉伸填满。                                                                            |
| `onPointerEvent`   | `(event: CanvasViewPointerEvent) => void` |   否 |           — | 提供映射后的 `pointerdown`、`pointermove`、`pointerup`、`pointercancel` 和 `click` 事件；不会自动向源 Canvas 派发合成事件。 |

```tsx
import { Canvas, CanvasView } from '@web-canvas-ui/react';

<Canvas ref={canvasRef} width={640} height={360}>
    <CanvasView
        x={20}
        y={20}
        source={thirdPartyCanvas}
        width={320}
        height={180}
        fit="contain"
        onPointerEvent={(event) => {
            thirdPartyApi.handlePointer({
                type: event.type,
                x: event.sourceX,
                y: event.sourceY,
                pointerId: event.pointerId,
            });
        }}
    />
</Canvas>;

// 第三方 Canvas 更新画面后，通知主Canvas重新绘制：
canvasRef.current?.requestRender();
```

事件同时包含 `x`/`y`（CanvasView 局部逻辑坐标）、`sourceX`/`sourceY`（源 Canvas 位图像素坐标）、源画布尺寸、按钮状态、`pointerId`、`pointerType`、`pressure` 和 `isPrimary`。`contain` 留白区域不会命中；拖动期间事件继续报告源画布坐标，即使指针短暂移出组件范围。开发者可使用这些数据调用第三方库的交互 API。源 Canvas 不会自动通知主Canvas内容变化；源内容更新后调用主Canvas的 `requestRender()`，也可在动画帧中更新源画布后调用。若源 Canvas 含有未获 CORS 授权的图片，主Canvas画布会被污染，导出同样会失败；Canvas 的跨域限制无法通过此组件绕过。
{% endraw %}
