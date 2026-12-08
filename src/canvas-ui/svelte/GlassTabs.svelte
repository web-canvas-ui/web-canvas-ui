<script lang="ts">
    import { getContext, onDestroy } from 'svelte';
    import type { GlassTabsProps } from '../types';
    import { canvasScopeKey, registerNode } from './registry';
    import type { NodeScope } from './registry';

    let props: GlassTabsProps & { children?: never; key?: string | number } = $props();
    const scope = getContext<NodeScope>(canvasScopeKey);
    if (!scope) throw new Error('<GlassTabs> must be used inside <Canvas>.');
    const registration = registerNode(scope, 'glassTabs', props as Record<string, unknown>);
    onDestroy(registration.dispose);
    $effect(() => registration.update(props as Record<string, unknown>));
</script>
