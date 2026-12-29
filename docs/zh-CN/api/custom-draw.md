---
layout: default
title: 'CustomDraw'
---

{% raw %}
# `<CustomDraw>`

当内置组件无法满足绘制需求时，使用 `CustomDraw` 提供 Canvas 2D 绘制回调。回调坐标原点为组件左上角，并可使用通用位置、旋转、缩放属性。

Web Worker 模式会在场景更新或调用 `requestRender()` 时执行回调并生成位图；导出使用当前画布，不会单独重新执行回调。回调依赖的外部数据变化时，请调用 `requestRender()` 并等待重绘。启用 Canvas 的 `staticCache` 后，尺寸和变换不变的位图更新可局部重绘；其他情况可能回退全画布重绘。

| 属性               | 类型                                                                                   | 必需 | 说明                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------- | ---: | --------------------------------------------------------------------------------------------------------- |
| `width` / `height` | `number`                                                                               |   是 | 自定义绘制区域尺寸，非负有限数值。                                                                        |
| `draw`             | `(context: CanvasRenderingContext2D, size: { width: number; height: number }) => void` |   是 | 在区域内执行同步绘制；`size` 提供对应宽高。                                                               |
| `onClick`          | `(event: CustomDrawClickEvent) => void`                                                |   否 | 点击回调；坐标 `x`/`y` 是组件局部坐标，`canvasX`/`canvasY` 是 Canvas 逻辑坐标，并提供尺寸和 `pointerId`。 |
| `hitTest`          | `(x: number, y: number, size: CustomDrawSize) => boolean`                              |   否 | 自定义图形命中测试；不传时使用整个宽高矩形。返回 `false` 时命中测试会继续检查下层组件。                   |

```tsx
import { Canvas, CustomDraw } from '@web-canvas-ui/react';

<Canvas width={320} height={180}>
    <CustomDraw
        x={20}
        y={20}
        width={160}
        height={100}
        hitTest={(x, y) => Math.abs(y - (x * 100) / 160) < 6}
        onClick={({ x, y }) => console.log('local position:', x, y)}
        draw={(ctx, { width, height }) => {
            ctx.strokeStyle = '#1668dc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.stroke();
        }}
    />
</Canvas>;
```

每次调用都会隔离 Canvas 绘图状态，回调设置的颜色、线宽、变换等不会污染其他组件。回调只能绘制，切记不要在其中更新 UI 状态或执行副作用；渲染器会将绘制错误记录到控制台并跳过该节点，继续绘制其他节点。
{% endraw %}
