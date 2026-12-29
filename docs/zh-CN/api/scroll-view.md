---
layout: default
title: 'ScrollView 滚动容器'
---

{% raw %}
# `<ScrollView>`

`ScrollView` 将子组件裁剪在固定视口内并支持纵向滚动。子组件继续使用相对于容器的 `x`、`y` 定位；容器不会自动排列它们。

`scrollTop` 可设置非负有限的逻辑像素偏移，首次挂载或属性值变化时跳转，并自动限制在可滚动范围内。跳转后仍可手动滚动，重复传入相同的值不会再次跳转。

设置正数 `scrollDuration` 可按指定毫秒数平滑滚动，默认 `0` 为瞬移。动画期间暂不响应手动滚动；若 `scrollTop` 再次变化，将从当前位置滚向新目标，单独修改时长不会重新触发。

Canvas 开启 `touchEnabled` 后，触摸按住滚动条滑块时滑块会以中心点瞬间放大为圆润按钮（空间允许时至少为 40 × 56 逻辑像素），可能超出滚动区域；松开或取消后立即恢复，滚动范围不变。

绘制边界可确定时，会跳过视口外的 Rect、Circle、Switch、不显示文字的 Progress 以及符合条件的 Group 子树。变换或嵌套的 ScrollView 使用保守的视口边界；自定义绘制、边界不确定或继承绘制特效时仍正常绘制。该优化不会卸载子组件，也不能替代 Grid 虚拟化。

滚动时，持续处于视口外的文本控件覆盖层会跳过详细裁剪和重复更新；重新进入视口时会同步。启用 `staticCache` 后，符合条件的滚动只重绘视口区域；全局变化和弹层等情况仍可能触发全画布重绘。所有子组件仍保持挂载，因此首次更新 Worker 时仍会传输完整子树。

```tsx
<ScrollView
    x={20}
    y={20}
    width={280}
    height={180}
    scrollTop={60}
    scrollDuration={600}
    onScroll={(top) => console.log(top)}
>
    <Text x={12} y={12} text="联系方式" />
    <Input x={12} y={60} placeholder="姓名" />
    <Input x={12} y={220} placeholder="邮箱" />
</ScrollView>
```

| 属性                      | 类型                             | 必需 | 说明                                          |
| ------------------------- | -------------------------------- | ---- | --------------------------------------------- |
| `width`                   | `number`                         | 是   | 视口宽度，单位为逻辑像素，必须是有限正数。    |
| `height`                  | `number`                         | 是   | 视口高度，单位为逻辑像素，必须是有限正数。    |
| `contentHeight`           | `number`                         | 否   | 覆盖自动计算的内容高度，必须是非负有限数。    |
| `scrollTop`               | `number`                         | 否   | 目标逻辑像素偏移，必须是非负有限数。          |
| `scrollDuration`          | `number`                         | 否   | 动画时长，单位毫秒，非负有限数，默认 `0`。    |
| `showScrollbar`           | `boolean`                        | 否   | 是否显示并允许拖动纵向滚动条，默认 `true`。   |
| `scrollbarWidth`          | `number`                         | 否   | 滚动条轨道宽度，单位逻辑像素，默认 `6`。      |
| `scrollbarThumbMinHeight` | `number`                         | 否   | 滚动条滑块最小高度，单位逻辑像素，默认 `18`。 |
| `scrollbarTrackColor`     | `string \| CanvasLinearGradient` | 否   | 滚动条轨道颜色或渐变，默认使用当前主题。      |
| `scrollbarThumbColor`     | `string \| CanvasLinearGradient` | 否   | 滚动条滑块颜色或渐变，默认使用当前主题。      |
| `scrollbarRadius`         | `number`                         | 否   | 轨道和滑块圆角，默认 `3`。                    |
| `scrollbarThumbInset`     | `number`                         | 否   | 滑块水平内缩，默认 `1`。                      |
| `onScroll`                | `(scrollTop: number) => void`    | 否   | 用户滚动导致偏移变化时调用，单位为逻辑像素。  |
| `children`                | 子组件                           | 否   | 使用内容坐标定位的 Canvas 组件。              |

不设置 `contentHeight` 时，引擎在布局后测量可见子组件的最下边界，包括嵌套分组、组件自身尺寸、旋转和缩放。例如未变换的子组件 `y={300}`、高度为 `40`，底边就是 `340`；视口高度为 `200` 时可滚动 `140`。嵌套裁剪容器只计算它的视口，不计算其视口外内容。动态布局变化后会重新测量。

渐变颜色使用可序列化的 Canvas 渐变描述：

```tsx
scrollbarThumbColor={{
    type: 'linear',
    direction: 'vertical',
    stops: [
        { offset: 0, color: '#69b1ff' },
        { offset: 1, color: '#1677ff' },
    ],
}}
```

自动测量基于组件边界，不会检查实际绘制的像素。例如 `CustomDraw` 超出声明宽高的绘制无法自动测量，可用 `contentHeight` 手动覆盖。`y=0` 上方的内容会被裁剪，不能向上滚动到负坐标。手动高度会替代自动计算结果，请确保能包含需要显示的内容。

可使用鼠标滚轮、拖动滚动条滑块，或聚焦滚动控件后使用上下方向键。嵌套 ScrollView 到达边界时，滚轮会交给外层 ScrollView；如果该方向没有可滚动的容器，滚轮可继续滚动页面。触屏可拖动滚动条，但暂不支持在内容区域滑动。子组件始终保持挂载；该组件不提供虚拟滚动，大量等高列表可考虑 [Grid 虚拟化](grid.html)。

Vue 使用 `<ScrollView :width="280" :height="180" :content-height="400">`。Angular 导入 `ScrollView`，使用 `<canvas-scroll-view [width]="280" [height]="180" [contentHeight]="400">`，滚动回调使用 `[onScroll]`。Svelte 从对应框架入口导入 `ScrollView`。

React Native 使用原生滚动视口、独立的 WebGPU 画布和可拖动的滚动条。滚动条渐变使用 React Native 的实验性背景图支持。弹层会被视口裁剪，内容也不包含在父 Canvas 导出中。自动内容高度基于 RN 场景未变换的边界，边界不足时请指定 `contentHeight`。内容过高时受设备 WebGPU 纹理尺寸上限限制。
{% endraw %}
