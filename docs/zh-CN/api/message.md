---
layout: default
title: Message 全局消息
---

{% raw %}
# `message`

Web 适配器通过独立的固定定位 Canvas 在页面顶部显示临时消息，不依赖页面已有的 Canvas。uni-app x 则使用原生 Toast。

```tsx
import { message } from '@web-canvas-ui/react/apis';

message.success('保存成功');
const handle = message.warning('请检查输入', {
    duration: 0,
    closeLabel: '关闭消息',
    onClose: () => console.log('消息已关闭'),
});
handle.close();
```

React、Vue、Svelte、Angular 适配器通过 Canvas 浮层显示消息。uni-app x 从
`@web-canvas-ui/uniapp/apis` 导出 `message`，并使用原生 `uni.showToast` API。

| 方法                                 | 说明                           |
| ------------------------------------ | ------------------------------ |
| `message.info(content, options?)`    | 信息消息。                     |
| `message.success(content, options?)` | 成功消息。                     |
| `message.warning(content, options?)` | 警告消息（仅 Web 适配器支持）。 |
| `message.error(content, options?)`   | 错误消息。                     |
| `message.destroy()`                  | 关闭该适配器实例中的所有消息。 |

`content` 必须是非空字符串，在 Web 适配器中超出消息宽度时会省略。所有可用方法都会返回含
`close()` 的句柄。uni-app x 支持 `info`、`success` 和 `error`，不支持 `warning`、`closable`
或 `closeLabel`。

| `options`    | 类型         | 默认值            | 说明                                       |
| ------------ | ------------ | ----------------- | ------------------------------------------ |
| `duration`   | `number`     | `3`               | 自动关闭时间，单位秒；`0` 表示不自动关闭。 |
| `closable`   | `boolean`    | `true`            | 是否显示关闭按钮。                         |
| `closeLabel` | `string`     | `'Close message'` | 关闭按钮的无障碍名称。                     |
| `onClose`    | `() => void` | —                 | 自动、手动、替换或销毁导致关闭时调用一次。 |

多条消息纵向堆叠，页面空间不足时移除最早的消息；页面缩小时也会重新检查空间。除关闭按钮外，浮层不拦截页面指针事件。最后一条消息关闭后会移除浮层及相关资源。

Web 消息复用 Alert 的颜色变量，并从页面 `html` / `body` 继承主题；只设置在某个 Canvas 上的主题不会作用于页面级消息。可通过 `--canvas-ui-message-z-index` 调整层级（默认 `1000`）。Web 实现需要浏览器的 `document.body` 和 Canvas 2D，不应在服务端渲染期间调用。
{% endraw %}
