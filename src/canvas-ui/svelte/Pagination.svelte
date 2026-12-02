<script lang="ts">
    import { getContext, onDestroy } from 'svelte';
    import type { PaginationProps } from '../types';
    import { canvasScopeKey, registerNode } from './registry';
    import type { NodeScope } from './registry';

    let props: PaginationProps & { children?: never; key?: string | number } = $props();
    const scope = getContext<NodeScope>(canvasScopeKey);
    if (!scope) throw new Error('<Pagination> must be used inside <Canvas>.');
    const registration = registerNode(scope, 'pagination', props as Record<string, unknown>);
    onDestroy(registration.dispose);
    $effect(() => registration.update(props as Record<string, unknown>));
</script>
