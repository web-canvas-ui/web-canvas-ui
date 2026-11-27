---
layout: default
title: 'Image'
---

{% raw %}
# `<Image>`

Loads an image from `src` and draws it into the Canvas at the specified size. `objectFit` supports `contain` (default), `cover`, `fill`, `none`, and `scale-down`; `onError(error)` fires on load failure. Angular uses the `(imageError)` event binding for the error callback.

| Prop               | Type                                                       | Required | Default     | Description                         |
| ------------------ | ---------------------------------------------------------- | -------: | ----------- | ----------------------------------- |
| `src`              | `string`                                                   |      Yes | —           | Image URL.                          |
| `width` / `height` | `number`                                                   |      Yes | —           | Canvas logical size.                |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |       No | `"contain"` | Image scaling and cropping mode.    |
| `onError`          | `(error: Error) => void`                                   |       No | —           | Fires when the image fails to load. |
| `onClick`          | `() => void`                                               |       No | —           | Click callback.                     |

```tsx
<Image x={16} y={16} src="/avatar.png" width={96} height={96} objectFit="cover" />
```

Remote images draw correctly, but browser CORS rules still apply to Canvas export: if the image server does not authorize cross-origin reads, a Canvas containing that image may fail to export as PNG.
{% endraw %}
