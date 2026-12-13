---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

创建 Canvas 场景。尺寸为逻辑像素，实际位图会乘以像素比。

下文有关 Worker、`getCanvas()` 和 HTML 元素的说明适用于 React、Vue、Svelte 和 Angular 适配器。uni-app x 使用主线程上的原生 Canvas，句柄提供 `getContext()` 而非 `getCanvas()`；适配器专属 API 请参阅 [uni-app x 指南](../guide/uniapp.html)。

对于 Web 适配器，可见画布会移交给 Worker。`getCanvas()` 返回的 HTML 元素仍可用于事件和图像导出，但不能在主线程直接获取绘图上下文或修改位图尺寸。请通过 Canvas 的 `width`、`height` 属性调整尺寸；调整时会保留现有场景状态。

引擎为命中测试维护空间索引：纯绘制变化可复用索引，少量叶节点的几何变化会增量更新，结构或更复杂的变化则按需重建。Canvas 不再根据位图视口跳过节点绘制，但位图尺寸外的像素仍然不可见。[ScrollView](scroll-view.html) 可在自己的视口内跳过部分已知边界的离屏内容。

Web 适配器的 `accessibility` 用于启用供辅助技术使用的 DOM 无障碍控件，默认关闭；uni-app x 使用原生无障碍元素。关闭时不会创建 Web 辅助控件；文本编辑所需的原生透明输入仍会保留。

Web 适配器的 `staticCache` 可选择启用静态层缓存，其他子树变化时复用连续、未变化的顶层子树，默认关闭。保留的离屏层 RGBA 像素合计最多 32 MiB，不包括临时缓冲和 GPU 额外开销。仅支持由 Group、Rect、Circle、Text、Button、Switch、Slider、Progress、Input、Checkbox 和 Radio 组成的场景；其他场景回退普通绘制。尺寸、字体、主题变化及显式 `requestRender()` 会使缓存失效，导出始终使用普通绘制。外部代码修改 Canvas 上下文（尤其是裁剪区域）时不要启用此功能。合成时可能产生轻微像素取整差异。符合条件的纯绘制更新、轮播切换和 ScrollView 滚动仅清空并重绘受影响区域；不安全或全局变化仍重绘整张画布。

Input、GlassInput、Textarea 和 InputNumber 的输入、聚焦及选区变化符合条件时可以局部重绘。弹层打开及其他不安全或全局变化仍会回退全画布重绘。

Menu 的悬停、选择、展开及滚动，以及符合条件的 Pagination 更新也可局部重绘。分页下拉弹层的打开或关闭需要全画布重绘；其他场景变化也可能导致全画布重绘。

| 属性                                                | 类型                                                                          | 必需 |                                                           默认值 | 说明                                                                                                       |
| --------------------------------------------------- | ----------------------------------------------------------------------------- | ---: | ---------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                             | `number`                                                                      |   是 |                                                                — | Canvas 逻辑宽度。                                                                                          |
| `height`                                            | `number`                                                                      |   是 |                                                                — | Canvas 逻辑高度。                                                                                          |
| 像素比                                              | 自动                                                                          |    — | Web 读取 `window.devicePixelRatio`；uni-app x 读取 `uni.getDeviceInfo().devicePixelRatio`；无需传入属性。 | Canvas 绘制分辨率比例。 |
| `className`（React/Angular）/ `class`（Vue/Svelte/uni-app x） | `string`                                                                  |   否 |                                                                — | 外层容器的 CSS class。                                                                                     |
| `style`                                             | 对应框架的样式对象或字符串                                                    |   否 |                                                                — | 外层容器样式；容器的 `position`、`width`、`height` 由组件设置。                                            |
| `ariaLabel`                                         | `string`                                                                      |   否 |                                                       `"Canvas"` | Canvas 的无障碍标签。                                                                                      |
| `accessibility`                                     | `boolean`                                                                     |   否 |                                                          `false` | 为辅助技术创建 DOM 无障碍控件。                                                                            |
| `staticCache`                                       | `boolean`                                                                     |   否 |                                                          `false` | 可选择在局部场景更新时缓存未变化的静态子树。                                                               |
| `onReady`                                           | `() => void`                                                                  |   否 |                                                                — | Web 在 Worker 首次绘制后调用；uni-app x 在 Canvas 引擎初始化后调用。远程媒体可能仍在加载。 |
| `onFrame`                                           | `(time: number, context: CanvasFrameContext) => void`                         |   否 |                                                                — | 在每帧渲染前执行的回调；`time` 为动画帧时间戳，`context` 提供 `deltaTime` 与按 `key` 操作节点的方法。      |
| `onEvent`                                           | `(event: CanvasUIEvent) => void`                                              |   否 |                                                                — | Canvas 统一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子组件                                              | React children / Vue 与 uni-app x 默认 slot / Svelte children / Angular content projection |   否 |                                                                — | Canvas UI 组件树。 |

