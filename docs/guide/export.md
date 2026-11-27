---
layout: default
title: 'Image export'
---

{% raw %}
# Image Export

Export the image through a `ref` provided by `CanvasHandle`:

```tsx
const canvasRef = useRef<CanvasHandle>(null);

// PNG Data URL — assign directly to img.src
const dataUrl = canvasRef.current?.toDataURL({
    type: 'image/png',
    width: 840,
    height: 600,
    pixelRatio: 2,
});

// JPEG Blob — create a download link or upload
const blob = await canvasRef.current?.toBlob({
    type: 'image/jpeg',
    quality: 0.9,
    pixelRatio: 2,
});

// Get the underlying HTMLCanvasElement
const canvasElement = canvasRef.current?.getCanvas();
```

`CanvasExportOptions`:

| Prop         | Type     |                       Default | Description                                                                                                      |
| ------------ | -------- | ----------------------------: | ---------------------------------------------------------------------------------------------------------------- |
| `width`      | `number` |  Current Canvas logical width | Logical export width.                                                                                            |
| `height`     | `number` | Current Canvas logical height | Logical export height.                                                                                           |
| `pixelRatio` | `number` |          Canvas's pixel ratio | Output pixels per logical pixel; the final bitmap size is roughly `width × pixelRatio` by `height × pixelRatio`. |
| `type`       | `string` |                 `"image/png"` | Image MIME type such as `image/png`, `image/jpeg`, `image/webp`. Unsupported formats fall back to PNG.           |
| `quality`    | `number` |               Browser default | Quality for lossy formats, range `0` to `1`; usually unused by PNG.                                              |

Short-form calls are still supported:

```tsx
canvasRef.current?.toDataURL('image/png');
const jpegBlob = await canvasRef.current?.toBlob('image/jpeg', 0.9);
```

Export size and pixel ratio must be positive numbers. If the scene contains a cross-origin image without server-side CORS authorization, `toDataURL()` throws an error explaining the reason and `toBlob()` rejects with the same error. Configure the image server to return an `Access-Control-Allow-Origin` header that permits the current site, or remove the image before exporting.
{% endraw %}
