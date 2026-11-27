---
layout: default
title: '图片导出'
---

{% raw %}
# 图片导出

通过 `CanvasHandle` 提供的 `ref` 导出图像：

```tsx
const canvasRef = useRef<CanvasHandle>(null);

// PNG Data URL，适合直接设置到 img.src
const dataUrl = canvasRef.current?.toDataURL({
    type: 'image/png',
    width: 840,
    height: 600,
    pixelRatio: 2,
});

// JPEG Blob，可创建下载链接或上传
const blob = await canvasRef.current?.toBlob({
    type: 'image/jpeg',
    quality: 0.9,
    pixelRatio: 2,
});

// 获取底层 HTMLCanvasElement
const canvasElement = canvasRef.current?.getCanvas();
```

`CanvasExportOptions` 参数：

| 属性         | 类型     |               默认值 | 说明                                                                                         |
| ------------ | -------- | -------------------: | -------------------------------------------------------------------------------------------- |
| `width`      | `number` | 当前 Canvas 逻辑宽度 | 导出图逻辑宽度。                                                                             |
| `height`     | `number` | 当前 Canvas 逻辑高度 | 导出图逻辑高度。                                                                             |
| `pixelRatio` | `number` |      Canvas 的像素比 | 输出像素密度；最终位图尺寸约为 `width × pixelRatio` 乘 `height × pixelRatio`。               |
| `type`       | `string` |        `"image/png"` | 图片 MIME 类型，如 `image/png`、`image/jpeg`、`image/webp`。浏览器不支持的格式会回退到 PNG。 |
| `quality`    | `number` |         浏览器默认值 | 有损格式的质量，范围 `0` 到 `1`；PNG 通常不使用此参数。                                      |

兼容简写调用：

```tsx
canvasRef.current?.toDataURL('image/png');
const jpegBlob = await canvasRef.current?.toBlob('image/jpeg', 0.9);
```

导出尺寸和像素比必须为正数。若场景使用的跨域图片未获图片服务器 CORS 授权，`toDataURL()` 会抛出带有原因说明的错误，`toBlob()` 会以同样的错误拒绝 Promise。请配置图片服务器返回允许当前站点的 `Access-Control-Allow-Origin` 响应头，或移除该图片后再导出。
{% endraw %}
