---
layout: default
title: Popover 交互浮层
---

{% raw %}
# `<Popover>` 和 `<PopoverContent>`

`Popover` 在浮层中显示可交互的 Canvas 子组件。先放一个触发控件，再放一个具有正有限宽高的 `PopoverContent`：

```tsx
<Popover x={20} y={40} trigger="click" onOpenChange={(open) => console.log(open)}>
    <Button text="编辑" />
    <PopoverContent width={240} height={120}>
        <Input x={12} y={12} width={216} placeholder="姓名" />
        <Button x={12} y={60} text="确认" />
    </PopoverContent>
</Popover>
```

| Popover 属性   | 类型                                     | 默认值     | 说明                                 |
| -------------- | ---------------------------------------- | ---------- | ------------------------------------ |
| `trigger`      | `'click' \| 'hover'`                     | `'click'`  | 点击切换，或悬停及聚焦时打开。       |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | 首选位置；靠近画布边缘时翻转或调整。 |
| `open`         | `boolean`                                | —          | 受控显示状态。                       |
| `defaultOpen`  | `boolean`                                | `false`    | 非受控初始显示状态。                 |
| `disabled`     | `boolean`                                | `false`    | 禁止打开。                           |
| `onOpenChange` | `(open: boolean) => void`                | —          | 请求改变显示状态时调用。             |
| `children`     | 触发控件和 PopoverContent                | 必需       | 一个触发控件，后接一个内容面板。     |

`PopoverContent` 必须设置 `width`、`height`，子组件坐标相对于面板，并裁剪在面板内。

| PopoverContent 属性 | 类型     | 默认值             | 说明           |
| ------------------- | -------- | ------------------ | -------------- |
| `backgroundColor`   | `string` | 主题色 / `#fff`    | 面板背景颜色。 |
| `borderColor`       | `string` | 主题色 / `#d9d9d9` | 面板边框颜色。 |

浮层可以超出 ScrollView，但不能超出 Canvas；面板比 Canvas 大时会被裁剪。触发控件移动或滚动时浮层跟随。点击外部或按 Esc 关闭；悬停模式下鼠标和焦点离开后也会关闭。受控 `open` 需要调用方在 `onOpenChange` 中自行更新。

Vue 使用 `:default-open`；Angular 使用 `<canvas-popover>` 和 `<canvas-popover-content>`，回调用 `[onOpenChange]` 或 `(openChange)`；Svelte 导出这两个组件。

React Native 在原生覆盖层内使用独立的 WebGPU 画布绘制面板，因此父 Canvas 导出不包含该面板。点击 Canvas 内的外部区域可关闭；网页端点击 Canvas 外部也可关闭。React Native ScrollView 内的弹层会被视口裁剪。
{% endraw %}
