---
layout: default
title: 'Video'
---

{% raw %}
# `<Video>`

从 `src` 加载视频，并通过引擎统一的渲染循环把视频帧绘制到 Canvas——不会额外创建动画循环。

| 属性                 | 类型                                                       | 必需 | 默认值                     | 说明                                                                   |
| -------------------- | ---------------------------------------------------------- | ---: | -------------------------- | ---------------------------------------------------------------------- |
| `src`                | `string`                                                   |   是 | —                          | 视频 URL。                                                             |
| `width` / `height`   | `number`                                                   |   否 | 视频原始尺寸               | Canvas 逻辑尺寸；默认取视频固有尺寸。                                  |
| `objectFit`          | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |   否 | `"contain"`                | 视频缩放和裁剪方式，与 `<Image>` 一致。                                |
| `autoplay`           | `boolean`                                                  |   否 | `false`                    | 自动开始播放；浏览器要求配合 `muted` 才能自动播放成功。                |
| `loop`               | `boolean`                                                  |   否 | `false`                    | 播放结束后从头循环。                                                   |
| `muted`              | `boolean`                                                  |   否 | `true`                     | `true` 静音，`false` 不静音（允许播放声音）。                          |
| `paused`             | `boolean`                                                  |   否 | —                          | 声明式播放/暂停：`false` 播放，`true` 暂停；不传时由 `autoplay` 控制。 |
| `currentTime`        | `number`                                                   |   否 | —                          | 跳转目标秒数；设置一次即可跳转，不要每帧回写。                         |
| `controls`           | `boolean`                                                  |   否 | `false`                    | 显示内置控件条，并接受其播放按钮和进度条的指针交互。                   |
| `controlsOnHover`    | `boolean`                                                  |   否 | `false`                    | 悬停时显示控件；触屏点击视频显示或隐藏控件。                           |
| `controlsBarColor`   | `string`                                                   |   否 | `"rgba(0,0,0,0.55)"`       | 控件条背景色。                                                         |
| `controlsColor`      | `string`                                                   |   否 | `"#fff"`                   | 播放/暂停图标、已播放轨道、拖动块和时间文本颜色。                      |
| `controlsTrackColor` | `string`                                                   |   否 | `"rgba(255,255,255,0.35)"` | 进度条未播放部分颜色。                                                 |
| `onError`            | `(error: Error) => void`                                   |   否 | —                          | 视频加载失败回调。                                                     |
| `onTimeUpdate`       | `(currentTime: number, duration: number) => void`          |   否 | —                          | 播放进度回调，由视频原生 `timeupdate` 事件驱动。                       |
| `onPausedChange`     | `(paused: boolean) => void`                                |   否 | —                          | 用户通过控件条切换播放/暂停时的回调。                                  |
| `onSeek`             | `(currentTime: number) => void`                            |   否 | —                          | 用户通过控件条进度条跳转（点击或拖动）时的回调。                       |

```tsx
<Video
    x={16}
    y={16}
    src="/clip.mp4"
    width={320}
    height={180}
    objectFit="cover"
    muted
    autoplay
    loop
    controls
    controlsOnHover
    onSeek={(currentTime) => console.log(currentTime)}
/>
```

受控使用 `paused` 时，应通过 `onPausedChange` 同步状态，避免下次更新覆盖控件操作。

全屏按钮使用浏览器原生播放器全屏显示当前视频；全屏失败通过 `onError` 报告，未设置回调时输出到控制台。

即使设置了 `muted`，全屏播放器的静音按钮也可以改变静音状态。更改 `muted` 属性时会应用新值。

进入画中画后，Canvas 会暂停该视频的帧绘制和额外帧捕获以减少开销；原生画中画播放/暂停控件保持接管状态，离开画中画后会恢复绘制并立即同步当前帧。

浏览器自动播放策略仍然适用：当 `muted` 为 `false` 时，播放可能需要用户手势。Worker 对同源或允许跨域的视频使用 Canvas 渲染。加载失败后会尝试使用无 CORS 的原生视频覆盖层；最终加载失败时居中显示 `Video failed to load`，并通过 `onError` 报告，未设置回调时输出到控制台。浏览器仍可能输出首次 CORS 错误。覆盖层视频不包含在 Canvas 导出中，其层级和裁剪也可能与 Canvas 内容不同。Angular 使用 `<canvas-video>`，事件绑定包括 `(videoError)`、`(timeUpdate)`、`(pausedChange)` 和 `(seek)`。

Worker 视频在新视频帧到达时重绘 Canvas。原生覆盖层独立播放；其 Canvas 控件可见时，进度根据媒体状态事件更新，而不是每个动画帧都重绘。

### React Native

请安装包的 peer 依赖，包括 `react-native-video`（第 6 版）和
`@react-native-documents/picker`，并完成对应的 iOS/Android 原生配置。视频使用原生播放器覆盖层
（React Native Web 使用 HTML video），而非 WebGPU 纹理，因此不包含在 Canvas 导出和玻璃背景采样中，
层级和裁剪也可能与 Canvas 内容不同。播放、跳转及全屏由平台播放器处理，全屏控件可能因平台而异。
{% endraw %}
