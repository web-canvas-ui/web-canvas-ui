<script lang="ts">
    import { getContext, onMount, setContext, type Snippet } from 'svelte';
    import type { FormItemProps } from '../types';
    import { canvasScopeKey, createChildScope, registerNode } from './registry';
    import type { NodeRegistration, NodeScope } from './registry';

    let { children, ...props }: FormItemProps & { children?: Snippet; key?: string | number } = $props();
    const parent = getContext<NodeScope>(canvasScopeKey);
    if (!parent) throw new Error('<FormItem> must be used inside <Canvas>.');
    const childScope = createChildScope(parent);
    let pending = false;
    childScope.changed = () => {
        if (pending) return;
        pending = true;
        queueMicrotask(() => {
            pending = false;
            parent.changed();
        });
    };
    setContext(canvasScopeKey, childScope);
    let registration: NodeRegistration | undefined;
    onMount(() => {
        registration = registerNode(parent, 'formItem', props as Record<string, unknown>, childScope);
        return () => registration?.dispose();
    });
    $effect(() => {
        const next = { ...props };
        registration?.update(next as Record<string, unknown>);
    });
</script>

{@render children?.()}
