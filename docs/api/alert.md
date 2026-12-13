---
layout: default
title: Alert
---

{% raw %}
# `<Alert>`

Display an inline Canvas message in one of four states, with an optional close button.

```tsx
<Alert
    x={20}
    y={20}
    type="success"
    title="Saved"
    description="Your changes have been saved."
    closable
    onClose={() => console.log('Closed')}
/>
```

| Prop          | Type                                          | Default                          | Description                                                 |
| ------------- | --------------------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| `title`       | `string`                                      | required                         | Title, ellipsized when too wide.                            |
| `description` | `string`                                      | —                                | Wrapped description, ellipsized when it exceeds the height. |
| `type`        | `'info' \| 'success' \| 'warning' \| 'error'` | `'info'`                         | Message state.                                              |
| `width`       | `number`                                      | `320`                            | Positive finite width.                                      |
| `height`      | `number`                                      | `44`, or `72` with a description | Positive finite height.                                     |
| `closable`    | `boolean`                                     | `false`                          | Show the close button.                                      |
| `closeLabel`  | `string`                                      | `'Close alert'`                  | Accessible name of the close button.                        |
| `onClose`     | `() => void`                                  | —                                | Called after closing.                                       |

Closing hides the component automatically; ordinary updates do not reopen it. To show it again, unmount and remount it or change its `key`. The close button supports keyboard activation. Messages are exposed as accessible status information, with higher priority for warnings and errors.

On React Native, enable Canvas `accessibility` for the status and close controls. Live-region announcements depend on platform support; test with the target screen reader.

Vue uses `:closable="true"` and `close-label`; Angular uses `<canvas-alert>` with `[onClose]` or `(close)`; Svelte exports `Alert` from its adapter.

Customize the theme with `--canvas-ui-alert-color` and `--canvas-ui-alert-{info,success,warning,error}-{background,border,icon}`.
{% endraw %}
