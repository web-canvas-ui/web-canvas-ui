---
layout: default
title: 'Video'
---

{% raw %}
# `<Video>`

Loads a video from `src` and paints its frames into the Canvas through the engine's render loop — no extra animation loop is created.

| Prop                 | Type                                                       | Required | Default                    | Description                                                                                 |
| -------------------- | ---------------------------------------------------------- | -------: | -------------------------- | ------------------------------------------------------------------------------------------- |
| `src`                | `string`                                                   |      Yes | —                          | Video URL.                                                                                  |
| `width` / `height`   | `number`                                                   |       No | Video's native             | Canvas logical size; defaults to the video's intrinsic size.                                |
| `objectFit`          | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |       No | `"contain"`                | Video scaling and cropping mode, identical to `<Image>`.                                    |
| `autoplay`           | `boolean`                                                  |       No | `false`                    | Start playback automatically; browsers require `muted` for autoplay to succeed.             |
| `loop`               | `boolean`                                                  |       No | `false`                    | Restart from the beginning when playback ends.                                              |
| `muted`              | `boolean`                                                  |       No | `true`                     | `true` mutes the audio; `false` allows sound.                                               |
| `paused`             | `boolean`                                                  |       No | —                          | Declarative play/pause: `false` plays, `true` pauses; omitted leaves control to `autoplay`. |
| `currentTime`        | `number`                                                   |       No | —                          | Seek target in seconds; set it once to jump, not on every frame.                            |
| `controls`           | `boolean`                                                  |       No | `false`                    | Show the built-in controls bar and accept pointer input on its toggle and track.            |
| `controlsOnHover`    | `boolean`                                                  |       No | `false`                    | Show controls on hover; on touch devices, tap the video to show or hide them.               |
| `controlsBarColor`   | `string`                                                   |       No | `"rgba(0,0,0,0.55)"`       | Background of the controls bar.                                                             |
| `controlsColor`      | `string`                                                   |       No | `"#fff"`                   | Play/pause icon, played track, thumb and time text color.                                   |
| `controlsTrackColor` | `string`                                                   |       No | `"rgba(255,255,255,0.35)"` | Idle part of the seek track.                                                                |
| `onError`            | `(error: Error) => void`                                   |       No | —                          | Fires when the video fails to load.                                                         |
| `onTimeUpdate`       | `(currentTime: number, duration: number) => void`          |       No | —                          | Fires on playback progress, driven by the video's native `timeupdate` event.                |
| `onPausedChange`     | `(paused: boolean) => void`                                |       No | —                          | Fires when the user toggles playback through the controls bar.                              |
| `onSeek`             | `(currentTime: number) => void`                            |       No | —                          | Fires when the user seeks through the controls bar (press or drag on the track).            |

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

When controlling `paused`, update its state in `onPausedChange` so the next update does not undo a controls-bar action.

The fullscreen button opens the current video in the browser's native fullscreen player. Fullscreen errors are reported through `onError`, or logged if no handler is provided.

The native fullscreen mute button can change the audio state even when `muted` is set. Changing the `muted` prop applies the new value.

While Picture-in-Picture is active, Canvas pauses frame drawing and extra captures for that video to reduce overhead. The native Picture-in-Picture play/pause controls remain in control; drawing resumes and synchronizes to the current frame when Picture-in-Picture closes.

Browser autoplay policies apply: when `muted` is `false`, playback may require a user gesture. Worker rendering uses Canvas for same-origin or CORS-authorized videos. After a load failure it retries without CORS using a native video overlay; a definitive load failure displays `Video failed to load` and is reported through `onError`, or logged if no handler is provided. The initial CORS failure may still appear in the browser console. Overlay videos are not included in Canvas exports, and their stacking and clipping can differ from Canvas content. Angular uses `<canvas-video>`, with `(videoError)`, `(timeUpdate)`, `(pausedChange)` and `(seek)` event bindings.

Worker videos redraw the Canvas when a new video frame arrives. The native overlay plays independently; when its Canvas controls are visible, their progress updates on media state events rather than every animation frame.

### React Native

Install the package's peer dependencies, including `react-native-video` (version 6) and
`@react-native-documents/picker`, and complete their native iOS/Android setup. Video uses a native
player overlay (an HTML video element on React Native Web), not a WebGPU texture. It is therefore
excluded from Canvas exports and glass backdrop sampling, and its stacking and clipping can differ
from Canvas content. Playback, seeking and fullscreen use the platform player; fullscreen controls
may vary by platform.
{% endraw %}
