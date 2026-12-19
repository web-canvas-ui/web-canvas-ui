---
layout: default
title: 'Image'
---

{% raw %}
# `<Image>`

从 `src` 加载图片并绘制到 Canvas 指定尺寸。`objectFit` 支持 `contain`（默认）、`cover`、`fill`、`none` 和 `scale-down`。`objectPosition.x/y` 表示原图中可视裁剪区域左上角的像素坐标；省略时居中裁剪。它只影响图片溢出组件区域、需要裁剪的方向。加载失败时调用 `onError(error)`。Angular 使用 `(imageError)` 事件绑定错误回调。

| 属性               | 类型                                                       | 必需 | 默认值      | 说明                                       |
| ------------------ | ---------------------------------------------------------- | ---: | ----------- | ------------------------------------------ |
| `src`              | `string`                                                   |   是 | —           | 图片 URL。                                 |
| `width` / `height` | `number`                                                   |   是 | —           | Canvas 逻辑尺寸。                          |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |   否 | `"contain"` | 图片缩放和裁剪方式。                       |
| `objectPosition`   | `{ x?: number; y?: number }`                               |   否 | 居中        | 原图像素裁剪起点，以原图左上角为坐标原点。 |
| `onError`          | `(error: Error) => void`                                   |   否 | —           | 图片加载失败回调。                         |
| `onClick`          | `() => void`                                               |   否 | —           | 点击回调。                                 |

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

例如，原图为 200×200、组件区域为 100×100 时，`objectFit="none"` 且位置默认居中会显示图片中间的 100×100 区域，裁剪起点为 `(50, 50)`；设置 `{ x: 0, y: 0 }` 则显示左上角的 100×100 区域。若原图为 256×256，同样的居中裁剪起点为 `(78, 78)`。

上方实时演示会并排展示每种 `objectFit` 模式。

`contain` 显示完整图片，`cover` 填满区域并裁剪溢出部分，`fill` 拉伸至区域尺寸，`none` 保持原尺寸并裁剪溢出部分，`scale-down` 取 `none` 和 `contain` 中较小的缩放结果。原图大于区域时，`scale-down` 与 `contain` 效果相同；使用小于区域的原图可看到它不会放大图片。

Vue 和 uni-app 模板也支持 `object-fit="cover"` 和 `:object-position="{ x: 0 }"`。

Worker 对同源或允许跨域的图片使用 Canvas 渲染。加载失败时会尝试使用无 CORS 的原生图片覆盖层；仅重试也失败时调用 `onError`，浏览器仍可能输出首次 CORS 错误。轮播图的箭头和圆点仍会显示在覆盖层图片上方。覆盖层图片不包含在 Canvas 导出中，其层级和裁剪也可能与其他 Canvas 内容不同。

React Native 使用原生图片覆盖层，其层级、裁剪和透过玻璃效果的显示可能与 Canvas 绘制内容不同。
{% endraw %}
