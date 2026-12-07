<script lang="ts">
    import { getContext, onDestroy } from 'svelte';
    import type { MenuProps } from '../types';
    import { canvasScopeKey, registerNode } from './registry';
    import type { NodeScope } from './registry';

    let props = $props<MenuProps & { key?: string | number }>();
    const parent = getContext<NodeScope>(canvasScopeKey);
    if (!parent) throw new Error('<Menu> must be used inside <Canvas>.');
    const registration = registerNode(parent, 'menu', props as Record<string, unknown>);
    onDestroy(registration.dispose);
    $effect(() => registration.update(props as Record<string, unknown>));
</script>