Web 适配器的 `onReady` 在 Worker 完成 Canvas 场景的首次绘制后调用一次；uni-app x 则在 Canvas 引擎初始化后调用。远程图片和视频此时仍可能加载中。

React Native 支持以上属性。`onReady` 在首个 WebGPU 帧成功提交并呈现后调用一次；`className` 用于选择共享主题，而不应用 CSS。启用 `accessibility` 后，已实现交互的按钮、开关、滑块、单选框、多选框和 Alert 会向辅助技术提供控件；原生输入框和下拉框不受此开关影响。

React Native 的 `onFrame` 索引声明的带 key 组件，并通过 React 协调应用变换覆写；渲染指标统计 WebGPU 提交，不包含原生覆盖层。`onEvent` 报告所属 Canvas 的指针事件；单独原生 Canvas 层中的内容可能报告为容器或空目标，而不是具体子组件。滚轮事件在 React Native Web 上可用。WebGPU 图形使用公用的脏区机制重绘受影响区域，包括裁剪变化；原生文字、图片和控件使用独立覆盖层。启用 `staticCache` 后会复用未改变的 GPU 顶点区间；与 Web 适配器不同，不会创建离屏子树纹理。

复合组件的 WebGPU 图形也使用同一脏区机制。布局容器本身不独立绘制；滚动区域、变换层和对话框可能拥有各自的 Canvas，媒体与弹层使用原生覆盖层。首次绘制、显式重绘和影响范围足够大的变化可能重绘整张画布。React Native 的 `CustomDraw` 和 `CanvasView` 暂不支持 Canvas 2D 绘制。

React Native 的 Canvas ref 支持 `requestRender()`；`getCanvas()` 在 React Native Web 返回 WebGPU canvas 元素，在 iOS/Android 返回 `null`。由于原生覆盖层不在该位图内，暂不支持图片导出（`toDataURL` / `toBlob`），调用时会报错。

`onFrame` 会在每帧渲染前执行，接收 `(time, context)`。其中 `context`（`CanvasFrameContext`）提供以下成员：

- `deltaTime`：距上一帧经过的毫秒数（首帧为 `0`，上限钳位为 `100` 毫秒）。
- `renderStats`：最近一次完成的渲染指标，首次渲染前为 `null`。同一渲染器的 `renderId` 每次渲染递增，可跨回调比较以避免重复统计；耗时仅表示 Canvas 渲染，并非浏览器完整帧耗时。若两次回调之间发生多次渲染，只会报告最近一次。
- `getNode(key)`：通过引擎内部索引以 $O(1)$ 复杂度按声明的 `key` 查找已挂载节点。
- `setNodeTransform(key, transform)` / `setNodeTransforms(updates)`：更新带 `key` 节点的变换属性（`x`、`y`、`rotation`、`scaleX`、`scaleY`、`visible`）。Web 适配器无需触发框架重渲染；React Native 通过 React 协调更新。运行时覆写会在后续树协调时保留，直到被清除或节点卸载。变换仍可能需要全画布重绘。
- `clearNodeTransform(key)`：释放节点的运行时变换覆写，使声明式 props 重新生效。
- `requestRender()`：请求重绘场景。React Native 通过 React 协调安排重绘。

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
