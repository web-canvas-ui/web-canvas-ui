<script lang="ts">
    import { onMount, setContext, type Snippet } from 'svelte';
    import { canvasScopeKey, createTextOnlyScope } from './registry';

    let { children, onText }: { children?: Snippet; onText: (text: string) => void } = $props();
    let contentElement: HTMLSpanElement;
    setContext(canvasScopeKey, createTextOnlyScope());

    onMount(() => {
        const update = () => {
            if (contentElement.querySelector('*')) {
                throw new Error('<Button> accepts only text children; components and elements are not supported.');
            }
            onText(contentElement.textContent ?? '');
        };
        update();
        const observer = new MutationObserver(update);
        observer.observe(contentElement, { childList: true, characterData: true, subtree: true });
        return () => observer.disconnect();
    });
</script>

<span bind:this={contentElement} aria-hidden="true" style="display:none">{@render children?.()}</span>
