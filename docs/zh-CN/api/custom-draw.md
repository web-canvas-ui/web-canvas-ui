---
layout: default
title: 'CustomDraw'
---

{% raw %}
# `<CustomDraw>`

当内置组件无法满足绘制需求时，使用 `CustomDraw` 提供 Canvas 2D 绘制回调。它会在每次场景重绘（包括图片导出）时执行；回调坐标原点为组件左上角，并可使用通用位置、旋转、缩放属性。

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
