---
layout: default
title: 'Image'
---

{% raw %}
# `<Image>`

Loads an image from `src` and draws it into the Canvas at the specified size. `objectFit` supports `contain` (default), `cover`, `fill`, `none`, and `scale-down`. `objectPosition.x` and `.y` are source-image pixel coordinates for the top-left corner of the visible crop; omit them to center the crop. They only affect axes where the image overflows the box. `onError(error)` fires on load failure. Angular uses the `(imageError)` event binding for the error callback.

| Prop               | Type                                                       | Required | Default     | Description                                                   |
| ------------------ | ---------------------------------------------------------- | -------: | ----------- | ------------------------------------------------------------- |
| `src`              | `string`                                                   |      Yes | —           | Image URL.                                                    |
| `width` / `height` | `number`                                                   |      Yes | —           | Canvas logical size.                                          |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |       No | `"contain"` | Image scaling and cropping mode.                              |
| `objectPosition`   | `{ x?: number; y?: number }`                               |       No | centered    | Source-pixel crop origin, measured from the image's top-left. |
| `onError`          | `(error: Error) => void`                                   |       No | —           | Fires when the image fails to load.                           |
| `onClick`          | `() => void`                                               |       No | —           | Click callback.                                               |

```tsx
<Image
    x={16}
    y={16}
    src="/avatar.png"
    width={100}
    height={100}
    objectFit="none"
    objectPosition={{ x: 50, y: 50 }}
/>
```

For example, with a 200×200 source and a 100×100 box, `objectFit="none"` and the default centered position show the middle 100×100 area, starting at source coordinate `(50, 50)`. Set `{ x: 0, y: 0 }` to show the top-left 100×100 area. For a 256×256 source in the same box, the centered crop starts at `(78, 78)`.

The live preview above displays every `objectFit` mode side by side.

`contain` shows the whole image, `cover` fills the box and crops overflow, `fill` stretches to the box, `none` keeps the source size and clips overflow, and `scale-down` uses the smaller of `none` and `contain`. With a source larger than the box, `scale-down` looks like `contain`; use a source smaller than the box to see that it does not enlarge it.

Vue and uni-app templates also accept `object-fit="cover"` and `:object-position="{ x: 0 }"`.

Worker rendering uses Canvas for same-origin or CORS-authorized images. If loading fails, it retries with a native image overlay without CORS; `onError` fires only if that retry also fails. The browser may still log the initial CORS failure. Carousel arrows and dots remain visible over overlay images. Overlay images are not included in Canvas exports, and their stacking and clipping can differ from other Canvas content.

React Native uses a native image overlay. Its stacking, clipping, and appearance through glass effects can differ from Canvas-drawn content.
{% endraw %}
