---
layout: default
title: Alert 提示
---

{% raw %}
# `<Alert>`

在画布内显示提示信息。支持四种状态，可选关闭按钮。

```tsx
<Alert
    x={20}
    y={20}
    type="success"
    title="保存成功"
    description="修改已经保存。"
    closable
    closeLabel="关闭提示"
    onClose={() => console.log('已关闭')}
/>
```

| 属性          | 类型                                          | 默认值                | 说明                                 |
| ------------- | --------------------------------------------- | --------------------- | ------------------------------------ |
| `title`       | `string`                                      | 必需                  | 提示标题，超出宽度时省略。           |
| `description` | `string`                                      | —                     | 描述文本，自动换行；超出高度时省略。 |
| `type`        | `'info' \| 'success' \| 'warning' \| 'error'` | `'info'`              | 提示状态。                           |
| `width`       | `number`                                      | `320`                 | 宽度，须为正有限数。                 |
| `height`      | `number`                                      | `44`，有描述时为 `72` | 高度，须为正有限数。                 |
| `closable`    | `boolean`                                     | `false`               | 是否显示关闭按钮。                   |
| `closeLabel`  | `string`                                      | `'Close alert'`       | 关闭按钮的无障碍名称，可按语言设置。 |
| `onClose`     | `() => void`                                  | —                     | 关闭后调用。                         |

关闭后组件自动隐藏，普通更新不会重新显示；如需再次显示，请先移除并重新挂载，或更换 `key`。关闭按钮支持键盘操作。提示通过无障碍状态信息暴露；警告和错误使用更高优先级。

React Native 需启用 Canvas 的 `accessibility` 才会提供状态和关闭控件。实时播报取决于平台支持，请使用目标读屏器测试。

Vue 使用 `:closable="true"` 和 `close-label`；Angular 使用 `<canvas-alert>`，通过 `[onClose]` 或 `(close)` 接收关闭事件；Svelte 从对应适配器导入 `Alert`。

主题可通过 `--canvas-ui-alert-color` 和 `--canvas-ui-alert-{info,success,warning,error}-{background,border,icon}` 覆盖。
{% endraw %}
