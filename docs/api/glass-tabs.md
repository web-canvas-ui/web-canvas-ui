---
layout: default
title: 'GlassTabs'
---

{% raw %}
# `<GlassTabs>`

| Glass surface prop | Type                           | Default | Description                                                         |
| ------------------ | ------------------------------ | ------- | ------------------------------------------------------------------- |
| `frosted`          | `boolean`                      | `false` | Blur the glass background without refraction.                       |
| `gradient`         | `{ from: string; to: string }` | —       | Tint the glass control background diagonally, not the sliding lens. |

See [glass surface options](common.html#glass-surface) for details.

A standalone glass segmented selector with a sliding lens. It does not contain panels; switch
content separately using the selected value.

| Prop                     | Type                                                                    | Default                | Description                                            |
| ------------------------ | ----------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| `options`                | `Array<string \| { label: string; value: string; disabled?: boolean }>` | required               | Ordered segments.                                      |
| `value` / `defaultValue` | `string`                                                                | none                   | Controlled selection / initial uncontrolled selection. |
| `width` / `height`       | `number`                                                                | `96` per option / `40` | Control dimensions.                                    |
| `ariaLabel`              | `string`                                                                | —                      | Accessible name for the group.                         |
| `fontSize`               | `number`                                                                | `14`                   | Label size.                                            |
| `disabled`               | `boolean`                                                               | `false`                | Disable the entire control.                            |
| `onChange`               | `(value: string) => void`                                               | —                      | Called when the selection changes.                     |

```tsx
<GlassTabs
    width={300}
    ariaLabel="Time range"
    options={[
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' },
    ]}
    defaultValue="week"
    onChange={(value) => console.log(value)}
/>
```

Click, drag, and native radio keyboard navigation are supported. In the shared Canvas renderer,
the lens expands and springs back like GlassButton while pressed and dragged, but not on hover. The lens jumps immediately
when the system requests reduced motion. The selector can be used as a single-choice `FormItem`
field. Vue, Svelte, and Angular are supported; the Angular selector is `canvas-glass-tabs` and
selection changes can use `(valueChange)`. React Native currently applies the custom `gradient`
to the sliding lens rather than the background.

In React Native Web, an outside pointer press triggers form blur validation. On native platforms,
wrap the area containing the Canvas and its surrounding controls in `CanvasTouchRoot` to detect
outside touches:

```tsx
<CanvasTouchRoot style={{ flex: 1 }}>
    {/* Canvas and surrounding native controls */}
</CanvasTouchRoot>
```
{% endraw %}
