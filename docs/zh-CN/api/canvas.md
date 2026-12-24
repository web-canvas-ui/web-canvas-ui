---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

创建 Canvas 场景。尺寸为逻辑像素，实际位图会乘以像素比。

下文有关 Worker、`getCanvas()` 和 HTML 元素的说明适用于 React、Vue、Svelte 和 Angular 适配器。uni-app x 使用主线程上的原生 Canvas，句柄提供 `getContext()` 而非 `getCanvas()`；适配器专属 API 请参阅 [uni-app x 指南](../guide/uniapp.html)。

对于 Web 适配器，可见画布会移交给 Worker。`getCanvas()` 返回的 HTML 元素仍可用于事件和图像导出，但不能在主线程直接获取绘图上下文或修改位图尺寸。请通过 Canvas 的 `width`、`height` 属性调整尺寸；调整时会保留现有场景状态。

Web 适配器的 `staticCache` 可选择启用静态层缓存，其他子树变化时复用连续、未变化的顶层子树，默认关闭。保留的离屏层 RGBA 像素合计最多 32 MiB，不包括临时缓冲和 GPU 额外开销。仅支持由 Group、Rect、Circle、Text、Button、Switch、Slider、Progress、Input、Checkbox 和 Radio 组成的场景；其他场景回退普通绘制。尺寸、字体、主题变化及显式 `requestRender()` 会使缓存失效，导出始终使用普通绘制。外部代码修改 Canvas 上下文（尤其是裁剪区域）时不要启用此功能。合成时可能产生轻微像素取整差异。符合条件的纯绘制更新、轮播切换和 ScrollView 滚动仅清空并重绘受影响区域；不安全或全局变化仍重绘整张画布。

各适配器均可通过 `touchEnabled` 开启内容滚动和轮播的触摸拖动，默认关闭，原有触摸点击仍然可用。React Native 的原生 ScrollView 滚动不受此开关影响。React、Vue、Svelte、Angular 和 uni-app 的 Web 画布开启后，从画布上开始的浏览器页面拖动和双指缩放会被禁用（`touch-action: none`）；画布外的页面滚动不受影响。

Web 端的滑块、滚动条、菜单、下拉列表、GlassTabs 和视频进度条的触摸拖动也由此开关控制；关闭后仍可触摸点选和使用鼠标拖动。uni-app 原生端同样使用此开关控制触摸拖动，其他原有控件操作以及 React Native 控件操作不受影响。

uni-app 重绘调度优先使用目标平台 Canvas 2D 上下文提供的 `requestAnimationFrame`，包括微信小程序 Canvas 和 uni-app x 的逐帧动画能力；随后检查全局 `requestAnimationFrame`，只有两者都不可用时才退化为约 16ms 的定时器。

| 属性                                                          | 类型                                                                                       | 必需 |                                                                                                    默认值 | 说明                                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---: | --------------------------------------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                                       | `number`                                                                                   |   是 |                                                                                                         — | Canvas 逻辑宽度。                                                                                          |
| `height`                                                      | `number`                                                                                   |   是 |                                                                                                         — | Canvas 逻辑高度。                                                                                          |
| 像素比                                                        | 自动                                                                                       |    — | Web 读取 `window.devicePixelRatio`；uni-app x 读取 `uni.getDeviceInfo().devicePixelRatio`；无需传入属性。 | Canvas 绘制分辨率比例。                                                                                    |
| `className`（React/Angular）/ `class`（Vue/Svelte/uni-app x） | `string`                                                                                   |   否 |                                                                                                         — | 外层容器的 CSS class。                                                                                     |
| `style`                                                       | 对应框架的样式对象或字符串                                                                 |   否 |                                                                                                         — | 外层容器样式；容器的 `position`、`width`、`height` 由组件设置。                                            |
| `ariaLabel`                                                   | `string`                                                                                   |   否 |                                                                                                `"Canvas"` | Canvas 的无障碍标签。                                                                                      |
| `accessibility`                                               | `boolean`                                                                                  |   否 |                                                                                                   `false` | 为辅助技术创建 DOM 无障碍控件。                                                                            |
| `staticCache`                                                 | `boolean`                                                                                  |   否 |                                                                                                   `false` | 可选择在局部场景更新时缓存未变化的静态子树。                                                               |
| `touchEnabled`                                                | `boolean`                                                                                  |   否 |                                                                                                   `false` | 开启内容滚动和轮播的触摸拖动。                                                                             |
| `showGridGuides`                                              | `boolean`                                                                                  |   否 |                                                                                                   `false` | 仅开发环境：显示对齐网格和坐标刻度。                                                                       |
| `showComponentBounds`                                         | `boolean`                                                                                  |   否 |                                                                                                   `false` | 仅开发环境：显示组件边框和逻辑尺寸。                                                                       |
| `onReady`                                                     | `() => void`                                                                               |   否 |                                                                                                         — | Web 在 Worker 首次绘制后调用；uni-app x 在 Canvas 引擎初始化后调用。远程媒体可能仍在加载。                 |
| `onFrame`                                                     | `(time: number, context: CanvasFrameContext) => void`                                      |   否 |                                                                                                         — | 在每帧渲染前执行的回调；`time` 为动画帧时间戳，`context` 提供 `deltaTime` 与按 `key` 操作节点的方法。      |
| `onEvent`                                                     | `(event: CanvasUIEvent) => void`                                                           |   否 |                                                                                                         — | Canvas 统一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子组件                                                        | React children / Vue 与 uni-app x 默认 slot / Svelte children / Angular content projection |   否 |                                                                                                         — | Canvas UI 组件树。                                                                                         |

