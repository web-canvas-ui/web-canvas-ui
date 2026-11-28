---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

创建 Canvas 场景。尺寸为逻辑像素，实际位图会乘以像素比。

| 属性                                                | 类型                                                                          | 必需 |                                                           默认值 | 说明                                                                                                       |
| --------------------------------------------------- | ----------------------------------------------------------------------------- | ---: | ---------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                             | `number`                                                                      |   是 |                                                                — | Canvas 逻辑宽度。                                                                                          |
| `height`                                            | `number`                                                                      |   是 |                                                                — | Canvas 逻辑高度。                                                                                          |
| 像素比                                              | 自动                                                                          |    — | 自动读取 `window.devicePixelRatio`，且至少为 `1`；无需传入属性。 | Canvas 绘制分辨率比例。                                                                                    |
| `className`（React/Angular）/ `class`（Vue/Svelte） | `string`                                                                      |   否 |                                                                — | 外层容器的 CSS class。                                                                                     |
| `style`                                             | 对应框架的样式对象或字符串                                                    |   否 |                                                                — | 外层容器样式；容器的 `position`、`width`、`height` 由组件设置。                                            |
| `ariaLabel`                                         | `string`                                                                      |   否 |                                                       `"Canvas"` | Canvas 的无障碍标签。                                                                                      |
| `onFrame`                                           | `(time: number, context: CanvasFrameContext) => void`                         |   否 |                                                                — | 在每帧渲染前执行的回调；`time` 为动画帧时间戳，`context` 提供 `deltaTime` 与按 `key` 操作节点的方法。      |
| `onEvent`                                           | `(event: CanvasUIEvent) => void`                                              |   否 |                                                                — | Canvas 统一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子组件                                              | React children / Vue 默认 slot / Svelte children / Angular content projection |   否 |                                                                — | Canvas UI 组件树。                                                                                         |

`onFrame` 会在每帧渲染前执行，接收 `(time, context)`。其中 `context`（`CanvasFrameContext`）提供以下成员：

- `deltaTime`：距上一帧经过的毫秒数（首帧为 `0`，上限钳位为 `100` 毫秒）。
- `getNode(key)`：通过引擎内部索引以 $O(1)$ 复杂度按声明的 `key` 查找已挂载节点。
- `setNodeTransform(key, transform)` / `setNodeTransforms(updates)`：直接更新带 `key` 节点的变换属性（`x`、`y`、`rotation`、`scaleX`、`scaleY`、`visible`），无需触发框架重渲染；运行时覆写会在后续树协调时保留，直到被清除或节点卸载。
- `clearNodeTransform(key)`：释放节点的运行时变换覆写，使声明式 props 重新生效。
- `requestRender()`：标记场景为脏，确保本帧执行重绘。

```tsx
<Canvas
    width={420}
    height={220}
    onFrame={(_time, frame) => {
        const box = frame.getNode('box');
        const nextX = Number(box?.props.x ?? 0) + frame.deltaTime * 0.05;
        frame.setNodeTransform('box', { x: nextX });
    }}
>
    <Rect key="box" x={0} y={80} width={40} height={40} color="#3b82f6" />
</Canvas>
```

`onEvent` 事件包含 Canvas 逻辑坐标 `x`/`y`、命中的 `target`（组件 `type` 和用户 `key`；空白处为 `null`）以及命中组件局部坐标 `localX`/`localY`。`wheel` 事件另含 `deltaY`，指针事件另含 `pointerId`。统一的 `click` 只在同一目标按下并释放、移动距离不超过 8 个逻辑像素时触发一次；拖动或取消不会触发。各组件已有的 `onClick`、`onChange` 等回调仍照常执行，`onEvent` 适合处理跨组件的业务逻辑或统一埋点。

```tsx
<Canvas
    width={420}
    height={220}
    onEvent={(event) => {
        if (event.type === 'click' && event.target?.type === 'button') {
            console.log('button clicked:', event.target.key);
        }
    }}
>
    {/* canvas components */}
</Canvas>
```

`CanvasHandle` 还提供 `requestRender()`，用于在源 Canvas 更新后请求主Canvas重绘。
{% endraw %}
