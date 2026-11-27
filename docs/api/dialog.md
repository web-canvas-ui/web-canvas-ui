---
layout: default
title: 'Dialog'
---

{% raw %}
# `<Dialog>`

The confirmation dialog overlays the Canvas centered by default, painting a mask, title, content area, and built-in Cancel/Confirm buttons. The mask and focus restriction apply to this Canvas; applications must manage page content outside it.

| Prop                         | Type                 |             Default | Description                                              |
| ---------------------------- | -------------------- | ------------------: | -------------------------------------------------------- |
| `open`                       | `boolean`            |            Required | Whether the dialog is shown.                             |
| `width` / `height`           | `number`             |       `420` / `240` | Dialog size.                                             |
| `title`                      | `string`             |         `"Confirm"` | Title.                                                   |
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
{% endraw %}
