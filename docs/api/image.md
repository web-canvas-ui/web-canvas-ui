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

Worker rendering uses Canvas for same-origin or CORS-authorized images. If loading fails, it retries with a native image overlay without CORS; `onError` fires only if that retry also fails. The browser may still log the initial CORS failure. Carousel arrows and dots remain visible over overlay images. Overlay images are not included in Canvas exports, and their stacking and clipping can differ from other Canvas content.

React Native uses a native image overlay. Its stacking, clipping, and appearance through glass effects can differ from Canvas-drawn content.
{% endraw %}
