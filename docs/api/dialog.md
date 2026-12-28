---
layout: default
title: 'Dialog'
---

{% raw %}
# `<Dialog>`

The dialog overlays the Canvas centered by default, painting a mask, content area, and built-in Cancel/Confirm buttons. Set `title` to show a header. The mask and focus restriction apply to this Canvas; applications must manage page content outside it.

| Prop                         | Type                 |             Default | Description                                              |
| ---------------------------- | -------------------- | ------------------: | -------------------------------------------------------- |
| `open`                       | `boolean`            |            Required | Whether the dialog is shown.                             |
| `width` / `height`           | `number`             |       `420` / `240` | Dialog size.                                             |
| `backgroundColor`            | `string`             |      Theme / `#fff` | Dialog panel background color.                           |
| `borderColor`                | `string`             |   Theme / `#f0f0f0` | Dialog panel outline and divider color.                  |
| `footer`                     | `null`               |                   — | Set to `null` to hide the footer and built-in buttons.   |
| `hideCancelButton`           | `boolean`            |             `false` | Hide the Cancel button while keeping Confirm visible.    |
| `title`                      | `string \| null`     |              `null` | Title; set to a string to show the header.               |
| `confirmText` / `cancelText` | `string`             | `"OK"` / `"Cancel"` | Built-in button labels.                                  |
| `closeOnBackdrop`            | `boolean`            |              `true` | Whether clicking the mask triggers the cancel callback.  |
| `onConfirm` / `onCancel`     | `() => void`         |                   — | Confirm and cancel callbacks.                            |
| Children                     | Canvas UI components |                   — | Dialog content area; any Canvas UI component is allowed. |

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

Angular uses `<canvas-dialog>`, with the `open` input and `(confirm)` / `(cancel)` outputs.

React Native renders the mask and dialog chrome as native overlays, with a separate WebGPU canvas for the clipped content. The topmost open dialog blocks the rest of its Canvas; opening a nested dialog throws an error. Overlay content is not included in Canvas exports.
{% endraw %}
