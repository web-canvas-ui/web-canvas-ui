---
layout: default
title: Message
---

{% raw %}
# `message`

Web adapters show temporary messages at the top of the page using an independent, fixed-position Canvas. No existing Canvas is required. Uni-app x uses a native toast instead.

```tsx
import { message } from '@web-canvas-ui/react/apis';

message.success('Saved');
const handle = message.warning('Check your input', {
    duration: 0,
    onClose: () => console.log('Closed'),
});
handle.close();
```

The React, Vue, Svelte, and Angular adapters use a Canvas overlay for messages. Uni-app x exports
`message` from `@web-canvas-ui/uniapp/apis` and uses the native `uni.showToast` API instead.

| Method                               | Description                                  |
| ------------------------------------ | -------------------------------------------- |
| `message.info(content, options?)`    | Informational message.                       |
| `message.success(content, options?)` | Success message.                             |
| `message.warning(content, options?)` | Warning message (web adapters only).        |
| `message.error(content, options?)`   | Error message.                               |
| `message.destroy()`                  | Close all messages in this adapter instance. |

`content` must be a non-empty string and is ellipsized when too wide in the web adapters. All
available methods return a handle with `close()`. Uni-app x supports `info`, `success`, and `error`;
it does not provide `warning`, `closable`, or `closeLabel`.

| `options`    | Type         | Default           | Description                                                            |
| ------------ | ------------ | ----------------- | ---------------------------------------------------------------------- |
| `duration`   | `number`     | `3`               | Time in seconds; `0` disables automatic dismissal.                     |
| `closable`   | `boolean`    | `true`            | Show the close button.                                                 |
| `closeLabel` | `string`     | `'Close message'` | Accessible name for the close button.                                  |
| `onClose`    | `() => void` | —                 | Called once on timeout, manual dismissal, replacement, or destruction. |

Messages stack vertically. When the viewport cannot fit them all, the oldest messages are removed; the stack is also checked after a resize. The overlay passes pointer events through except on close buttons. Closing the last message removes the overlay and releases its resources.

Web messages reuse the Alert color tokens and inherit the page's `html` / `body` theme, not a theme applied only to another Canvas. Set `--canvas-ui-message-z-index` to change the stacking level (default `1000`). The web implementation requires a browser `document.body` and Canvas 2D; do not call it during server-side rendering.
{% endraw %}
