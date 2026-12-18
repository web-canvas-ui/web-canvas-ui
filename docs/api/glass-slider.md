---
layout: default
title: 'GlassSlider'
---

{% raw %}
# `<GlassSlider>`

| Glass surface prop | Type                           | Default                            | Description                                            |
| ------------------ | ------------------------------ | ---------------------------------- | ------------------------------------------------------ |
| `frosted`          | `boolean`                      | `false`                            | Blur the glass track backdrop, not the thumb.          |
| `gradient`         | `{ from: string; to: string }` | Theme color, transparent to opaque | Tint the active track segment, not the circular thumb. |

See [glass surface options](common.html#glass-surface) for details.

A glass slider with a refractive thumb. It uses the same value and form behavior as
[Slider](slider.html), with a translucent track and a spring hover response on the thumb.

| Prop                     | Type                      | Default      | Description                              |
| ------------------------ | ------------------------- | ------------ | ---------------------------------------- |
| `width` / `height`       | `number`                  | `160` / `32` | Control dimensions.                      |
| `min` / `max`            | `number`                  | `0` / `100`  | Value range.                             |
| `step`                   | `number`                  | `1`          | Value increment.                         |
| `value` / `defaultValue` | `number`                  | `min`        | Controlled / initial uncontrolled value. |
| `disabled`               | `boolean`                 | `false`      | Disables interaction.                    |
| `ariaLabel`              | `string`                  | `Slider`     | Accessible name.                         |
| `onChange`               | `(value: number) => void` | —            | Called when the value changes.           |

```tsx
<GlassSlider width={280} min={0} max={100} value={volume} onChange={setVolume} ariaLabel="Volume" />
```

Click, drag, touch, and native range keyboard controls are supported. Reduced-motion preference
makes the thumb's hover and drag-size transitions immediate. The thumb grows smoothly and
noticeably while dragging.
During a busy drag, intermediate positions may be coalesced; the latest position and release
position are retained.
Pointer processing does not wait for a rendered frame; drawing still follows the Canvas frame loop.
During dragging, the latest pointer value takes precedence over incoming controlled values.
External value updates resume after release; range changes and disabling still apply immediately.
As with GlassButton, the thumb samples earlier
Canvas content rather than DOM elements. Its containing virtual grid cannot use bitmap caching.
The default active-track gradient uses `--canvas-ui-slider-active`, from transparent to opaque. The
gradient spans the full track width and is clipped to the colored portion as the thumb moves. A
custom gradient overrides it. The full track is a glass surface and the circular thumb has no
gradient. The standard Slider color props are not supported. These track effects apply to the
shared Canvas renderer; React Native currently uses a theme-colored active track and applies the
custom gradient to the thumb.
React, Vue, Svelte, Angular, and uni-app x are supported; the Angular selector is `canvas-glass-slider`,
and `(valueChange)` emits the value.
{% endraw %}
