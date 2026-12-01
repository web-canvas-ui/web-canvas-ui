<script lang="ts">
    import { getContext, onDestroy, setContext, type Snippet } from 'svelte';
    import type { PopoverProps } from '../types';
    import { canvasScopeKey, createDeferredChildScope, registerNode } from './registry';
    import type { NodeScope } from './registry';

    let { children, ...props }: Omit<PopoverProps, 'children'> & { children?: Snippet; key?: string | number } = $props();
    const parent = getContext<NodeScope>(canvasScopeKey);
    if (!parent) throw new Error('<Popover> must be used inside <Canvas>.');
    const childScope = createDeferredChildScope(parent);
    setContext(canvasScopeKey, childScope);
    const registration = registerNode(parent, 'popover', props as Record<string, unknown>, childScope, childScope.changed);
    onDestroy(registration.dispose);
    $effect(() => registration.update(props as Record<string, unknown>));
</script>

{@render children?.()}
