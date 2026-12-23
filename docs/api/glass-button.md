---
layout: default
title: 'GlassButton'
---

{% raw %}
# `<GlassButton>`

| Glass surface prop | Type                           | Default | Description                                                |
| ------------------ | ------------------------------ | ------- | ---------------------------------------------------------- |
| `frosted`          | `boolean`                      | `false` | Blur the backdrop without refraction.                      |
| `gradient`         | `{ from: string; to: string }` | —       | Diagonal surface tint; use hex colors with optional alpha. |

See [glass surface options](common.html#glass-surface) for details.

A glass-style button drawn in Canvas 2D. Supports [common props](common.html) and the
click, keyboard, disabled and Form submit/reset behavior of [Button](button.html).

This is a lightweight visual approximation inspired by
[Liquid Glass UI](https://github.com/bilalgursen/liquid-glass), not a WebGL shader port:
The engine samples the already-drawn Canvas background and applies a two-pass lens
distortion: the center remains nearly unchanged, while the edges magnify and bend images
and shapes. Layered bevels, rim highlights and raised shadows give the surface depth.
Hover swells the button with a damped spring; pressing compresses it.
This approximates Liquid Glass in Canvas 2D, rather than reproducing physical WebGL
refraction. A small Canvas blur softens the sampled background; there is no separate
per-button animation loop; hover motion uses the shared engine frame loop.

Only transparent glass with dark text is provided. There is no tint or custom background,
text or border color. To give the button a color, draw a colored Rect or other content
behind it: the background shows through the glass. The standard Button's color props
do not apply to GlassButton.

Background content must appear **before** GlassButton in the same Canvas tree.
Outside DOM content and native DOM media fallbacks cannot be sampled.
Images must actually be decoded and drawn to the Canvas. The backdrop is copied only when the engine
redraws; two reusable local surfaces and bounded strip draws avoid per-pixel reads.
GlassButton disables virtual-grid bitmap caching for its containing grid so changes
behind it are reflected correctly. Many glass buttons are more expensive than standard buttons.

| Prop               | Type                          | Default         | Description                               |
| ------------------ | ----------------------------- | --------------- | ----------------------------------------- |
| `width` / `height` | `number`                      | `120` / `40`    | Button size.                              |
| `text` / children  | `string` / `string \| number` | —               | Label; `text` takes precedence.           |
| `borderRadius`     | `number`                      | Half the height | Corner radius.                            |
| `fontSize`         | `number`                      | `15`            | Label font size.                          |
| `disabled`         | `boolean`                     | `false`         | Disables interaction and dims the button. |
| `formAction`       | `'submit' \| 'reset'`         | —               | Acts on the nearest Form.                 |
| `onClick`          | `() => void`                  | —               | Completed click or keyboard activation.   |

```tsx
import { Canvas, GlassButton, Rect } from '@web-canvas-ui/react';

<Canvas width={420} height={120}>
    <Rect width={420} height={120} color="#b6d2ef" />
    <GlassButton x={24} y={32} text="Cancel" onClick={() => console.log('Cancel')} />
    <Rect x={170} y={32} width={120} height={40} radius={20} color="#7fc8ae" />
    <GlassButton x={170} y={32} text="Save" />
</Canvas>;
```

Vue and Svelte export `GlassButton` from their respective packages. Angular exports the
`GlassButton` directive with selector `canvas-glass-button`. All must be inside their
matching framework's Canvas. Shadows extend beyond the button: leave space around it;
the Canvas and clipping containers still clip their contents.

The uni-app x integration currently uses a 2D offscreen canvas for GlassButton only in WeChat
mini-programs. Other mini-programs are not yet adapted. Verify the appearance and performance
on target devices.
{% endraw %}
