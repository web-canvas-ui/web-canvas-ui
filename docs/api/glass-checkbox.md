---
layout: default
title: 'GlassCheckbox'
---

{% raw %}
# `<GlassCheckbox>`

Glass checkbox group with refractive controls, centered spring hover scaling and theme-blue check marks. Options,
layout, disabled states, form integration and keyboard accessibility follow [Checkbox](choice.html).

```tsx
<GlassCheckbox
    options={['Email', 'SMS']}
    value={channels}
    onChange={setChannels}
    ariaLabel="Channels"
/>
```

`value` and `defaultValue` are string arrays; `onChange` receives a string array. `options`,
`direction`, `gap`, `optionHeight`, `fontSize`, `color`, `disabledColor`, `scaleX` and `scaleY` work as
in Checkbox. The check mark uses `--canvas-ui-choice-active`; `activeColor` and `borderColor`
are not supported. Individual options can be disabled. Reduced motion makes hover feedback
immediate. The glass samples prior Canvas content, not external DOM; containing virtual grids
bypass bitmap caching. Available in React, Vue, Svelte, Angular, and uni-app x (`canvas-glass-checkbox`,
`(change)`).
{% endraw %}
