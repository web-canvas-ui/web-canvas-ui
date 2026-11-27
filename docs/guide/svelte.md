---
layout: default
title: 'Svelte quick start'
---

{% raw %}
# Quick Start (Svelte 5+)

Use the Svelte entry's components inside a Svelte 5 template. `Canvas` exposes imperative methods through `bind:this`:

```svelte
<script lang="ts">
  import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/svelte';
  import type { CanvasHandle } from '@web-canvas-ui/svelte';
  import './theme.css';

  let name = $state('');
  let canvas = $state<CanvasHandle>();

  function exportPng() {
    const dataUrl = canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
  }
</script>

<Canvas bind:this={canvas} width={420} height={180}>
  <Group x={16} y={16}>
    <Rect width={340} height={140} color="#f5f8fc" radius={12} />
    <Text x={16} y={16} text="Svelte Canvas" />
    <Input
      x={16}
      y={48}
      value={name}
      placeholder="Your name"
      onChange={(value) => name = value}
    />
    <Text x={16} y={92} text={name ? `Hello, ${name}` : 'Type your name'} />
    <Button x={220} y={48} text="Export" onClick={exportPng} />
  </Group>
</Canvas>
```

Changes to Svelte control props are synced to the Canvas scene;
{% endraw %}
