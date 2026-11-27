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
| `onFrame`                                           | `(time: number) => void`                                                      |   否 |                                                                — | 每帧回调，`time` 是浏览器动画帧时间戳。                                                                    |
| `onEvent`                                           | `(event: CanvasUIEvent) => void`                                              |   否 |                                                                — | Canvas 统一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子组件                                              | React children / Vue 默认 slot / Svelte children / Angular content projection |   否 |                                                                — | Canvas UI 组件树。                                                                                         |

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