`showGridGuides` 控制对齐网格，`showComponentBounds` 控制组件边框及尺寸标注，两者可独立开启，仅在开发构建中生效（React Native 使用 `__DEV__`，Angular 使用 `isDevMode()`，其他适配器使用 `process.env.NODE_ENV === 'development'`）。辅助内容绘制在覆盖层而非 Canvas 上，不会进入 Canvas 导出图像。

`Tooltip` 和 `Popover` 外层没有自身尺寸，不显示边界；触发控件及 Canvas 绘制的浮层内容仍可显示边界。

React Native 编译时可能会展开 `Stack`、`Flex` 等布局容器，因此这些容器可能没有独立边框。

```tsx
<Canvas width={400} height={300} showGridGuides showComponentBounds>
    <Rect x={40} y={40} width={120} height={60} />
</Canvas>
```

Vue 和 uni-app x 使用 `:show-grid-guides="true"`、`:show-component-bounds="true"`；Angular 使用 `[showGridGuides]="true"`、`[showComponentBounds]="true"`。

触摸拖动在 React、React Native、Svelte 中使用 `touchEnabled`，Vue 和 uni-app x 使用 `:touch-enabled="true"`，Angular 使用 `[touchEnabled]="true"`。

场景树只接受 Canvas UI 组件，不接受普通宿主 DOM 或框架包装组件：

- React、React Native、Vue 和 uni-app x 会拒绝未注册为 Canvas UI 的包装组件。请使用函数、render 函数或 Fragment/数组直接返回多个 Canvas UI 组件。
- Svelte 和 Angular 应继续在同一个 Canvas作用域内封装，并只暴露 Canvas UI 组件或指令，不要把 DOM 节点混入场景树。
- 只负责准备状态或布局参数的框架组件可以放在 `<Canvas>` 外部；再根据组件返回的 props 构建最终 Canvas UI 树。

React 示例：

```tsx
function NameInputs() {
    return (
        <>
            <Input
                x={40}
                y={130}
                width={280}
                placeholder="请输入姓名"
                value="Ada"
            />
            <Button x={340} y={130} text="提交" />
        </>
    );
}

<Canvas width={480} height={220}>
    <Group x={16} y={16}>{NameInputs()}</Group>
</Canvas>
```

调用 `NameInputs()` 会在编译阶段展开其中的 Canvas UI 元素，因此这些元素仍属于同一棵场景树。不要在 React 或 React Native 的 `<Canvas>` 内写成 `<NameInputs />`。

Web 适配器的 `onReady` 在 Worker 完成 Canvas 场景的首次绘制后调用一次；uni-app x 则在 Canvas 引擎初始化后调用。远程图片和视频此时仍可能加载中。

React Native 支持以上属性。`onReady` 在首个 WebGPU 帧成功提交并呈现后调用一次；`className` 用于选择共享主题，而不应用 CSS。

React Native 的 `CustomDraw` 和 `CanvasView` 暂不支持 Canvas 2D 绘制。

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
