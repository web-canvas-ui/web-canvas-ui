---
layout: default
title: 'Dialog'
---

{% raw %}
# `<Dialog>`

对话框默认居中覆盖 Canvas，并绘制遮罩、内容区及内置取消/确认按钮。设置 `title` 可显示顶部标题栏。遮罩和焦点限制作用于当前 Canvas，应用仍需处理 Canvas 外部的页面内容。

| 属性                         | 类型             |              默认值 | 说明                                      |
| ---------------------------- | ---------------- | ------------------: | ----------------------------------------- |
| `open`                       | `boolean`        |                必需 | 是否显示对话框。                          |
| `width` / `height`           | `number`         |       `420` / `240` | 对话框尺寸。                              |
| `backgroundColor`            | `string`         |     主题色 / `#fff` | 对话框背景颜色。                          |
| `borderColor`                | `string`         |  主题色 / `#f0f0f0` | 对话框边框和分隔线颜色。                  |
| `footer`                     | `null`           |                   — | 设为 `null` 可隐藏底部区域和内置按钮。    |
| `hideCancelButton`           | `boolean`        |             `false` | 隐藏取消按钮，保留确认按钮。              |
| `title`                      | `string \| null` |              `null` | 标题；设置为字符串可显示顶部及标题。      |
| `confirmText` / `cancelText` | `string`         | `"OK"` / `"Cancel"` | 内置按钮文本。                            |
| `closeOnBackdrop`            | `boolean`        |              `true` | 点击遮罩是否触发取消回调。                |
| `onConfirm` / `onCancel`     | `() => void`     |                   — | 确认和取消回调。                          |
| 子组件                       | Canvas UI 组件   |                   — | 对话框内容区，可放置任意 Canvas UI 组件。 |

```tsx
<Dialog
    open={open}
    title="Delete item?"
    onConfirm={() => {
        deleteItem();
        setOpen(false);
    }}
    onCancel={() => setOpen(false)}
>
    <Text width={340} text="This action cannot be undone." />
</Dialog>
```

Angular 使用 `<canvas-dialog>`，对应 `open` 输入及 `(confirm)` / `(cancel)` 输出。

React Native 使用原生覆盖层显示遮罩和对话框框架，裁剪的内容区使用独立 WebGPU Canvas。最上层打开的对话框会阻挡当前 Canvas 的其他交互；打开嵌套对话框会报错。覆盖层内容不会包含在 Canvas 导出中。
{% endraw %}
