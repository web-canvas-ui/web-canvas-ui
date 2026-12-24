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

| Prop                     | Type                                                                                     | Default                | Description                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------ |
| `options`                | `Array<string \| { label: string; value: string; disabled?: boolean; icon?: IconName }>` | required               | Ordered segments, optionally with a built-in icon above the label. |
| `value` / `defaultValue` | `string`                                                                                 | none                   | Controlled selection / initial uncontrolled selection.             |
| `width` / `height`       | `number`                                                                                 | `96` per option / `44` | Control dimensions.                                                |
| `ariaLabel`              | `string`                                                                                 | —                      | Accessible name for the group.                                     |
| `fontSize`               | `number`                                                                                 | `12`                   | Label size.                                                        |
| `fontWeight`             | `'normal' \| 'bold'`                                                                     | `'normal'`             | Label weight.                                                      |
| `activeColor`            | `string`                                                                                 | theme accent           | Selected icon and label color.                                     |
| `disabled`               | `boolean`                                                                                | `false`                | Disable the entire control.                                        |
| `onChange`               | `(value: string) => void`                                                                | —                      | Called when the selection changes.                                 |

```tsx
<GlassTabs
    width={300}
    ariaLabel="Time range"
    options={[
        { label: 'Day', value: 'day', icon: 'sun' },
        { label: 'Week', value: 'week', icon: 'calendar' },
        { label: 'Month', value: 'month', icon: 'moon' },
    ]}
    defaultValue="week"
    activeColor="#722ed1"
    onChange={(value) => console.log(value)}
/>
```

Use `active-color="#722ed1"` in Vue and uni-app templates, or `activeColor="#722ed1"` in
Svelte, Angular, and React Native. For uni-app `WCanvas` nodes, use
`props: { activeColor: '#722ed1' }`.
Use `fontWeight="bold"` for bold labels (`font-weight="bold"` in Vue and uni-app templates).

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
